import React, { useEffect, useRef, useState } from 'react';
import { FilesetResolver, HandLandmarker, HandLandmarkerResult } from '@mediapipe/tasks-vision';
import { HandData, GestureType } from '../types';
import { analyzeGesture, calculateTilt } from '../services/gestureUtils';

interface WebcamHandTrackerProps {
  onHandData: (data: HandData | null) => void;
  onLoadingChange: (loading: boolean) => void;
  isActive: boolean;
}

const WebcamHandTracker: React.FC<WebcamHandTrackerProps> = ({ onHandData, onLoadingChange, isActive }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const handLandmarkerRef = useRef<HandLandmarker | null>(null);
  const requestRef = useRef<number>(0);

  // Initialize MediaPipe HandLandmarker
  useEffect(() => {
    const initLandmarker = async () => {
      onLoadingChange(true);
      try {
        const vision = await FilesetResolver.forVisionTasks(
          "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.0/wasm"
        );
        
        handLandmarkerRef.current = await HandLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task",
            delegate: "GPU"
          },
          runningMode: "VIDEO",
          numHands: 1
        });
        onLoadingChange(false);
      } catch (error) {
        console.error("Error loading hand landmarker:", error);
        onLoadingChange(false);
      }
    };

    initLandmarker();

    return () => {
      if (handLandmarkerRef.current) {
        handLandmarkerRef.current.close();
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Initialize Webcam and Start Prediction Loop
  useEffect(() => {
    if (!isActive || !handLandmarkerRef.current) return;

    const startWebcam = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ 
          video: { 
            width: 640, 
            height: 480,
            frameRate: { ideal: 30 }
          } 
        });
        
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.addEventListener('loadeddata', predictWebcam);
        }
      } catch (err) {
        console.error("Error accessing webcam:", err);
      }
    };

    startWebcam();

    return () => {
      // Cleanup stream
      if (videoRef.current && videoRef.current.srcObject) {
        const tracks = (videoRef.current.srcObject as MediaStream).getTracks();
        tracks.forEach(track => track.stop());
      }
      cancelAnimationFrame(requestRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isActive, handLandmarkerRef.current]);

  const predictWebcam = () => {
    if (!videoRef.current || !handLandmarkerRef.current) return;
    
    // Only predict if video is playing and has data
    if (videoRef.current.videoWidth > 0 && videoRef.current.videoHeight > 0) {
      const startTimeMs = performance.now();
      const result: HandLandmarkerResult = handLandmarkerRef.current.detectForVideo(videoRef.current, startTimeMs);

      if (result.landmarks && result.landmarks.length > 0) {
        const landmarks = result.landmarks[0]; // Assume 1 hand for now
        const { gesture, pinchDistance } = analyzeGesture(landmarks);
        const tilt = calculateTilt(landmarks);
        
        // 9 is the middle finger knuckle (MCP) - usually a stable center point for the hand
        const palmCenter = landmarks[9]; 

        const data: HandData = {
          landmarks: landmarks,
          gesture: gesture,
          handedness: result.handedness[0][0].categoryName as 'Left' | 'Right',
          palmPosition: { x: palmCenter.x, y: palmCenter.y, z: palmCenter.z },
          tilt,
          pinchDistance
        };
        onHandData(data);
      } else {
        onHandData(null);
      }
    }
    
    requestRef.current = requestAnimationFrame(predictWebcam);
  };

  return (
    <div className="absolute bottom-4 right-4 w-48 h-36 border-2 border-slate-600 rounded-xl overflow-hidden shadow-2xl z-50 bg-black">
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted
        className="w-full h-full object-cover transform -scale-x-100" // Mirror the video for UX
      />
      {!isActive && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/50 text-white text-xs">
          Waiting for start...
        </div>
      )}
    </div>
  );
};

export default WebcamHandTracker;
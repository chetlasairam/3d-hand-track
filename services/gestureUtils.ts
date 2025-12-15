import { GestureType, Landmark } from '../types';

// Finger tip indices in MediaPipe Hand Landmarks
const TIPS = [8, 12, 16, 20]; // Index, Middle, Ring, Pinky
const DIPS = [7, 11, 15, 19]; // Second joint from top
const PIPs = [6, 10, 14, 18]; // Knuckles
const THUMB_TIP = 4;
const INDEX_TIP = 8;
const WRIST = 0;

function calculateDistance(p1: Landmark, p2: Landmark): number {
  return Math.sqrt(
    Math.pow(p1.x - p2.x, 2) + 
    Math.pow(p1.y - p2.y, 2) + 
    Math.pow(p1.z - p2.z, 2)
  );
}

export const analyzeGesture = (landmarks: Landmark[]): { gesture: GestureType; pinchDistance: number } => {
  if (!landmarks || landmarks.length === 0) {
    return { gesture: GestureType.UNKNOWN, pinchDistance: 0 };
  }

  // 1. Calculate Pinch (Thumb tip to Index tip)
  const thumbTip = landmarks[THUMB_TIP];
  const indexTip = landmarks[INDEX_TIP];
  const pinchDist = calculateDistance(thumbTip, indexTip);
  
  // Normalize pinch distance roughly based on hand size (Wrist to Middle Finger Knuckle)
  const handSize = calculateDistance(landmarks[WRIST], landmarks[9]); 
  const normalizedPinch = pinchDist / (handSize || 1);

  // If thumb and index are very close, it's a pinch
  if (normalizedPinch < 0.15) {
    return { gesture: GestureType.PINCH, pinchDistance: normalizedPinch };
  }

  // 2. Check for Fist (Closed Hand)
  // A simple heuristic: Are finger tips closer to the wrist than their PIP joints?
  // Or simply, are fingers folded?
  let foldedFingers = 0;
  for (let i = 0; i < 4; i++) {
    const tip = landmarks[TIPS[i]];
    const pip = landmarks[PIPs[i]];
    const wrist = landmarks[WRIST];
    
    // Check distance to wrist
    const tipDist = calculateDistance(tip, wrist);
    const pipDist = calculateDistance(pip, wrist);
    
    if (tipDist < pipDist * 1.1) { // 1.1 buffer for reliability
      foldedFingers++;
    }
  }

  // If 3 or more fingers are folded, consider it a fist (Grab)
  if (foldedFingers >= 3) {
    return { gesture: GestureType.CLOSED_FIST, pinchDistance: normalizedPinch };
  }

  // 3. Open Palm
  // If fingers are extended (not folded) and not pinching
  if (foldedFingers <= 1) {
    return { gesture: GestureType.OPEN_PALM, pinchDistance: normalizedPinch };
  }

  return { gesture: GestureType.IDLE, pinchDistance: normalizedPinch };
};

export const calculateTilt = (landmarks: Landmark[]) => {
  // Simple orientation based on wrist to middle finger (Yaw/Pitch) 
  // and wrist to thumb (Roll approx).
  // This is a basic approximation for 3D rotation control.
  
  const wrist = landmarks[0];
  const middleMCP = landmarks[9]; // Middle finger knuckle
  
  const dx = middleMCP.x - wrist.x;
  const dy = middleMCP.y - wrist.y;
  
  // Angle in radians
  const rotationZ = Math.atan2(dy, dx); 
  
  return {
    roll: rotationZ, // Hand rotation around the forward axis
    pitch: 0, 
    yaw: 0
  };
};
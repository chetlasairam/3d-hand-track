import React, { useState, useRef, useCallback } from 'react';
import InteractiveScene from './components/InteractiveScene';
import WebcamHandTracker from './components/WebcamHandTracker';
import UIOverlay from './components/UIOverlay';
import { HandData } from './types';

const App: React.FC = () => {
  const [isTracking, setIsTracking] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  // We use a Ref for hand data to avoid re-rendering the entire React tree 
  // on every frame update (30-60fps). The Scene reads this ref directly.
  const handDataRef = useRef<HandData | null>(null);
  
  // We keep a local state for the UI overlay just to show current gesture text,
  // throttled or updated less frequently if optimization is needed, 
  // but for this scale, React handles it okay.
  const [uiHandData, setUiHandData] = useState<HandData | null>(null);

  const handleHandData = useCallback((data: HandData | null) => {
    handDataRef.current = data;
    setUiHandData(data); // Triggers UI re-render
  }, []);

  const handleStart = () => {
    setIsTracking(true);
  };

  return (
    <div className="relative w-full h-screen overflow-hidden bg-slate-900">
      {/* The 3D World */}
      <InteractiveScene handDataRef={handDataRef} />

      {/* The Logic Layer (Webcam + AI) */}
      <WebcamHandTracker 
        isActive={isTracking} 
        onHandData={handleHandData} 
        onLoadingChange={setIsLoading} 
      />

      {/* The UI Layer */}
      <UIOverlay 
        currentHandData={uiHandData} 
        isLoading={isLoading} 
        isTracking={isTracking}
        onStart={handleStart}
      />
    </div>
  );
};

export default App;
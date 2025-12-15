import React from 'react';
import { HandData, GestureType } from '../types';

interface UIOverlayProps {
  currentHandData: HandData | null;
  isLoading: boolean;
  isTracking: boolean;
  onStart: () => void;
}

const UIOverlay: React.FC<UIOverlayProps> = ({ currentHandData, isLoading, isTracking, onStart }) => {
  const getGestureLabel = () => {
    if (!currentHandData) return "No Hand Detected";
    switch (currentHandData.gesture) {
      case GestureType.CLOSED_FIST: return "✊ GRAB (Move & Rotate)";
      case GestureType.PINCH: return "🤏 PINCH (Scale with Height)";
      case GestureType.OPEN_PALM: return "✋ HOVER";
      default: return "Idle";
    }
  };

  const getGestureColor = () => {
    if (!currentHandData) return "text-gray-400";
    switch (currentHandData.gesture) {
      case GestureType.CLOSED_FIST: return "text-emerald-400";
      case GestureType.PINCH: return "text-amber-400";
      case GestureType.OPEN_PALM: return "text-indigo-400";
      default: return "text-white";
    }
  };

  if (!isTracking) {
    return (
      <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/80 z-40 text-white p-6 text-center">
        <h1 className="text-5xl font-extrabold mb-4 bg-clip-text text-transparent bg-gradient-to-r from-indigo-500 to-purple-600">
          GestureCraft 3D
        </h1>
        <p className="max-w-md text-lg text-slate-300 mb-8">
          Control 3D objects with your bare hands. No mouse, no keyboard.
        </p>
        
        <div className="grid grid-cols-3 gap-6 mb-10 text-sm">
          <div className="flex flex-col items-center">
            <div className="w-16 h-16 bg-slate-800 rounded-full flex items-center justify-center text-3xl mb-2">✋</div>
            <span className="font-semibold">Open Palm</span>
            <span className="text-slate-400">Hover / Cursor</span>
          </div>
          <div className="flex flex-col items-center">
            <div className="w-16 h-16 bg-slate-800 rounded-full flex items-center justify-center text-3xl mb-2">✊</div>
            <span className="font-semibold">Fist</span>
            <span className="text-slate-400">Grab & Move</span>
          </div>
          <div className="flex flex-col items-center">
            <div className="w-16 h-16 bg-slate-800 rounded-full flex items-center justify-center text-3xl mb-2">🤏</div>
            <span className="font-semibold">Pinch</span>
            <span className="text-slate-400">Scale</span>
          </div>
        </div>

        <button 
          onClick={onStart}
          disabled={isLoading}
          className={`px-8 py-4 rounded-full font-bold text-lg transition-all transform hover:scale-105 ${
            isLoading 
              ? 'bg-slate-600 cursor-not-allowed' 
              : 'bg-white text-black hover:bg-indigo-500 hover:text-white shadow-lg shadow-indigo-500/50'
          }`}
        >
          {isLoading ? 'Loading AI Models...' : 'Start Camera'}
        </button>
      </div>
    );
  }

  return (
    <div className="absolute top-0 left-0 w-full p-6 pointer-events-none z-40 flex justify-between items-start">
      <div className="bg-black/40 backdrop-blur-md p-4 rounded-xl border border-white/10 shadow-xl">
        <h2 className="text-slate-400 text-xs font-bold uppercase tracking-wider mb-1">Status</h2>
        <div className={`text-2xl font-mono font-bold ${getGestureColor()} transition-colors duration-200`}>
          {getGestureLabel()}
        </div>
        {currentHandData && (
          <div className="mt-2 text-xs text-slate-500 font-mono">
            <div>X: {currentHandData.palmPosition.x.toFixed(2)}</div>
            <div>Y: {currentHandData.palmPosition.y.toFixed(2)}</div>
          </div>
        )}
      </div>

      <div className="bg-black/40 backdrop-blur-md px-4 py-2 rounded-full border border-white/10 text-white/50 text-xs font-mono">
        GestureCraft 3D v1.0
      </div>
    </div>
  );
};

export default UIOverlay;
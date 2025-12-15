export enum GestureType {
  IDLE = 'IDLE',
  OPEN_PALM = 'OPEN_PALM',
  CLOSED_FIST = 'CLOSED_FIST',
  PINCH = 'PINCH',
  UNKNOWN = 'UNKNOWN'
}

export interface Landmark {
  x: number;
  y: number;
  z: number;
}

export interface HandData {
  landmarks: Landmark[];
  gesture: GestureType;
  handedness: 'Left' | 'Right';
  palmPosition: { x: number; y: number; z: number };
  tilt: { pitch: number; roll: number; yaw: number };
  pinchDistance: number;
}

export interface AppState {
  isTracking: boolean;
  isLoading: boolean;
  permissionGranted: boolean;
}
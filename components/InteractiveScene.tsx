import React, { useRef, useMemo, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, ContactShadows, RoundedBox, Text } from '@react-three/drei';
import * as THREE from 'three';
import { HandData, GestureType } from '../types';

// Constants for smoothing logic
const LERP_FACTOR = 0.1; // Lower = smoother, Higher = more responsive

interface SceneProps {
  handDataRef: React.MutableRefObject<HandData | null>;
}

const ManipulatableObject = ({ handDataRef }: { handDataRef: React.MutableRefObject<HandData | null> }) => {
  const meshRef = useRef<THREE.Mesh>(null);
  const { viewport } = useThree();

  // Target values (where we want to go)
  const targetPos = useRef(new THREE.Vector3(0, 0, 0));
  const targetScale = useRef(new THREE.Vector3(1, 1, 1));
  const targetRotation = useRef(new THREE.Euler(0, 0, 0));

  // State for visual feedback only (color)
  const [activeColor, setActiveColor] = useState('#6366f1'); // Indigo default

  useFrame((state, delta) => {
    const hand = handDataRef.current;
    
    if (hand && meshRef.current) {
      // Map 0-1 video coordinates to viewport coordinates
      // Note: Video x is mirrored, so 1-x. Video y is top-down, world y is bottom-up.
      const x = (1 - hand.palmPosition.x) * viewport.width - viewport.width / 2;
      const y = (1 - hand.palmPosition.y) * viewport.height - viewport.height / 2;
      // Z mapping: Map hand size (approx via pinchDist or just raw Z) to depth
      // Hand Z is relative to wrist in MediaPipe usually, or screen plane. 
      // Let's keep Z purely controlled by gesture or just fixed for now to avoid jumpiness, 
      // or use 'Scale' gesture to simulate Z depth effect.
      
      const gesture = hand.gesture;

      // --- LOGIC MAPPING ---
      
      // 1. PINCH: Resize
      if (gesture === GestureType.PINCH) {
        setActiveColor('#f59e0b'); // Amber
        // Map pinch distance to scale (inverted/adjusted logic could apply)
        // Let's just grow/shrink based on how 'tight' the pinch is? 
        // Better: While pinching, if hand moves Up/Down, scale changes?
        // Or simplified: Small pinch = small object?
        
        // Let's try: Pinch gesture locks position, but Y movement scales object.
        const scaleFactor = 1 + (y * 0.5); // Simple scaling based on height
        const s = Math.max(0.5, Math.min(3, scaleFactor));
        targetScale.current.set(s, s, s);
      } 
      
      // 2. CLOSED_FIST: Grab & Move & Rotate
      else if (gesture === GestureType.CLOSED_FIST) {
        setActiveColor('#10b981'); // Emerald
        targetPos.current.set(x, y, 0);
        
        // Rotate based on hand roll (approx)
        // Hand roll is in radians.
        // We add some sensitivity.
        targetRotation.current.z = -hand.tilt.roll; // Invert for natural feel
        targetRotation.current.x = (y / viewport.height) * Math.PI; // Tilt up/down based on height
        targetRotation.current.y = (x / viewport.width) * Math.PI; // Pan left/right based on width
      } 
      
      // 3. OPEN_PALM or IDLE: Hover / Release
      else {
        setActiveColor('#6366f1'); // Back to Indigo
        // Slowly return to center or stay put? Let's stay put but float slightly
        // targetPos.current.set(0, 0, 0); // Uncomment to auto-reset
      }

      // --- SMOOTH INTERPOLATION (LERP) ---
      // We explicitly lerp current ref values towards target values
      meshRef.current.position.lerp(targetPos.current, LERP_FACTOR);
      meshRef.current.scale.lerp(targetScale.current, LERP_FACTOR);
      
      // For rotation (Euler), we can use quaternion slerp for better results, or simple logic for Euler
      // Simple dampening for Euler:
      meshRef.current.rotation.x += (targetRotation.current.x - meshRef.current.rotation.x) * LERP_FACTOR;
      meshRef.current.rotation.y += (targetRotation.current.y - meshRef.current.rotation.y) * LERP_FACTOR;
      meshRef.current.rotation.z += (targetRotation.current.z - meshRef.current.rotation.z) * LERP_FACTOR;
    } else {
       // Idle animation when no hand detected
       if(meshRef.current) {
         meshRef.current.rotation.y += delta * 0.5;
         meshRef.current.rotation.x = Math.sin(state.clock.elapsedTime) * 0.1;
       }
    }
  });

  return (
    <RoundedBox args={[1.5, 1.5, 1.5]} radius={0.2} smoothness={4} ref={meshRef}>
      <meshStandardMaterial 
        color={activeColor} 
        roughness={0.2} 
        metalness={0.5} 
      />
    </RoundedBox>
  );
};

const HandCursor = ({ handDataRef }: { handDataRef: React.MutableRefObject<HandData | null> }) => {
  const cursorRef = useRef<THREE.Group>(null);
  const { viewport } = useThree();

  useFrame(() => {
    const hand = handDataRef.current;
    if (hand && cursorRef.current) {
      const x = (1 - hand.palmPosition.x) * viewport.width - viewport.width / 2;
      const y = (1 - hand.palmPosition.y) * viewport.height - viewport.height / 2;
      cursorRef.current.position.set(x, y, 2); // Floating above
      cursorRef.current.visible = true;
    } else if (cursorRef.current) {
      cursorRef.current.visible = false;
    }
  });

  return (
    <group ref={cursorRef} visible={false}>
      <mesh>
        <ringGeometry args={[0.15, 0.2, 32]} />
        <meshBasicMaterial color="white" opacity={0.8} transparent />
      </mesh>
      <mesh>
        <circleGeometry args={[0.05, 32]} />
        <meshBasicMaterial color="red" />
      </mesh>
    </group>
  );
};

const InteractiveScene: React.FC<SceneProps> = ({ handDataRef }) => {
  return (
    <div className="w-full h-screen bg-slate-900">
      <Canvas shadows camera={{ position: [0, 0, 8], fov: 45 }}>
        <ambientLight intensity={0.5} />
        <spotLight position={[10, 10, 10]} angle={0.15} penumbra={1} intensity={1} castShadow />
        <pointLight position={[-10, -10, -10]} intensity={0.5} />
        
        <Environment preset="city" />
        
        <ManipulatableObject handDataRef={handDataRef} />
        <HandCursor handDataRef={handDataRef} />
        
        <ContactShadows position={[0, -3, 0]} opacity={0.4} scale={20} blur={2.5} far={4} />
      </Canvas>
    </div>
  );
};

export default InteractiveScene;
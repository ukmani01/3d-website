import React, { useRef, useMemo } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame } from '@react-three/fiber';
import { ContactShadows, Float } from '@react-three/drei';
import { isLowPowerMobile, prefersReducedMotion } from '../utils/helpers';

/**
 * Refined sculptural couture assistant figure behind the atelier counter.
 * Designed with gallery-grade porcelain, matte obsidian, and brushed champagne brass.
 */
function AtelierAssistant({ position, accentColor, isCelebrating, phaseOffset = 0, mirror = 1 }) {
  const groupRef = useRef(null);
  const headRef = useRef(null);
  const armRef = useRef(null);

  useFrame((state) => {
    const t = state.clock.getElapsedTime() + phaseOffset;
    if (groupRef.current) {
      groupRef.current.position.y = position[1] + Math.sin(t * 1.35) * 0.018;
    }
    if (headRef.current) {
      headRef.current.rotation.y = Math.sin(t * 0.65) * 0.14 * mirror;
      headRef.current.rotation.x = isCelebrating
        ? Math.sin(t * 3.2) * 0.08 - 0.05
        : Math.sin(t * 0.9) * 0.03;
    }
    if (armRef.current) {
      const targetZ = isCelebrating ? -0.58 * mirror : -0.18 * mirror;
      const wave = isCelebrating ? Math.sin(t * 4.5) * 0.12 * mirror : Math.sin(t * 1.1) * 0.03;
      armRef.current.rotation.z = THREE.MathUtils.lerp(
        armRef.current.rotation.z,
        targetZ + wave,
        0.08
      );
    }
  });

  return (
    <group ref={groupRef} position={position}>
      {/* Tailored lower plinth / dress column */}
      <mesh position={[0, 0.42, 0]} castShadow>
        <cylinderGeometry args={[0.17, 0.24, 0.84, 28]} />
        <meshStandardMaterial color="#181716" roughness={0.55} metalness={0.18} />
      </mesh>

      {/* Sculpted upper couture torso */}
      <mesh position={[0, 1.0, 0]} castShadow>
        <cylinderGeometry args={[0.15, 0.175, 0.36, 28]} />
        <meshStandardMaterial color="#232120" roughness={0.45} metalness={0.22} />
      </mesh>

      {/* Champagne brass collar accent */}
      <mesh position={[0, 1.18, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.105, 0.014, 14, 32]} />
        <meshStandardMaterial color="#d4b886" roughness={0.28} metalness={0.85} />
      </mesh>

      {/* Neck & Porcelain Head */}
      <group ref={headRef} position={[0, 1.34, 0]}>
        <mesh position={[0, -0.09, 0]}>
          <cylinderGeometry args={[0.045, 0.052, 0.12, 18]} />
          <meshStandardMaterial color="#f2ece4" roughness={0.35} metalness={0.08} />
        </mesh>
        <mesh castShadow>
          <sphereGeometry args={[0.125, 28, 24]} />
          <meshStandardMaterial color="#f5efe7" roughness={0.32} metalness={0.06} />
        </mesh>
        {/* Minimalist hair crown / chignon silhouette */}
        <mesh position={[0, 0.03, -0.045]}>
          <sphereGeometry args={[0.122, 24, 20]} />
          <meshStandardMaterial color="#151414" roughness={0.5} metalness={0.2} />
        </mesh>
        {/* Subtle luminous studio brooch / visor line */}
        <mesh position={[0, 0.0, 0.118]}>
          <boxGeometry args={[0.09, 0.012, 0.015]} />
          <meshStandardMaterial
            color={accentColor}
            emissive={accentColor}
            emissiveIntensity={0.45}
            roughness={0.3}
          />
        </mesh>
      </group>

      {/* Welcoming articulated arm */}
      <group ref={armRef} position={[0.2 * mirror, 1.09, 0.04]}>
        <mesh position={[0, -0.17, 0.05]} rotation={[0.35, 0, 0]}>
          <capsuleGeometry args={[0.038, 0.26, 8, 16]} />
          <meshStandardMaterial color="#232120" roughness={0.5} metalness={0.18} />
        </mesh>
      </group>

      {/* Subtle opposing resting arm */}
      <mesh position={[-0.2 * mirror, 0.93, 0.02]} rotation={[0.15, 0, 0.14 * mirror]}>
        <capsuleGeometry args={[0.036, 0.26, 8, 16]} />
        <meshStandardMaterial color="#232120" roughness={0.5} metalness={0.18} />
      </mesh>
    </group>
  );
}

/**
 * Architectural fluted monoliths, marble billing counter, and floating kinetic halo.
 */
function AtelierArchitecture({ accentColor, isCelebrating, reducedMotion }) {
  const haloRef = useRef(null);
  const plinthAccentRef = useRef(null);

  const archCurve = useMemo(() => {
    const pts = [];
    for (let i = 0; i <= 24; i += 1) {
      const a = (i / 24) * Math.PI;
      pts.push(new THREE.Vector3(Math.cos(a) * 2.65, Math.sin(a) * 2.55 + 0.5, -2.15));
    }
    return new THREE.CatmullRomCurve3(pts);
  }, []);

  useFrame((state) => {
    if (reducedMotion) return;
    const t = state.clock.getElapsedTime();
    if (haloRef.current) {
      haloRef.current.rotation.y = t * 0.22;
      haloRef.current.rotation.z = Math.sin(t * 0.4) * 0.08;
    }
    if (plinthAccentRef.current) {
      plinthAccentRef.current.emissiveIntensity = isCelebrating
        ? 0.9 + Math.sin(t * 3.5) * 0.25
        : 0.45 + Math.sin(t * 1.4) * 0.12;
    }
  });

  const columnPositions = [-3.2, -2.55, 2.55, 3.2];

  return (
    <group>
      {/* Warm travertine architectural floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[18, 18]} />
        <meshStandardMaterial color="#121110" roughness={0.42} metalness={0.28} />
      </mesh>

      {/* Gallery backdrop wall */}
      <mesh position={[0, 2.5, -2.85]}>
        <planeGeometry args={[16, 7]} />
        <meshStandardMaterial color="#0d0c0b" roughness={0.85} metalness={0.05} />
      </mesh>

      {/* Architectural brass arch framing the reception salon */}
      <mesh>
        <tubeGeometry args={[archCurve, 40, 0.032, 12, false]} />
        <meshStandardMaterial color="#cbb082" roughness={0.28} metalness={0.85} />
      </mesh>

      {/* Fluted studio columns */}
      {columnPositions.map((xPos, idx) => (
        <mesh key={idx} position={[xPos, 2.1, -2.0]} castShadow>
          <cylinderGeometry args={[0.15, 0.16, 4.2, 20]} />
          <meshStandardMaterial color="#1c1a18" roughness={0.62} metalness={0.18} />
        </mesh>
      ))}

      {/* Sculpted Luxury Billing Counter */}
      <group position={[0, 0, 0.25]}>
        {/* Main honed stone counter body */}
        <mesh position={[0, 0.52, 0]} castShadow receiveShadow>
          <boxGeometry args={[3.2, 1.04, 0.78]} />
          <meshStandardMaterial color="#eae5dc" roughness={0.34} metalness={0.08} />
        </mesh>

        {/* Dark obsidian recessed plinth base */}
        <mesh position={[0, 0.06, 0]}>
          <boxGeometry args={[3.04, 0.12, 0.68]} />
          <meshStandardMaterial color="#0b0b0b" roughness={0.5} metalness={0.4} />
        </mesh>

        {/* Brushed champagne brass top inlay */}
        <mesh position={[0, 1.055, 0]}>
          <boxGeometry args={[3.24, 0.03, 0.82]} />
          <meshStandardMaterial color="#d2b684" roughness={0.24} metalness={0.88} />
        </mesh>

        {/* Illuminated atelier accent strip along front reveal */}
        <mesh position={[0, 0.96, 0.395]}>
          <boxGeometry args={[2.7, 0.018, 0.01]} />
          <meshStandardMaterial
            ref={plinthAccentRef}
            color={accentColor}
            emissive={accentColor}
            emissiveIntensity={0.55}
            roughness={0.2}
          />
        </mesh>

        {/* Minimalist glass reception tablet / atelier ledger */}
        <mesh position={[0, 1.14, 0.02]} rotation={[-0.45, 0, 0]}>
          <boxGeometry args={[0.52, 0.34, 0.022]} />
          <meshStandardMaterial
            color="#121212"
            roughness={0.18}
            metalness={0.75}
          />
        </mesh>
        <mesh position={[0, 1.142, 0.035]} rotation={[-0.45, 0, 0]}>
          <planeGeometry args={[0.46, 0.28]} />
          <meshStandardMaterial
            color={accentColor}
            emissive={accentColor}
            emissiveIntensity={0.32}
            roughness={0.2}
          />
        </mesh>
      </group>

      {/* Floating Kinetic Couture Halo above the atelier counter */}
      <Float
        speed={reducedMotion ? 0 : 1.4}
        rotationIntensity={reducedMotion ? 0 : 0.18}
        floatIntensity={reducedMotion ? 0 : 0.28}
      >
        <group ref={haloRef} position={[0, 2.35, -0.55]}>
          <mesh rotation={[Math.PI / 2.6, 0, 0]}>
            <torusGeometry args={[0.72, 0.014, 16, 64]} />
            <meshStandardMaterial color="#d9be8c" roughness={0.22} metalness={0.9} />
          </mesh>
          <mesh rotation={[Math.PI / 1.85, 0.4, 0]}>
            <torusGeometry args={[0.52, 0.009, 14, 56]} />
            <meshStandardMaterial
              color={accentColor}
              emissive={accentColor}
              emissiveIntensity={0.35}
              roughness={0.25}
              metalness={0.65}
            />
          </mesh>
        </group>
      </Float>
    </group>
  );
}

/**
 * Gentle pointer-reactive camera rig that frames the counter without motion sickness.
 */
function CameraRig({ reducedMotion }) {
  useFrame((state) => {
    if (reducedMotion) return;
    const targetX = state.pointer.x * 0.42;
    const targetY = 1.68 + state.pointer.y * 0.16;
    state.camera.position.x = THREE.MathUtils.lerp(state.camera.position.x, targetX, 0.04);
    state.camera.position.y = THREE.MathUtils.lerp(state.camera.position.y, targetY, 0.04);
    state.camera.lookAt(0, 1.18, -0.3);
  });
  return null;
}

export default function AtelierScene({ accentHex = '#d4c3a3', isCelebrating = false }) {
  const reducedMotion = prefersReducedMotion();
  const lowPower = isLowPowerMobile();

  return (
    <div className="atelier-canvas-wrap" aria-label="Interactive 3D fashion atelier reception">
      <Canvas
        dpr={lowPower ? [1, 1.25] : [1, 1.5]}
        camera={{ position: [0, 1.68, 4.35], fov: 38, near: 0.1, far: 40 }}
        gl={{
          antialias: !lowPower,
          powerPreference: 'high-performance',
          alpha: false,
        }}
        shadows={!lowPower}
      >
        <color attach="background" args={['#090909']} />
        <fog attach="fog" args={['#090909', 6.5, 15]} />

        {/* Pure procedural studio lighting (zero remote HDRI dependency) */}
        <ambientLight intensity={0.42} color="#f6efe5" />
        <hemisphereLight args={['#fff4e4', '#161412', 0.55]} />
        <spotLight
          position={[2.4, 5.2, 3.8]}
          angle={0.48}
          penumbra={0.72}
          intensity={38}
          color="#fff3df"
          castShadow={!lowPower}
        />
        <spotLight
          position={[-3.1, 4.0, 2.2]}
          angle={0.55}
          penumbra={0.85}
          intensity={18}
          color="#e5ecff"
        />
        <pointLight
          position={[0, 2.1, -1.35]}
          intensity={isCelebrating ? 14 : 8}
          distance={7}
          color={accentHex}
        />

        <AtelierArchitecture
          accentColor={accentHex}
          isCelebrating={isCelebrating}
          reducedMotion={reducedMotion}
        />

        {/* Two friendly sculptural billing assistants behind the counter */}
        <AtelierAssistant
          position={[-0.78, 0.08, -0.58]}
          accentColor={accentHex}
          isCelebrating={isCelebrating}
          phaseOffset={0}
          mirror={1}
        />
        <AtelierAssistant
          position={[0.78, 0.08, -0.58]}
          accentColor={accentHex}
          isCelebrating={isCelebrating}
          phaseOffset={1.6}
          mirror={-1}
        />

        {/* Single-frame baked contact shadows for gallery realism with minimal GPU overhead */}
        <ContactShadows
          position={[0, 0.01, 0]}
          opacity={0.5}
          scale={10}
          blur={2.2}
          far={3.5}
          frames={1}
        />

        <CameraRig reducedMotion={reducedMotion} />
      </Canvas>
    </div>
  );
}

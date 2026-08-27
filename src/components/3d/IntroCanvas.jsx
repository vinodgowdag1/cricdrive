import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

export const IntroCanvas = ({ onComplete }) => {
  const mountRef = useRef(null);
  const [showSkip, setShowSkip] = useState(false);

  useEffect(() => {
    // Show skip button after 1s
    const timer = setTimeout(() => setShowSkip(true), 1000);
    // Auto-complete after 4.5s
    const autoTimer = setTimeout(() => {
      if (onComplete) onComplete();
    }, 4500);

    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    // 1. Scene setup
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x071711); // Pitch Dark Green

    // 2. Camera setup
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000);
    camera.position.set(0, 0, 8);

    // 3. Renderer setup
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    container.appendChild(renderer.domElement);

    // 4. Lighting - Stadium Floodlights
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.4);
    scene.add(ambientLight);

    const spotLight1 = new THREE.SpotLight(0xF4B400, 3); // Gold light
    spotLight1.position.set(10, 15, 10);
    spotLight1.angle = Math.PI / 4;
    spotLight1.penumbra = 0.8;
    scene.add(spotLight1);

    const spotLight2 = new THREE.SpotLight(0x00FFBB, 2); // Stadium turf light
    spotLight2.position.set(-10, -10, 10);
    spotLight2.angle = Math.PI / 3;
    scene.add(spotLight2);

    const redLight = new THREE.PointLight(0xC8102E, 2, 20); // Cricket ball red glow
    redLight.position.set(0, 0, 3);
    scene.add(redLight);

    // 5. Create 3D Cricket Ball
    const ballGroup = new THREE.Group();
    
    // Leather sphere
    const ballGeometry = new THREE.SphereGeometry(1.5, 64, 64);
    const ballMaterial = new THREE.MeshStandardMaterial({
      color: 0xC8102E,
      roughness: 0.25,
      metalness: 0.15,
    });
    const ballMesh = new THREE.Mesh(ballGeometry, ballMaterial);
    ballGroup.add(ballMesh);

    // White Seam ring around ball
    const seamGeometry = new THREE.TorusGeometry(1.51, 0.04, 16, 100);
    const seamMaterial = new THREE.MeshBasicMaterial({ color: 0xFFFFFF });
    const seamMesh = new THREE.Mesh(seamGeometry, seamMaterial);
    seamMesh.rotation.x = Math.PI / 2;
    ballGroup.add(seamMesh);

    scene.add(ballGroup);

    // 6. Particle Field (Stadium Atmosphere Sparks)
    const particleCount = 150;
    const particlesGeo = new THREE.BufferGeometry();
    const posArray = new Float32Array(particleCount * 3);

    for (let i = 0; i < particleCount * 3; i += 3) {
      posArray[i] = (Math.random() - 0.5) * 20;
      posArray[i + 1] = (Math.random() - 0.5) * 20;
      posArray[i + 2] = (Math.random() - 0.5) * 20;
    }

    particlesGeo.setAttribute('position', new THREE.BufferAttribute(posArray, 3));
    const particlesMat = new THREE.PointsMaterial({
      size: 0.06,
      color: 0xF4B400,
      transparent: true,
      opacity: 0.7
    });
    const particleSystem = new THREE.Points(particlesGeo, particlesMat);
    scene.add(particleSystem);

    // 7. Animation Loop
    let animationFrameId;
    let clock = new THREE.Clock();

    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);
      const elapsedTime = clock.getElapsedTime();

      // Spin cricket ball
      ballGroup.rotation.y = elapsedTime * 1.8;
      ballGroup.rotation.x = Math.sin(elapsedTime * 0.8) * 0.5;

      // Pulse red glow light
      redLight.intensity = 2 + Math.sin(elapsedTime * 4) * 0.8;

      // Particle float
      particleSystem.rotation.y = elapsedTime * 0.1;

      // Camera zoom out effect
      if (camera.position.z < 10) {
        camera.position.z += 0.015;
      }

      renderer.render(scene, camera);
    };

    animate();

    // Handle Resize
    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    window.addEventListener('resize', handleResize);

    return () => {
      clearTimeout(timer);
      clearTimeout(autoTimer);
      window.removeEventListener('resize', handleResize);
      cancelAnimationFrame(animationFrameId);
      if (container && renderer.domElement) {
        container.removeChild(renderer.domElement);
      }
      renderer.dispose();
    };
  }, [onComplete]);

  return (
    <div className="relative w-full h-screen bg-[#071711] overflow-hidden">
      {/* 3D WebGL Canvas */}
      <div ref={mountRef} className="absolute inset-0 w-full h-full" />

      {/* Overlay Branding Text */}
      <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center px-4">
        <div className="animate-fade-in space-y-4">
          <img src="/logo.svg" alt="CricDrive Logo" className="w-28 h-28 mx-auto filter drop-shadow-[0_0_20px_rgba(244,180,0,0.6)] animate-bounce" />
          <h1 className="text-5xl md:text-7xl font-extrabold text-white tracking-wider font-heading">
            CRIC<span className="text-gold-gradient">DRIVE</span>
          </h1>
          <p className="text-lg md:text-xl text-emerald-200 tracking-widest uppercase font-medium">
            "Drive every match, ball by ball."
          </p>
        </div>
      </div>

      {/* Skip Button */}
      {showSkip && (
        <button
          onClick={onComplete}
          className="absolute bottom-8 right-8 z-30 px-6 py-2.5 rounded-full glass-card text-emerald-300 font-semibold text-sm hover:text-white hover:bg-emerald-800/50 transition-all cursor-pointer shadow-lg border border-emerald-500/30 flex items-center space-x-2"
        >
          <span>Skip Intro</span>
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 5l7 7-7 7M5 5l7 7-7 7" />
          </svg>
        </button>
      )}
    </div>
  );
};

"use client";

import React, { useEffect, useRef } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

interface CrtTvCanvasProps {
  powerOn: boolean;
  channelIndex: number;
  knockTrigger: number;
  scrollProgress: number;
}

export function CrtTvCanvas({
  powerOn,
  channelIndex,
  knockTrigger,
  scrollProgress,
}: CrtTvCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef({ powerOn, channelIndex, knockTrigger, scrollProgress, knockVel: 0 });

  useEffect(() => {
    stateRef.current.powerOn = powerOn;
    stateRef.current.channelIndex = channelIndex;
    stateRef.current.scrollProgress = scrollProgress;
  }, [powerOn, channelIndex, scrollProgress]);

  useEffect(() => {
    if (knockTrigger > 0) {
      stateRef.current.knockVel = 0.25;
    }
  }, [knockTrigger]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    try {
      if (!document.createElement("canvas").getContext("webgl2")) return;
    } catch {
      return;
    }

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

    const camera = new THREE.PerspectiveCamera(35, window.innerWidth / window.innerHeight, 0.1, 100);
    camera.position.set(0, 0, 7.2);

    const tvGroup = new THREE.Group();
    tvGroup.visible = false; // Sketchfab realistic 3D OLD TV is the hero centerpiece
    tvGroup.rotation.set(0.08, -0.18, 0.04);
    scene.add(tvGroup);

    // Graphite CRT Cabinet (#292B27)
    const cabinetGeo = new THREE.BoxGeometry(2.8, 2.2, 1.9);
    const cabinetMat = new THREE.MeshStandardMaterial({
      color: "#292B27",
      roughness: 0.65,
      metalness: 0.2,
    });
    const cabinet = new THREE.Mesh(cabinetGeo, cabinetMat);
    tvGroup.add(cabinet);

    // Glowing Acid Lime CRT Screen (#D6FF00)
    const screenGeo = new THREE.PlaneGeometry(1.95, 1.55);
    const screenMat = new THREE.MeshStandardMaterial({
      color: "#D6FF00",
      emissive: "#D6FF00",
      emissiveIntensity: 0.85,
      roughness: 0.15,
      metalness: 0.1,
    });
    const screen = new THREE.Mesh(screenGeo, screenMat);
    screen.position.set(-0.22, 0.05, 0.96);
    tvGroup.add(screen);

    // Orange Tuning Dial (#FF713D)
    const dialGeo = new THREE.CylinderGeometry(0.18, 0.18, 0.14, 24);
    const dialMat = new THREE.MeshStandardMaterial({
      color: "#FF713D",
      roughness: 0.35,
      metalness: 0.15,
    });
    const dial = new THREE.Mesh(dialGeo, dialMat);
    dial.rotation.x = Math.PI / 2;
    dial.position.set(1.02, 0.25, 0.96);
    tvGroup.add(dial);

    // Lime Power LED
    const ledGeo = new THREE.SphereGeometry(0.045, 12, 12);
    const ledMat = new THREE.MeshStandardMaterial({
      color: "#D6FF00",
      emissive: "#D6FF00",
      emissiveIntensity: 1.5,
    });
    const led = new THREE.Mesh(ledGeo, ledMat);
    led.position.set(1.02, -0.65, 0.96);
    tvGroup.add(led);

    // Lime Volumetric Spill Light
    const limeLight = new THREE.PointLight("#D6FF00", 3.5, 9);
    limeLight.position.set(-0.2, 0.1, 2.2);
    scene.add(limeLight);

    // Multiple Orbiting 3D Items (Endless Loop)
    const orbitGroup = new THREE.Group();
    scene.add(orbitGroup);
    const orbitItems: THREE.Mesh[] = [];
    const itemGeos = [
      new THREE.OctahedronGeometry(0.24, 0),
      new THREE.TorusGeometry(0.22, 0.06, 12, 24),
      new THREE.BoxGeometry(0.28, 0.28, 0.28),
      new THREE.TetrahedronGeometry(0.25, 0),
    ];
    const itemMat = new THREE.MeshStandardMaterial({
      color: "#D6FF00",
      emissive: "#A8D900",
      emissiveIntensity: 0.4,
      wireframe: true,
    });
    for (let i = 0; i < 8; i++) {
      const mesh = new THREE.Mesh(itemGeos[i % itemGeos.length], itemMat);
      const angle = (i / 8) * Math.PI * 2;
      const radius = 3.1 + (i % 2) * 0.7;
      mesh.position.set(Math.cos(angle) * radius, Math.sin(angle * 2) * 0.9, Math.sin(angle) * radius * 0.6);
      orbitGroup.add(mesh);
      orbitItems.push(mesh);
    }

    const sun = new THREE.DirectionalLight("#ffffff", 1.8);
    sun.position.set(4, 5, 5);
    scene.add(sun);

    const pointer = { x: 0, y: 0 };
    const onPointerMove = (e: PointerEvent) => {
      pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.y = -(e.clientY / window.innerHeight) * 2 + 1;
    };
    window.addEventListener("pointermove", onPointerMove);

    const onResize = () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    };
    window.addEventListener("resize", onResize);

    let last = 0;
    const tick = (time: number) => {
      const dt = Math.min((time - last) / 1000, 0.1);
      last = time;
      const st = stateRef.current;

      if (!reduceMotion) {
        const { damp } = THREE.MathUtils;
        tvGroup.rotation.y = damp(tvGroup.rotation.y, -0.18 + pointer.x * 0.28 + st.scrollProgress * 0.8, 4, dt);
        tvGroup.rotation.x = damp(tvGroup.rotation.x, 0.08 - pointer.y * 0.2, 4, dt);
        dial.rotation.z = damp(dial.rotation.z, st.channelIndex * 0.6, 6, dt);

        if (st.knockVel > 0.001) {
          tvGroup.position.z = -st.knockVel;
          st.knockVel *= 0.85;
        } else {
          tvGroup.position.z = damp(tvGroup.position.z, 0, 6, dt);
        }

        // Endless loop rotation for orbiting 3D items
        orbitGroup.rotation.y += dt * 0.35;
        orbitItems.forEach((m, idx) => {
          m.rotation.x += dt * (0.4 + idx * 0.05);
          m.rotation.y += dt * 0.5;
        });
      }

      screenMat.emissiveIntensity = st.powerOn ? 0.85 : 0.02;
      screen.scale.y = st.powerOn ? 1 : 0.015;
      limeLight.intensity = st.powerOn ? 3.5 : 0.1;

      renderer.render(scene, camera);
    };

    const io = new IntersectionObserver(([entry]) => {
      renderer.setAnimationLoop(entry.isIntersecting ? tick : null);
    });
    io.observe(canvas);

    return () => {
      io.disconnect();
      renderer.setAnimationLoop(null);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("resize", onResize);
      cabinetGeo.dispose();
      cabinetMat.dispose();
      screenGeo.dispose();
      screenMat.dispose();
      dialGeo.dispose();
      dialMat.dispose();
      ledGeo.dispose();
      ledMat.dispose();
      pmrem.dispose();
      renderer.dispose();
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-label="Interactive 3D Vizva CRT Television"
      role="img"
      className="pointer-events-none fixed inset-0 z-10 h-full w-full"
    />
  );
}

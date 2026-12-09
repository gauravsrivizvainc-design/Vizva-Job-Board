"use client";

import React, { useEffect, useRef } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

export function ThreeHeroCanvas() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    // WebGL fallback check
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

    const camera = new THREE.PerspectiveCamera(
      35,
      window.innerWidth / window.innerHeight,
      0.1,
      100
    );
    camera.position.set(0, 0, 6.5);

    const rig = new THREE.Group();
    scene.add(rig);

    // Wireframe glowing sphere + inner metallic core (inspired by the 3D Field Guide)
    const outerGeo = new THREE.IcosahedronGeometry(1.55, 2);
    const outerMat = new THREE.MeshStandardMaterial({
      color: "#6366f1",
      wireframe: true,
      emissive: "#4f46e5",
      emissiveIntensity: 0.45,
      roughness: 0.25,
      metalness: 0.8,
    });
    const outerSphere = new THREE.Mesh(outerGeo, outerMat);
    rig.add(outerSphere);

    const innerGeo = new THREE.IcosahedronGeometry(1.1, 1);
    const innerMat = new THREE.MeshStandardMaterial({
      color: "#10b981",
      metalness: 0.85,
      roughness: 0.2,
      wireframe: true,
    });
    const innerSphere = new THREE.Mesh(innerGeo, innerMat);
    rig.add(innerSphere);

    const sun = new THREE.DirectionalLight("#ffffff", 2);
    sun.position.set(3, 4, 5);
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

      if (!reduceMotion) {
        const { damp } = THREE.MathUtils;
        const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
        const scrollRatio = Math.min(1, Math.max(0, window.scrollY / maxScroll));

        rig.rotation.y = damp(rig.rotation.y, pointer.x * 0.45 + scrollRatio * Math.PI, 4, dt);
        rig.rotation.x = damp(rig.rotation.x, -pointer.y * 0.3 + scrollRatio * 0.6, 4, dt);
        rig.position.x = damp(rig.position.x, Math.sin(scrollRatio * Math.PI) * 1.1, 3, dt);
        camera.position.z = damp(camera.position.z, 6.5 - scrollRatio * 1.4, 3, dt);

        outerSphere.rotation.y += dt * 0.15;
        innerSphere.rotation.y -= dt * 0.22;
      }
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
      outerGeo.dispose();
      outerMat.dispose();
      innerGeo.dispose();
      innerMat.dispose();
      pmrem.dispose();
      renderer.dispose();
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-label="Interactive 3D Vizva Job Board sphere"
      role="img"
      className="pointer-events-none fixed inset-0 z-0 h-full w-full opacity-55"
    />
  );
}

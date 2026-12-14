import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import HeroMascot from './HeroMascot';
import './PendulumHero.css';

/**
 * Splits a multi-word phrase into 2-3 compact stacked uppercase lines
 * so the pendulum sweeps completely past both left and right edges of every word.
 */
function splitIntoCompactLines(text, fallbackLines = []) {
  const clean = String(text || '').trim().toUpperCase();
  if (!clean) return fallbackLines;
  if (clean.includes('\n')) {
    return clean.split('\n').map((s) => s.trim()).filter(Boolean).slice(0, 3);
  }
  const words = clean.split(/\s+/).filter(Boolean);
  if (words.length <= 3 && words.every((w) => w.length <= 12)) {
    // Group short adjacent connector words like "&" onto the previous or next line
    const lines = [];
    for (let i = 0; i < words.length; i++) {
      const w = words[i];
      if ((w === '&' || w === 'AND') && lines.length > 0 && lines[lines.length - 1].length <= 8) {
        lines[lines.length - 1] = `${lines[lines.length - 1]} ${w}`;
      } else if (lines.length > 0 && lines[lines.length - 1].length + 1 + w.length <= 10) {
        lines[lines.length - 1] = `${lines[lines.length - 1]} ${w}`;
      } else {
        lines.push(w);
      }
    }
    return lines.slice(0, 3);
  }
  const lines = [];
  let current = '';
  for (const w of words) {
    if (!current) {
      current = w;
    } else if (current.length + 1 + w.length <= 11) {
      current = `${current} ${w}`;
    } else {
      lines.push(current);
      current = w;
    }
  }
  if (current) lines.push(current);
  return lines.slice(0, 3);
}

function createRoundedSquareShape(size, radius) {
  const s = size / 2;
  const r = Math.min(radius, s * 0.48);
  const shape = new THREE.Shape();
  shape.moveTo(-s + r, -s);
  shape.lineTo(s - r, -s);
  shape.quadraticCurveTo(s, -s, s, -s + r);
  shape.lineTo(s, s - r);
  shape.quadraticCurveTo(s, s, s - r, s);
  shape.lineTo(-s + r, s);
  shape.quadraticCurveTo(-s, s, -s, s - r);
  shape.lineTo(-s, -s + r);
  shape.quadraticCurveTo(-s, -s, -s + r, -s);
  return shape;
}

function createMonogramTexture(label = 'PJ') {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#09090b';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = "900 470px 'Anton', Impact, 'Arial Narrow', sans-serif";
    ctx.fillText(label, 512, 535);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  texture.needsUpdate = true;
  return { texture, canvas };
}

export default function PendulumHero({
  heroData,
  scrollToSection,
  mobileMenuOpen,
  setMobileMenuOpen,
  isReady = true
}) {
  const sectionRef = useRef(null);
  const canvasWrapRef = useRef(null);
  const cordLineRef = useRef(null);
  const cordShadowRef = useRef(null);
  const leftLayerRef = useRef(null);
  const rightLayerRef = useRef(null);
  const leftStackRef = useRef(null);
  const rightStackRef = useRef(null);
  const hitboxRef = useRef(null);
  const fallbackTileRef = useRef(null);

  const [webglFailed, setWebglFailed] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [leftIndex, setLeftIndex] = useState(0);
  const [rightIndex, setRightIndex] = useState(0);

  // Distinct left (bright revealed) and right (muted prompt) phrase banks
  // Left & Right always contrast cleanly and fit compactly inside the pendulum's full sweep
  const { leftPhrases, rightPhrases } = useMemo(() => {
    const greetingLine = (heroData?.mainGreeting || "I'm Pranav").trim();
    const firstLeft = greetingLine.toLowerCase() === "i'm pranav"
      ? ["I'M PRANAV", "JADHAV."]
      : splitIntoCompactLines(greetingLine, ["JADHAV."]);

    const rawHeadings = Array.isArray(heroData?.rotatingHeadings) && heroData.rotatingHeadings.length > 0
      ? heroData.rotatingHeadings
      : [
          "MACHINE LEARNING ENGINEER.",
          "LLMOPS & MLOPS SPECIALIST.",
          "GENERATIVE AI ENGINEER.",
          "DEEP LEARNING SPECIALIST."
        ];

    const formattedHeadings = rawHeadings.map((h) => splitIntoCompactLines(h));

    const leftBank = [
      firstLeft,
      ["PRODUCTION", "AI SYSTEMS."],
      ["GEN AI", "ARCHITECT."],
      ["SUB-50MS", "INFERENCE."]
    ];

    const rightBank = [
      formattedHeadings[0] || ["MACHINE", "LEARNING", "ENGINEER."],
      formattedHeadings[1] || ["LLMOPS &", "MLOPS", "ENGINEER."],
      formattedHeadings[2] || ["GENERATIVE", "AI", "ENGINEER."],
      formattedHeadings[3] || ["DEEP", "LEARNING", "SPECIALIST."]
    ];

    return { leftPhrases: leftBank, rightPhrases: rightBank };
  }, [heroData]);

  // Keep phrase lengths accessible inside rAF without re-binding listeners
  const countsRef = useRef({ left: leftPhrases.length, right: rightPhrases.length });
  countsRef.current = { left: leftPhrases.length, right: rightPhrases.length };

  // Physics state stored in ref for zero-lag 60/120fps animation
  const physRef = useRef({
    angle: -0.32,
    angularVel: 0.0,
    isDragging: false,
    yaw: 0,
    pitch: 0,
    dragSamples: [],
    lastLeftSwapDir: -1,
    lastRightSwapDir: 0,
    maxIdleAngle: 0.36,
    needsMeasure: false
  });

  useEffect(() => {
    physRef.current.needsMeasure = true;
  }, [leftIndex, rightIndex]);

  // Reset release angle smoothly as soon as preloader finishes
  useEffect(() => {
    if (isReady && sectionRef.current) {
      const targetAngle = physRef.current.maxIdleAngle || 0.44;
      physRef.current.angle = -targetAngle;
      physRef.current.angularVel = 0.04;
      physRef.current.lastLeftSwapDir = -1;
      physRef.current.lastRightSwapDir = 0;
    }
  }, [isReady]);

  // Main Three.js + Pendulum Physics + Clip-Path Wiper Loop
  useEffect(() => {
    const section = sectionRef.current;
    const canvasWrap = canvasWrapRef.current;
    if (!section || !canvasWrap) return;

    let renderer = null;
    let scene = null;
    let camera = null;
    let tileGroup = null;
    let eyeletAnchor = null;
    let monogramInfo = null;
    let disposed = false;

    const FOV = 34;
    const CAM_Z = 14;
    const PIVOT_ABOVE_FACTOR = 0.55; // pivot height above viewport for wide full-word wipe
    const CORD_LEN_FACTOR = 1.26;    // resting tile center sits cleanly below headline

    let width = section.clientWidth || window.innerWidth;
    let height = section.clientHeight || window.innerHeight;

    const computeMetrics = (w, h) => {
      const aspect = w / Math.max(h, 1);
      const visibleH = 2 * Math.tan((FOV * Math.PI) / 360) * CAM_Z;
      const visibleW = visibleH * aspect;
      const pivotWorldY = (visibleH / 2) + PIVOT_ABOVE_FACTOR * visibleH;
      const cordWorldLen = CORD_LEN_FACTOR * visibleH;
      const pivotScreenX = w / 2;
      const pivotScreenY = -PIVOT_ABOVE_FACTOR * h;

      // Dynamically ensure idle swing clears past BOTH left & right outer edges of headline text
      let textHalfW = w < 640 ? w * 0.25 : Math.min(280, w * 0.24);
      let textTopFromTop = h * 0.26;
      const leftRect = leftStackRef.current?.getBoundingClientRect();
      const rightRect = rightStackRef.current?.getBoundingClientRect();
      const measuredW = Math.max(leftRect?.width || 0, rightRect?.width || 0);
      if (measuredW > 20) {
        textHalfW = measuredW / 2;
        textTopFromTop = Math.min(
          leftRect?.top ?? textTopFromTop,
          rightRect?.top ?? textTopFromTop
        );
      }

      const distPivotToTextTop = Math.max(120, (PIVOT_ABOVE_FACTOR * h) + textTopFromTop);
      const marginPx = w < 640 ? 22 : 58;
      const neededTan = (textHalfW + marginPx) / distPivotToTextTop;
      const tileLimitTan = ((w * 0.44) - (w < 640 ? 52 : 76)) / (CORD_LEN_FACTOR * h);
      const desiredAngle = Math.atan(neededTan);
      const maxAngleBound = Math.max(0.14, Math.atan(tileLimitTan));
      const maxIdleAngle = Math.min(0.62, Math.max(desiredAngle, 0.28), maxAngleBound);

      const tileScale = w < 640
        ? Math.min(0.80, (visibleW * 0.28) / 1.52)
        : w < 1024
          ? 0.88
          : 0.96;
      return { visibleW, visibleH, pivotWorldY, cordWorldLen, pivotScreenX, pivotScreenY, maxIdleAngle, tileScale };
    };

    let metrics = computeMetrics(width, height);
    physRef.current.maxIdleAngle = metrics.maxIdleAngle;
    physRef.current.angle = -metrics.maxIdleAngle;

    try {
      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: true,
        powerPreference: 'high-performance'
      });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(width, height);
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.12;
      canvasWrap.innerHTML = '';
      canvasWrap.appendChild(renderer.domElement);

      scene = new THREE.Scene();
      camera = new THREE.PerspectiveCamera(FOV, width / Math.max(height, 1), 0.1, 100);
      camera.position.set(0, 0, CAM_Z);

      // Studio Lighting matching satin ceramic finish
      const ambient = new THREE.AmbientLight(0xffffff, 1.35);
      scene.add(ambient);

      const hemi = new THREE.HemisphereLight(0xf8fafc, 0x18181b, 0.95);
      scene.add(hemi);

      const keyLight = new THREE.DirectionalLight(0xffffff, 2.25);
      keyLight.position.set(5, 7, 9);
      scene.add(keyLight);

      const rimLight = new THREE.DirectionalLight(0xdbeafe, 1.15);
      rimLight.position.set(-6, -3, 6);
      scene.add(rimLight);

      const frontFill = new THREE.PointLight(0xffffff, 1.0, 28);
      frontFill.position.set(-1.5, 1.5, 9);
      scene.add(frontFill);

      // Glossy 3D Beveled Squircle Tile Group
      tileGroup = new THREE.Group();

      const tileGeo = new THREE.ExtrudeGeometry(createRoundedSquareShape(1.36, 0.27), {
        depth: 0.22,
        bevelEnabled: true,
        bevelThickness: 0.085,
        bevelSize: 0.085,
        bevelSegments: 10,
        curveSegments: 28
      });
      tileGeo.center();

      const tileMat = new THREE.MeshPhysicalMaterial({
        color: 0xd9d7d0,
        roughness: 0.24,
        metalness: 0.04,
        clearcoat: 0.85,
        clearcoatRoughness: 0.18,
        reflectivity: 0.9
      });

      const tileMesh = new THREE.Mesh(tileGeo, tileMat);
      tileGroup.add(tileMesh);

      // Crisp Front & Back Monogram ("PJ")
      monogramInfo = createMonogramTexture('PJ');
      const decalMat = new THREE.MeshBasicMaterial({
        map: monogramInfo.texture,
        transparent: true,
        depthWrite: false
      });
      const decalGeo = new THREE.PlaneGeometry(1.18, 1.18);

      const frontDecal = new THREE.Mesh(decalGeo, decalMat);
      frontDecal.position.z = 0.22 / 2 + 0.085 + 0.004;
      tileGroup.add(frontDecal);

      const backDecal = new THREE.Mesh(decalGeo, decalMat);
      backDecal.rotation.y = Math.PI;
      backDecal.position.z = -(0.22 / 2 + 0.085 + 0.004);
      tileGroup.add(backDecal);

      // Top Metallic Eyelet Loop Ring
      const eyeletGeo = new THREE.TorusGeometry(0.082, 0.022, 16, 36);
      const eyeletMat = new THREE.MeshStandardMaterial({
        color: 0xe5e5e5,
        metalness: 0.92,
        roughness: 0.18
      });
      const eyeletMesh = new THREE.Mesh(eyeletGeo, eyeletMat);
      eyeletMesh.position.set(0, 0.81, 0);
      tileGroup.add(eyeletMesh);

      // Anchor point at top of eyelet ring where the cord attaches
      eyeletAnchor = new THREE.Object3D();
      eyeletAnchor.position.set(0, 0.88, 0);
      tileGroup.add(eyeletAnchor);

      tileGroup.scale.setScalar(metrics.tileScale);
      scene.add(tileGroup);

      // Recalculate swing bounds whenever phrase widths update or fonts finish loading
      if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(() => {
          if (disposed || !monogramInfo) return;
          const ctx = monogramInfo.canvas.getContext('2d');
          if (ctx) {
            ctx.clearRect(0, 0, monogramInfo.canvas.width, monogramInfo.canvas.height);
            ctx.fillStyle = '#09090b';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.font = "900 470px 'Anton', Impact, 'Arial Narrow', sans-serif";
            ctx.fillText('PJ', 512, 535);
            monogramInfo.texture.needsUpdate = true;
          }
          metrics = computeMetrics(width, height);
          physRef.current.maxIdleAngle = metrics.maxIdleAngle;
        });
      }
    } catch {
      setWebglFailed(true);
    }

    const handleResize = () => {
      if (!section) return;
      width = section.clientWidth || window.innerWidth;
      height = section.clientHeight || window.innerHeight;
      metrics = computeMetrics(width, height);
      physRef.current.maxIdleAngle = metrics.maxIdleAngle;

      if (renderer && camera) {
        camera.aspect = width / Math.max(height, 1);
        camera.updateProjectionMatrix();
        renderer.setSize(width, height);
      }
      if (tileGroup) {
        tileGroup.scale.setScalar(metrics.tileScale);
      }
    };

    window.addEventListener('resize', handleResize);

    const worldVec = new THREE.Vector3();
    let lastTime = performance.now();
    let rafId = 0;

    const animate = (now) => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(0.033, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const phys = physRef.current;
      if (phys.needsMeasure) {
        phys.needsMeasure = false;
        metrics = computeMetrics(width, height);
        phys.maxIdleAngle = metrics.maxIdleAngle;
      }

      if (!phys.isDragging) {
        // Real pendulum gravity + gentle sustain for perpetual luxury motion
        const gOverL = 3.45;
        const angularAcc = -gOverL * Math.sin(phys.angle);
        phys.angularVel += angularAcc * dt;
        phys.angularVel *= Math.pow(0.992, dt * 60);

        const maxAmp = metrics.maxIdleAngle;
        const currentEnergy = 0.5 * phys.angularVel * phys.angularVel + gOverL * (1 - Math.cos(phys.angle));
        const targetEnergy = gOverL * (1 - Math.cos(maxAmp));

        if (currentEnergy < targetEnergy * 0.99) {
          const dir = Math.abs(phys.angularVel) > 0.004
            ? Math.sign(phys.angularVel)
            : (phys.angle >= 0 ? -1 : 1);
          phys.angularVel += dir * (targetEnergy - currentEnergy) * 0.065 * (dt * 60);
        }

        phys.angle += phys.angularVel * dt;
        phys.angle = Math.max(-0.95, Math.min(0.95, phys.angle));
      }

      // Subtle 3D tilt reaction to motion & speed
      const targetYaw = Math.max(-0.48, Math.min(0.48, phys.angularVel * 0.65));
      const targetPitch = Math.max(-0.22, Math.min(0.22, -Math.abs(phys.angularVel) * 0.16));
      phys.yaw += (targetYaw - phys.yaw) * Math.min(1, dt * 8);
      phys.pitch += (targetPitch - phys.pitch) * Math.min(1, dt * 8);

      // Advance text pairs invisibly ONLY after cord passes completely outside the word edges
      const swapZoneThreshold = metrics.maxIdleAngle * 0.88;
      if (phys.angle > swapZoneThreshold && phys.lastRightSwapDir !== 1) {
        phys.lastRightSwapDir = 1;
        phys.lastLeftSwapDir = 0;
        setRightIndex((prev) => (prev + 1) % countsRef.current.right);
      } else if (phys.angle < -swapZoneThreshold && phys.lastLeftSwapDir !== -1) {
        phys.lastLeftSwapDir = -1;
        phys.lastRightSwapDir = 0;
        setLeftIndex((prev) => (prev + 1) % countsRef.current.left);
      }

      // Compute exact tile world coordinates from pivot
      const sinA = Math.sin(phys.angle);
      const cosA = Math.cos(phys.angle);
      const tileWorldX = metrics.cordWorldLen * sinA;
      const tileWorldY = metrics.pivotWorldY - metrics.cordWorldLen * cosA;

      let eyeScreenX = metrics.pivotScreenX + CORD_LEN_FACTOR * height * sinA;
      let eyeScreenY = metrics.pivotScreenY + CORD_LEN_FACTOR * height * cosA;
      let tileScreenX = eyeScreenX;
      let tileScreenY = eyeScreenY;

      if (renderer && scene && camera && tileGroup && eyeletAnchor) {
        tileGroup.position.set(tileWorldX, tileWorldY, 0);
        tileGroup.rotation.set(phys.pitch, phys.yaw, phys.angle);
        tileGroup.updateMatrixWorld(true);

        // Project tile center to screen pixels for the interactive hitbox
        worldVec.set(tileWorldX, tileWorldY, 0).project(camera);
        tileScreenX = (worldVec.x * 0.5 + 0.5) * width;
        tileScreenY = (-worldVec.y * 0.5 + 0.5) * height;

        // Project top eyelet world position so the SVG cord stays locked pixel-for-pixel
        eyeletAnchor.getWorldPosition(worldVec).project(camera);
        eyeScreenX = (worldVec.x * 0.5 + 0.5) * width;
        eyeScreenY = (-worldVec.y * 0.5 + 0.5) * height;

        renderer.render(scene, camera);
      } else {
        // CSS fallback projection math if WebGL context is unavailable
        const distPx = CORD_LEN_FACTOR * height;
        tileScreenX = metrics.pivotScreenX + distPx * sinA;
        tileScreenY = metrics.pivotScreenY + distPx * cosA;
        const eyeletOffset = 68;
        eyeScreenX = tileScreenX - eyeletOffset * sinA;
        eyeScreenY = tileScreenY - eyeletOffset * cosA;

        if (fallbackTileRef.current) {
          fallbackTileRef.current.style.transform =
            `translate3d(${tileScreenX}px, ${tileScreenY}px, 0) rotate(${phys.angle}rad)`;
        }
      }

      // Position invisible drag hitbox directly over the 3D tile
      if (hitboxRef.current) {
        hitboxRef.current.style.transform = `translate3d(${tileScreenX}px, ${tileScreenY}px, 0)`;
      }

      // Update taut cord SVG coordinates and exact collinear clip-path polygons across headline
      const dx = eyeScreenX - metrics.pivotScreenX;
      const dy = Math.max(1, eyeScreenY - metrics.pivotScreenY);
      const slope = dx / dy;

      const cordTopX = metrics.pivotScreenX + (0 - metrics.pivotScreenY) * slope;
      const cordBotX = metrics.pivotScreenX + (height - metrics.pivotScreenY) * slope;

      if (cordLineRef.current) {
        cordLineRef.current.setAttribute('x1', cordTopX.toFixed(2));
        cordLineRef.current.setAttribute('y1', '0');
        cordLineRef.current.setAttribute('x2', eyeScreenX.toFixed(2));
        cordLineRef.current.setAttribute('y2', eyeScreenY.toFixed(2));
      }
      if (cordShadowRef.current) {
        cordShadowRef.current.setAttribute('x1', (cordTopX + 2).toFixed(2));
        cordShadowRef.current.setAttribute('y1', '0');
        cordShadowRef.current.setAttribute('x2', (eyeScreenX + 2).toFixed(2));
        cordShadowRef.current.setAttribute('y2', eyeScreenY.toFixed(2));
      }

      // Clip-path polygons split headline cleanly along the exact cord line
      if (leftLayerRef.current) {
        leftLayerRef.current.style.clipPath =
          `polygon(0px 0px, ${cordTopX.toFixed(2)}px 0px, ${cordBotX.toFixed(2)}px 100%, 0px 100%)`;
      }
      if (rightLayerRef.current) {
        rightLayerRef.current.style.clipPath =
          `polygon(${cordTopX.toFixed(2)}px 0px, 100% 0px, 100% 100%, ${cordBotX.toFixed(2)}px 100%)`;
      }
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
      if (monogramInfo?.texture) monogramInfo.texture.dispose();
      if (renderer) {
        renderer.dispose();
        if (renderer.domElement && renderer.domElement.parentNode) {
          renderer.domElement.parentNode.removeChild(renderer.domElement);
        }
      }
    };
  }, []);

  // Grab & Throw Pointer Handlers on the 3D Tile
  const computeAngleFromPointer = (clientX, clientY) => {
    const section = sectionRef.current;
    if (!section) return physRef.current.angle;
    const rect = section.getBoundingClientRect();
    const pivotX = rect.left + rect.width / 2;
    const pivotY = rect.top - rect.height * 0.55;
    const rawAngle = Math.atan2(clientX - pivotX, Math.max(40, clientY - pivotY));
    return Math.max(-0.88, Math.min(0.88, rawAngle));
  };

  const handleTilePointerDown = (e) => {
    e.preventDefault();
    const target = e.currentTarget;
    target.setPointerCapture?.(e.pointerId);

    const phys = physRef.current;
    phys.isDragging = true;
    setIsDragging(true);

    const angle = computeAngleFromPointer(e.clientX, e.clientY);
    phys.angle = angle;
    phys.angularVel = 0;
    phys.dragSamples = [{ angle, t: performance.now() }];
  };

  const handleTilePointerMove = (e) => {
    const phys = physRef.current;
    if (!phys.isDragging) return;

    const now = performance.now();
    const angle = computeAngleFromPointer(e.clientX, e.clientY);
    phys.angle = angle;

    phys.dragSamples.push({ angle, t: now });
    // Keep only recent 90ms samples for responsive throw velocity
    while (phys.dragSamples.length > 2 && now - phys.dragSamples[0].t > 90) {
      phys.dragSamples.shift();
    }
    if (phys.dragSamples.length >= 2) {
      const first = phys.dragSamples[0];
      const dt = Math.max(0.016, (now - first.t) / 1000);
      phys.angularVel = Math.max(-4.5, Math.min(4.5, (angle - first.angle) / dt));
    }
  };

  const handleTilePointerUp = (e) => {
    const phys = physRef.current;
    if (!phys.isDragging) return;
    e.currentTarget?.releasePointerCapture?.(e.pointerId);

    const now = performance.now();
    if (phys.dragSamples.length >= 2) {
      const first = phys.dragSamples[0];
      const last = phys.dragSamples[phys.dragSamples.length - 1];
      const dt = Math.max(0.016, (now - first.t) / 1000);
      const throwVel = (last.angle - first.angle) / dt;
      phys.angularVel = Math.max(-4.8, Math.min(4.8, throwVel));
    }
    phys.isDragging = false;
    setIsDragging(false);
  };

  const activeLeft = leftPhrases[leftIndex % leftPhrases.length] || ["I'M PRANAV", "JADHAV."];
  const activeRight = rightPhrases[rightIndex % rightPhrases.length] || ["MACHINE LEARNING", "ENGINEER."];

  return (
    <section className="pendulum-hero-section" id="home" ref={sectionRef}>
      {/* Subtle Matte Film Grain */}
      <div className="pendulum-grain-overlay" aria-hidden="true"></div>

      {/* Top Navigation Bar */}
      <header className="pendulum-header">
        <a
          href="#home"
          className="pendulum-brand-link"
          onClick={(e) => {
            e.preventDefault();
            scrollToSection('home');
          }}
          aria-label="Homepage"
        >
          <span className="pendulum-brand-tile" aria-hidden="true">PJ</span>
          <span className="pendulum-brand-name">
            {heroData?.navBrand || 'PranavJadhav'}
          </span>
        </a>

        <div className="pendulum-header-actions">
          <button
            type="button"
            className="pendulum-pill-cta"
            onClick={() => scrollToSection('contact')}
            id="hero-contact-btn"
          >
            {heroData?.contactButtonText || 'Contact'}
          </button>

          <button
            type="button"
            className="yaros-hamburger-btn"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label="Toggle Navigation"
          >
            <span className={`yaros-bar ${mobileMenuOpen ? 'open-1' : ''}`}></span>
            <span className={`yaros-bar ${mobileMenuOpen ? 'open-2' : ''}`}></span>
            <span className={`yaros-bar ${mobileMenuOpen ? 'open-3' : ''}`}></span>
          </button>
        </div>
      </header>

      {/* Fullscreen Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="yaros-nav-drawer">
          <a href="#skills" onClick={(e) => { e.preventDefault(); scrollToSection('skills'); setMobileMenuOpen(false); }}>TECH STACK</a>
          <a href="#capabilities" onClick={(e) => { e.preventDefault(); scrollToSection('capabilities'); setMobileMenuOpen(false); }}>WORK THAT MEASURABLE</a>
          <a href="#automation" onClick={(e) => { e.preventDefault(); scrollToSection('automation'); setMobileMenuOpen(false); }}>AUTOMATION</a>
          <a href="#impact" onClick={(e) => { e.preventDefault(); scrollToSection('impact'); setMobileMenuOpen(false); }}>IMPACT</a>
          <a href="#experience" onClick={(e) => { e.preventDefault(); scrollToSection('experience'); setMobileMenuOpen(false); }}>EXPERIENCE</a>
          <a href="#contact" onClick={(e) => { e.preventDefault(); scrollToSection('contact'); setMobileMenuOpen(false); }}>CONTACT</a>
          <button
            type="button"
            className="yaros-contact-btn drawer-contact-btn"
            onClick={() => { setMobileMenuOpen(false); scrollToSection('contact'); }}
          >
            {heroData?.contactButtonText || 'Contact'}
          </button>
        </div>
      )}

      {/* Accessible SEO Screen Reader Heading */}
      <h1 className="sr-only">
        {heroData?.mainGreeting || "I'm Pranav"} — {heroData?.roleBadge || 'Production ML & LLMOps Engineer'} — Machine Learning Engineer
      </h1>

      {/* Center Giant Typography with Cord Clip-Path Wiper */}
      <div className="pendulum-text-stage" aria-hidden="true">
        {/* Right Side of Cord (Muted Slate) */}
        <div className="pendulum-text-layer layer-right" ref={rightLayerRef}>
          <div className="pendulum-headline-stack" ref={rightStackRef}>
            {activeRight.map((line, i) => (
              <span key={i} className="pendulum-headline-line">{line}</span>
            ))}
          </div>
        </div>

        {/* Left Side of Cord (Crisp Revealed Ivory White) */}
        <div className="pendulum-text-layer layer-left" ref={leftLayerRef}>
          <div className="pendulum-headline-stack" ref={leftStackRef}>
            {activeLeft.map((line, i) => (
              <span key={i} className="pendulum-headline-line">{line}</span>
            ))}
          </div>
        </div>
      </div>

      {/* Taut Metallic-Ivory Cord Overlay */}
      <svg className="pendulum-cord-svg" aria-hidden="true">
        <line
          ref={cordShadowRef}
          x1="50%"
          y1="0"
          x2="50%"
          y2="65%"
          stroke="rgba(0,0,0,0.45)"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        <line
          ref={cordLineRef}
          x1="50%"
          y1="0"
          x2="50%"
          y2="65%"
          stroke="#dedad0"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </svg>

      {/* Three.js Glossy 3D Pendulum Tile */}
      <div className="pendulum-three-canvas-wrap" ref={canvasWrapRef} aria-hidden="true" />

      {/* 3D Mascot Character walking into position beside headline & pointing left */}
      <HeroMascot isReady={isReady} />

      {/* Graceful CSS Fallback Tile if WebGL Context Fails */}
      {webglFailed && (
        <div
          ref={fallbackTileRef}
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: '132px',
            height: '132px',
            marginLeft: '-66px',
            marginTop: '-66px',
            borderRadius: '28px',
            background: 'linear-gradient(145deg, #eae8e2 0%, #c6c3ba 100%)',
            boxShadow: 'inset 0 2px 6px rgba(255,255,255,0.9), 0 24px 50px rgba(0,0,0,0.65)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontFamily: "'Anton', Impact, sans-serif",
            fontSize: '58px',
            color: '#09090b',
            zIndex: 25,
            pointerEvents: 'none'
          }}
        >
          PJ
        </div>
      )}

      {/* Interactive Pointer Hitbox for Grab & Throw Physics */}
      <div
        ref={hitboxRef}
        className={`pendulum-tile-hitbox ${isDragging ? 'is-dragging' : ''}`}
        onPointerDown={handleTilePointerDown}
        onPointerMove={handleTilePointerMove}
        onPointerUp={handleTilePointerUp}
        onPointerCancel={handleTilePointerUp}
        role="slider"
        aria-label="Interactive 3D Pendulum — grab and throw"
        aria-valuetext={`${activeLeft.join(' ')} / ${activeRight.join(' ')}`}
      />

      {/* Bottom Center Role Stack */}
      <div className="pendulum-bottom-meta">
        <div className="pendulum-bottom-role">
          <span className="pendulum-bottom-role-bolt">⚡</span>
          <span>{heroData?.roleBadge || 'Production ML & LLMOps Engineer'}</span>
        </div>
      </div>
    </section>
  );
}

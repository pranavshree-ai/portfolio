import React, { useEffect, useRef, useState } from 'react';
import { Move, RotateCw } from 'lucide-react';
import './LanyardIdSection.css';

const CYCLING_VERBS = ['use.', 'trust.', 'scale.', 'deploy.'];

export default function LanyardIdSection({ aboutData, heroData, scrollToSection }) {
  const stageRef = useRef(null);
  const strapRef = useRef(null);
  const cardAnchorRef = useRef(null);

  const [isFlipped, setIsFlipped] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [typedWord, setTypedWord] = useState(CYCLING_VERBS[0]);

  // Physics state in ref for 60/120fps motion without React re-renders
  const physRef = useRef({
    anchorX: 260,
    anchorY: -90,
    restLen: 245,
    x: 260,
    y: 155,
    vx: 0,
    vy: 0,
    cardAngle: -0.055,
    angularVel: 0,
    isDragging: false,
    grabOffsetX: 0,
    grabOffsetY: 0,
    downClientX: 0,
    downClientY: 0,
    movedDist: 0,
    samples: []
  });

  // Typewriter cycling accent word ("use." -> "trust." -> "scale." -> "deploy.")
  useEffect(() => {
    let wordIdx = 0;
    let phase = 'hold'; // 'hold' | 'deleting' | 'pause' | 'typing'
    let phaseStart = performance.now();
    let rafId = 0;

    const HOLD_MS = 1900;
    const DELETE_CHAR_MS = 55;
    const PAUSE_MS = 220;
    const TYPE_CHAR_MS = 85;

    const tick = (now) => {
      rafId = requestAnimationFrame(tick);
      const word = CYCLING_VERBS[wordIdx];
      const elapsed = now - phaseStart;

      if (phase === 'hold') {
        if (elapsed >= HOLD_MS) {
          phase = 'deleting';
          phaseStart = now;
        }
      } else if (phase === 'deleting') {
        const charsRemoved = Math.floor(elapsed / DELETE_CHAR_MS);
        const remaining = Math.max(0, word.length - charsRemoved);
        setTypedWord(word.slice(0, remaining));
        if (remaining === 0) {
          phase = 'pause';
          phaseStart = now;
        }
      } else if (phase === 'pause') {
        if (elapsed >= PAUSE_MS) {
          wordIdx = (wordIdx + 1) % CYCLING_VERBS.length;
          phase = 'typing';
          phaseStart = now;
        }
      } else if (phase === 'typing') {
        const nextWord = CYCLING_VERBS[wordIdx];
        const count = Math.min(nextWord.length, Math.floor(elapsed / TYPE_CHAR_MS));
        setTypedWord(nextWord.slice(0, count));
        if (count >= nextWord.length) {
          phase = 'hold';
          phaseStart = now;
        }
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  // Main 2-DOF Spring-Tethered Lanyard & ID Card Physics Loop
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;

    const updateBounds = (resetPos = false) => {
      const w = stage.clientWidth || 520;
      const h = stage.clientHeight || 620;
      const anchorX = w * 0.50;
      const anchorY = -95;
      const restClipY = h < 500 ? 110 : 155;
      const restLen = restClipY - anchorY;

      const p = physRef.current;
      p.anchorX = anchorX;
      p.anchorY = anchorY;
      p.restLen = restLen;
      if (resetPos) {
        p.x = anchorX - 10;
        p.y = restClipY;
        p.vx = 0;
        p.vy = 0;
        p.cardAngle = -0.055;
        p.angularVel = 0;
      }
    };

    updateBounds(true);

    const handleResize = () => updateBounds(false);
    window.addEventListener('resize', handleResize);

    let lastTime = performance.now();
    let rafId = 0;

    const step = (now) => {
      rafId = requestAnimationFrame(step);
      const dt = Math.min(0.032, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const p = physRef.current;
      const dx = p.x - p.anchorX;
      const dy = p.y - p.anchorY;
      const dist = Math.max(1, Math.hypot(dx, dy));

      if (!p.isDragging) {
        // Gravity + elastic lanyard tether restoring force
        const nx = dx / dist;
        const ny = dy / dist;
        const gravity = 1480;
        const stiffness = 125;

        // Ambient breeze nudge at rest so pass feels subtly physical
        const idleTargetX = p.anchorX + Math.sin(now * 0.0011) * 14;
        const breezeFx = (idleTargetX - p.x) * 3.2;

        // Pull along lanyard when stretched beyond natural rest length, push gently if compressed
        const stretch = dist - p.restLen;
        const springMag = stretch > 0 ? stretch * stiffness : stretch * (stiffness * 0.35);

        const fx = -nx * springMag + breezeFx;
        const fy = -ny * springMag + gravity * 0.14;

        p.vx += fx * dt;
        p.vy += fy * dt;

        // Smooth viscous air damping
        const damp = Math.pow(0.92, dt * 60);
        p.vx *= damp;
        p.vy *= damp;

        p.x += p.vx * dt;
        p.y += p.vy * dt;

        // Clamp bounds softly inside stage area
        const w = stage.clientWidth || 520;
        const h = stage.clientHeight || 620;
        p.x = Math.max(-w * 0.35, Math.min(w * 1.35, p.x));
        p.y = Math.max(-60, Math.min(h * 0.85, p.y));
      }

      // Compute strap angle & trailing card pendulum tilt
      const sdx = p.x - p.anchorX;
      const sdy = Math.max(24, p.y - p.anchorY);
      const strapDist = Math.hypot(sdx, p.y - p.anchorY);
      const strapRad = -Math.atan2(sdx, sdy);

      // Card follows strap angle plus velocity drag banking inertia
      const targetCardRad = strapRad * 1.15 - Math.max(-0.28, Math.min(0.28, p.vx * 0.00024));
      const angAcc = (targetCardRad - p.cardAngle) * 52 - p.angularVel * 7.2;
      p.angularVel += angAcc * dt;
      p.cardAngle += p.angularVel * dt;

      if (strapRef.current) {
        strapRef.current.style.height = `${Math.max(40, strapDist)}px`;
        strapRef.current.style.transform =
          `translate3d(${p.anchorX.toFixed(2)}px, ${p.anchorY.toFixed(2)}px, 0) rotate(${strapRad.toFixed(4)}rad)`;
      }

      if (cardAnchorRef.current) {
        cardAnchorRef.current.style.transform =
          `translate3d(${p.x.toFixed(2)}px, ${p.y.toFixed(2)}px, 0) rotate(${p.cardAngle.toFixed(4)}rad)`;
      }
    };

    rafId = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  // Drag & Throw + Click-to-Flip Pointer Handlers
  const handlePointerDown = (e) => {
    e.preventDefault();
    const stage = stageRef.current;
    if (!stage) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);

    const rect = stage.getBoundingClientRect();
    const localX = e.clientX - rect.left;
    const localY = e.clientY - rect.top;

    const p = physRef.current;
    p.isDragging = true;
    p.grabOffsetX = p.x - localX;
    p.grabOffsetY = p.y - localY;
    p.downClientX = e.clientX;
    p.downClientY = e.clientY;
    p.movedDist = 0;
    p.vx = 0;
    p.vy = 0;
    p.samples = [{ x: p.x, y: p.y, t: performance.now() }];
    setIsDragging(true);
  };

  const handlePointerMove = (e) => {
    const p = physRef.current;
    if (!p.isDragging || !stageRef.current) return;

    const distMoved = Math.hypot(e.clientX - p.downClientX, e.clientY - p.downClientY);
    if (distMoved > p.movedDist) p.movedDist = distMoved;

    const rect = stageRef.current.getBoundingClientRect();
    const localX = e.clientX - rect.left;
    const localY = e.clientY - rect.top;

    const nextX = localX + p.grabOffsetX;
    const nextY = Math.max(15, localY + p.grabOffsetY);

    const now = performance.now();
    p.vx = (nextX - p.x) * 18;
    p.x = nextX;
    p.y = nextY;

    p.samples.push({ x: p.x, y: p.y, t: now });
    while (p.samples.length > 2 && now - p.samples[0].t > 85) {
      p.samples.shift();
    }
  };

  const handlePointerUp = (e) => {
    const p = physRef.current;
    if (!p.isDragging) return;
    e.currentTarget.releasePointerCapture?.(e.pointerId);

    if (p.movedDist < 7) {
      // Clean click without dragging -> flip the ID card 180deg
      setIsFlipped((prev) => !prev);
      p.angularVel += 1.4;
    } else if (p.samples.length >= 2) {
      // Throw velocity impulse from pointer release
      const first = p.samples[0];
      const last = p.samples[p.samples.length - 1];
      const dt = Math.max(0.016, (last.t - first.t) / 1000);
      p.vx = Math.max(-1800, Math.min(1800, (last.x - first.x) / dt));
      p.vy = Math.max(-1800, Math.min(1800, (last.y - first.y) / dt));
    }

    p.isDragging = false;
    setIsDragging(false);
  };

  return (
    <section className="idpass-section" id="identity-pass">
      <div className="idpass-grain" aria-hidden="true"></div>

      <div className="idpass-container">
        {/* Left Column: Statement + Typewriter Word + CTAs */}
        <div className="idpass-left" data-section-reveal>
          <h2 className="idpass-heading">
            I turn complex
            <br />
            ML research
            <br />
            into systems
            <br />
            people{' '}
            <span className="idpass-accent-word-wrap">
              <span>{typedWord}</span>
              <span className="idpass-typing-cursor" aria-hidden="true"></span>
            </span>
          </h2>

          <p className="idpass-subtitle">
            {aboutData?.headline ||
              'Engineering low-latency RAG pipelines, LLM evaluation suites, and production MLOps infrastructure built for real scale.'}
          </p>

          <div className="idpass-actions">
            <button
              type="button"
              className="idpass-btn-primary"
              onClick={() => scrollToSection('capabilities')}
            >
              View Work
            </button>
            <button
              type="button"
              className="idpass-btn-secondary"
              onClick={() => scrollToSection('experience')}
            >
              About Me
            </button>
          </div>

          <div className="idpass-hint-row">
            <span className="idpass-hint-item">
              <Move size={13} />
              <span>Drag the pass</span>
            </span>
            <span className="idpass-hint-item">
              <RotateCw size={13} />
              <span>Click to flip</span>
            </span>
          </div>
        </div>

        {/* Right Column: Physics Hanging Lanyard & Two-Sided ID Card */}
        <div className="idpass-stage" ref={stageRef}>
          {/* Branded Woven Strap + Brushed Metal Clasp */}
          <div className="idpass-strap-assembly" ref={strapRef} aria-hidden="true">
            <div className="idpass-strap-ribbon"></div>
            <div className="idpass-clasp">
              <div className="idpass-clasp-collar"></div>
              <div className="idpass-clasp-ring"></div>
              <div className="idpass-clasp-jaw">
                <span className="idpass-clasp-rivet"></span>
              </div>
            </div>
          </div>

          {/* 3D Flipping ID Card Carrier */}
          <div
            ref={cardAnchorRef}
            className={`idpass-card-anchor ${isDragging ? 'is-dragging' : ''}`}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            role="button"
            tabIndex={0}
            aria-label="Interactive Pranav Jadhav ID pass. Drag to swing or click to flip."
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                setIsFlipped((prev) => !prev);
              }
            }}
          >
            <div className={`idpass-card-flipper ${isFlipped ? 'is-flipped' : ''}`}>
              {/* FRONT FACE: Pranav's HD Portrait ID Card */}
              <div className="idpass-card-face idpass-card-front">
                <div className="idpass-slot-punch" aria-hidden="true"></div>

                <div className="idpass-front-name">Pranav Jadhav</div>

                <div className="idpass-front-photo-frame">
                  <img
                    src="/images/pranav_hero.png"
                    alt="Pranav Jadhav - Machine Learning & LLMOps Engineer"
                    className="idpass-front-photo-img"
                    draggable={false}
                  />
                </div>

                <div className="idpass-front-role-wrap">
                  <div className="idpass-front-role">
                    ML &amp; LLMOps Engineer
                  </div>
                  <div className="idpass-front-loc">
                    {heroData?.roleBadge ? 'Production AI · India' : 'Pune · Remote'}
                  </div>
                </div>
              </div>

              {/* BACK FACE: Halftone Neural Matrix & Specialties */}
              <div className="idpass-card-face idpass-card-back">
                <div className="idpass-slot-punch" aria-hidden="true"></div>

                <div className="idpass-back-top-row">
                  <span>PRANAV JADHAV</span>
                  <span>ID · ML-01</span>
                </div>

                <div className="idpass-back-halftone">
                  <span className="idpass-back-badge-chip">LLMOps · MLOps</span>
                </div>

                <div className="idpass-back-statement">
                  RAG, LLMOps &amp;
                  <br />
                  Production ML
                  <br />
                  Systems
                </div>

                <div className="idpass-back-footer">
                  <span>&lt;50ms Inference</span>
                  <span>1M+ Vectors</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

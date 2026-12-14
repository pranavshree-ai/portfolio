import React, { useEffect, useRef, useState } from 'react';
import './HeroMascot.css';

export default function HeroMascot({ isReady = true }) {
  const stageRef = useRef(null);
  const videoRef = useRef(null);
  const [useStaticFallback, setUseStaticFallback] = useState(false);

  const [prefersReducedMotion] = useState(() =>
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );

  // Trigger clean walk-in -> pointing playback as soon as Hero reveal completes
  useEffect(() => {
    const video = videoRef.current;
    if (!video || prefersReducedMotion || useStaticFallback) return;

    if (isReady) {
      try {
        video.currentTime = 0;
        const p = video.play();
        if (p && typeof p.catch === 'function') {
          p.catch(() => {});
        }
      } catch {
        // Ignore autoplay restrictions cleanly
      }
    }
  }, [isReady, prefersReducedMotion, useStaticFallback]);

  const handleReplay = () => {
    const video = videoRef.current;
    if (!video || prefersReducedMotion || useStaticFallback) return;
    try {
      video.currentTime = 0;
      const p = video.play();
      if (p && typeof p.catch === 'function') {
        p.catch(() => {});
      }
    } catch {
      // Ignore playback error
    }
  };

  const handleEnded = () => {
    const video = videoRef.current;
    if (!video) return;
    try {
      video.pause();
    } catch {
      // Hold final pointing frame cleanly
    }
  };

  return (
    <div
      ref={stageRef}
      className="hero-mascot-stage"
      onClick={handleReplay}
      role="img"
      aria-label="Animated studio character walking in and pointing at the hero headline"
      title="Click to replay walk & point"
    >
      {prefersReducedMotion || useStaticFallback ? (
        <img
          src="/images/hero-mascot-still.png"
          alt=""
          className="hero-mascot-media"
          draggable={false}
        />
      ) : (
        <video
          ref={videoRef}
          className="hero-mascot-media"
          src="/videos/hero-mascot.webm"
          poster="/images/hero-mascot-still.png"
          muted
          playsInline
          autoPlay
          preload="auto"
          onEnded={handleEnded}
          onError={() => setUseStaticFallback(true)}
        />
      )}
    </div>
  );
}

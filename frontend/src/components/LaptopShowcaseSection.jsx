import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useTransform
} from 'framer-motion';
import { ArrowDown, ArrowUp, ArrowUpRight, Box, Database, Code2, Rocket } from 'lucide-react';
import OrganicColorTransition from './OrganicColorTransition';
import './LaptopShowcaseSection.css';

const DOMAIN_ITEMS = [
  { label: 'AI / ML', icon: Box },
  { label: 'Data Science', icon: Database },
  { label: 'Full-Stack Python', icon: Code2 },
  { label: 'Product Development', icon: Rocket }
];

const PROJECT_DEFAULT_LOGOS = [
  '/images/tools/qdrant.svg?v=2',
  '/images/tools/claude.svg?v=2',
  '/images/tools/huggingface.svg?v=2',
  '/images/tools/langchain.svg?v=2',
  '/images/tools/openai.svg?v=2',
  '/images/tools/pytorch.svg?v=2'
];

function getContinuousIndex(p, total) {
  if (total <= 1) return 0;
  const clamped = Math.min(1, Math.max(0, p));
  const scaled = clamped * total;
  const k = Math.min(total - 1, Math.floor(scaled));
  if (k >= total - 1) return total - 1;
  const local = scaled - k;
  const holdEnd = 0.46;
  if (local <= holdEnd) return k;
  const t = (local - holdEnd) / (1 - holdEnd);
  return k + t * t * (3 - 2 * t);
}

function FullScreenProjectBackground({ item, index, total, progress }) {
  const [videoFailed, setVideoFailed] = useState(false);

  const bgOpacity = useTransform(progress, (p) => {
    if (total <= 1) return 1;
    const delta = index - getContinuousIndex(p, total);
    if (delta <= -1 || delta >= 1) return 0;
    return 1 - Math.abs(delta);
  });

  const hasVideo = Boolean(item.video && item.video.trim()) && !videoFailed;

  return (
    <motion.div
      className="lps-fs-bg-item"
      style={{
        opacity: bgOpacity,
        zIndex: total - index
      }}
      aria-hidden="true"
    >
      {hasVideo ? (
        <video
          className="lps-fs-bg-video"
          src={item.video}
          poster={item.image || undefined}
          autoPlay
          muted
          loop
          playsInline
          preload="metadata"
          onError={() => setVideoFailed(true)}
        />
      ) : (
        <img
          className="lps-fs-bg-image"
          src={item.image}
          alt=""
        />
      )}
    </motion.div>
  );
}

function NotificationDeckCard({
  item,
  index,
  total,
  progress,
  reduceMotion,
  isExpanded,
  isActive,
  onSelect
}) {
  const logoSrc = item.logo || PROJECT_DEFAULT_LOGOS[index % PROJECT_DEFAULT_LOGOS.length];
  const repoHref = item.link || item.links?.github || item.links?.live || 'https://github.com/shreecloudai';
  const numStr = item.number || String(index + 1).padStart(2, '0');
  const eyebrowText = (item.eyebrow || item.category || 'Production AI').toUpperCase();

  const tabY = useTransform(progress, (p) => {
    if (isExpanded) return '0px';
    const delta = index - getContinuousIndex(p, total);
    if (delta <= 0) {
      return reduceMotion ? '0px' : `${(Math.max(delta, -1) * 56).toFixed(2)}px`;
    }
    return `${(Math.min(delta, 3.6) * 11).toFixed(2)}px`;
  });

  const tabScale = useTransform(progress, (p) => {
    if (isExpanded) return 1;
    const delta = index - getContinuousIndex(p, total);
    if (delta <= 0) return Math.max(0.92, 1 + delta * 0.05);
    return Math.max(0.82, 1 - Math.min(delta, 4) * 0.045);
  });

  const tabOpacity = useTransform(progress, (p) => {
    if (isExpanded) return 1;
    const delta = index - getContinuousIndex(p, total);
    if (delta <= -0.82) return 0;
    if (delta < 0) return Math.max(0, 1 + delta * 1.25);
    if (delta <= 2.1) return 1 - delta * 0.1;
    if (delta <= 3.6) return Math.max(0, ((3.6 - delta) / 1.5) * 0.72);
    return 0;
  });

  const depthShade = useTransform(progress, (p) => {
    if (isExpanded) return 1;
    const delta = index - getContinuousIndex(p, total);
    if (delta <= 0.15) return 1;
    return Math.max(0.55, 1 - Math.min(delta, 3) * 0.14);
  });

  const tabPointerEvents = useTransform(progress, (p) => {
    if (isExpanded) return 'auto';
    const delta = Math.abs(index - getContinuousIndex(p, total));
    return delta < 0.42 ? 'auto' : 'none';
  });

  const cardInner = (
    <div className="lps-notif-inner">
      <div className="lps-notif-thumb">
        <img src={logoSrc} alt="" loading="lazy" />
      </div>

      <div className="lps-notif-body">
        <div className="lps-notif-top">
          <span className="lps-notif-eyebrow">{eyebrowText}</span>
          <span className="lps-notif-time">PROJECT {numStr}</span>
        </div>

        <h3 className="lps-notif-title">{item.title}</h3>
        <p className="lps-notif-desc">{item.description}</p>
      </div>

      <a
        href={repoHref}
        target="_blank"
        rel="noopener noreferrer"
        className="lps-notif-ext"
        aria-label={`Open ${item.title}`}
        onClick={(e) => e.stopPropagation()}
      >
        <ArrowUpRight size={15} strokeWidth={2} />
      </a>
    </div>
  );

  if (isExpanded) {
    return (
      <button
        type="button"
        onClick={() => onSelect(index)}
        className={`lps-notif-card is-expanded ${isActive ? 'is-active' : ''}`}
      >
        {cardInner}
      </button>
    );
  }

  return (
    <motion.article
      className="lps-notif-card is-stacked"
      style={{
        y: tabY,
        scale: tabScale,
        opacity: tabOpacity,
        pointerEvents: tabPointerEvents,
        zIndex: total - index,
        willChange: 'transform, opacity'
      }}
      onClick={() => onSelect(index)}
    >
      <motion.div
        className="lps-notif-shade"
        style={{ opacity: depthShade }}
      >
        {cardInner}
      </motion.div>
    </motion.article>
  );
}

export default function LaptopShowcaseSection({
  projects = [],
  heading = 'Work that Measurable.'
}) {
  const trackRef = useRef(null);
  const stickyRef = useRef(null);
  const laptopRef = useRef(null);
  const screenRef = useRef(null);

  const reduceMotion = useReducedMotion() ?? false;
  const safeItems = projects && projects.length > 0 ? projects : [];
  const primaryProject = safeItems[0] || {
    number: '01',
    eyebrow: 'Production RAG · Qdrant',
    title: 'GRGPT: 1M+ Vector Tender & Gov Resolution RAG',
    description:
      'Domain-restricted RAG assistant indexing 100K+ PDFs in Qdrant with Sentence-BERT embeddings, delivering 2-3s query latency across 1,037,086 indexed vector chunks with zero hallucination.',
    image: '/images/project_grgpt.png',
    imageAlt: 'GRGPT architecture and vector search query dashboard',
    background:
      'linear-gradient(135deg, rgba(185, 75, 10, 0.45) 0%, rgba(28, 15, 10, 0.88) 55%, rgba(10, 8, 6, 0.96) 100%)',
    accentColor: '#f97316'
  };
  const [primaryVideoFailed, setPrimaryVideoFailed] = useState(false);
  const primaryHasVideo = Boolean(primaryProject.video && primaryProject.video.trim()) && !primaryVideoFailed;
  const previewItems = (safeItems.length > 0 ? safeItems : [primaryProject]).slice(0, 4);

  const [activeIndex, setActiveIndex] = useState(0);
  const [isStackExpanded, setIsStackExpanded] = useState(false);

  const [isMobileView, setIsMobileView] = useState(false);
  const [transformOriginStr, setTransformOriginStr] = useState('50% 48%');

  const geomRef = useRef({
    fullScale: 2.35,
    deltaX: 0,
    deltaY: -60,
    screenW: 560,
    screenH: 350,
    stageW: 1280,
    stageH: 720,
    restW: 1120,
    restH: 700,
    isMobile: false
  });
  const geomTick = useMotionValue(0);

  // Measure laptop & screen geometry so zoom centers & fills 100% of any viewport cleanly
  useLayoutEffect(() => {
    const measure = () => {
      const stickyEl = stickyRef.current;
      const laptopEl = laptopRef.current;
      const screenEl = screenRef.current;
      if (!stickyEl || !laptopEl || !screenEl) return;

      const isMobile = window.innerWidth < 640;

      // Temporarily read unscaled resting boxes for exact origin & zoom target
      const prevTransform = laptopEl.style.transform;
      laptopEl.style.transform = 'none';

      const stickyRect = stickyEl.getBoundingClientRect();
      const laptopRect = laptopEl.getBoundingClientRect();
      const screenRect = screenEl.getBoundingClientRect();

      laptopEl.style.transform = prevTransform;

      const screenW = Math.max(1, screenRect.width);
      const screenH = Math.max(1, screenRect.height);
      const stageW = Math.max(1, stickyRect.width);
      const stageH = Math.max(1, stickyRect.height);

      const oX = screenRect.left + screenW / 2 - laptopRect.left;
      const oY = screenRect.top + screenH / 2 - laptopRect.top;

      const dX = stickyRect.left + stageW / 2 - (screenRect.left + screenW / 2);
      const dY = stickyRect.top + stageH / 2 - (screenRect.top + screenH / 2);

      // Scale just enough to push the MacBook bezel (10px) and top notch (12px) outside the viewport
      const sX = stageW / Math.max(100, screenW - 24);
      const sY = stageH / Math.max(100, screenH - 32);
      const fullScale = Math.max(1.5, sX, sY);

      const restW = isMobile ? 800 : 1120;
      const restH = restW * (screenH / screenW);

      const nextOrigin = `${oX.toFixed(1)}px ${oY.toFixed(1)}px`;

      geomRef.current = {
        fullScale,
        deltaX: dX,
        deltaY: dY,
        screenW,
        screenH,
        stageW,
        stageH,
        restW,
        restH,
        isMobile
      };

      setTransformOriginStr((prev) => (prev === nextOrigin ? prev : nextOrigin));
      setIsMobileView((prev) => (prev === isMobile ? prev : isMobile));
      geomTick.set(geomTick.get() + 1);
    };

    measure();
    let ro;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(measure);
      if (stickyRef.current) ro.observe(stickyRef.current);
      if (screenRef.current) ro.observe(screenRef.current);
    }
    window.addEventListener('resize', measure);
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(measure).catch(() => {});
    }
    return () => {
      window.removeEventListener('resize', measure);
      if (ro) ro.disconnect();
    };
  }, [geomTick]);

  // Unified sticky scroll tracker spanning both Laptop Zoom -> Interactive Flip Cards
  const { scrollYProgress } = useScroll({
    target: trackRef,
    offset: ['start start', 'end end']
  });

  // Entrance reveal: 0% opacity entering bottom -> 100% visible at viewport middle
  const { scrollYProgress: entryScrollProgress } = useScroll({
    target: trackRef,
    offset: ['start end', 'start 0.5']
  });
  const entryOpacity = useTransform(entryScrollProgress, [0.08, 1], [0, 1], { clamp: true });
  const entryY = useTransform(entryScrollProgress, [0.08, 1], [34, 0], { clamp: true });

  // 1. Laptop Showcase Departure + Zoom Completely to Full Screen (0.02 -> 0.16)
  const headerOpacity = useTransform(scrollYProgress, [0.02, 0.10], [1, 0], { clamp: true });
  const headerY = useTransform(scrollYProgress, [0.02, 0.10], [0, -48], { clamp: true });

  const calloutOpacity = useTransform(scrollYProgress, [0.02, 0.09], [1, 0], { clamp: true });
  const calloutX = useTransform(scrollYProgress, [0.02, 0.09], [0, -52], { clamp: true });

  const domainOpacity = useTransform(scrollYProgress, [0.02, 0.09], [1, 0], { clamp: true });
  const domainX = useTransform(scrollYProgress, [0.02, 0.09], [0, 52], { clamp: true });

  const pedestalOpacity = useTransform(scrollYProgress, [0.02, 0.09], [1, 0], { clamp: true });

  const glareOpacity = useTransform(scrollYProgress, [0.02, 0.14], [1, 0], { clamp: true });

  const zoomT = (p) => Math.min(1, Math.max(0, (p - 0.02) / 0.14));

  const laptopRotateY = useTransform(
    scrollYProgress,
    [0.02, 0.16],
    reduceMotion ? [0, 0] : [isMobileView ? 10 : 22, 0],
    { clamp: true }
  );
  const laptopRotateX = useTransform(
    scrollYProgress,
    [0.02, 0.16],
    reduceMotion ? [0, 0] : [isMobileView ? -10 : -16, 0],
    { clamp: true }
  );
  const laptopRotateZ = useTransform(
    scrollYProgress,
    [0.02, 0.16],
    [0, 0],
    { clamp: true }
  );
  const laptopScale = useTransform([scrollYProgress, geomTick], ([p]) => {
    const g = geomRef.current;
    return 0.96 + (g.fullScale - 0.96) * zoomT(p);
  });
  const laptopX = useTransform([scrollYProgress, geomTick], ([p]) => {
    return geomRef.current.deltaX * zoomT(p);
  });
  const laptopY = useTransform([scrollYProgress, geomTick], ([p]) => {
    return geomRef.current.deltaY * zoomT(p);
  });

  // Morph inner stage dimensions & counter-scale so it matches the visible screen box at every scroll step and lands 1:1 at handoff
  const getStageMetrics = (p) => {
    const g = geomRef.current;
    const t = zoomT(p);
    const s = Math.max(0.1, 0.96 + (g.fullScale - 0.96) * t);
    const visW = Math.min(g.screenW * s, g.stageW);
    const visH = Math.min(g.screenH * s, g.stageH);
    const s0 = Math.max(0.05, (g.screenW * 0.96) / Math.max(1, g.restW));
    const targetTotalScale = s0 + (1 - s0) * t;
    return {
      width: visW / targetTotalScale,
      height: visH / targetTotalScale,
      innerScale: targetTotalScale / s
    };
  };

  const stageWidth = useTransform([scrollYProgress, geomTick], ([p]) => getStageMetrics(p).width);
  const stageHeight = useTransform([scrollYProgress, geomTick], ([p]) => getStageMetrics(p).height);
  const innerStageScale = useTransform([scrollYProgress, geomTick], ([p]) => getStageMetrics(p).innerScale);

  // 2. Seamless Cross-Fade into Razor-Sharp Interactive FlipStack Stage AFTER zoom settles at 0.16
  const handoffOpacity = useTransform(scrollYProgress, [0.16, 0.18], [0, 1], { clamp: true });
  const laptopLayerOpacity = useTransform(scrollYProgress, [0.175, 0.195], [1, 0], { clamp: true });
  const handoffPointerEvents = useTransform(scrollYProgress, (p) =>
    p >= 0.17 ? 'auto' : 'none'
  );

  // 3. Project FlipStack Progression Inside the Same Screen (0.20 -> 1.00)
  const cardProgress = useTransform(scrollYProgress, [0.20, 1.0], [0, 1], { clamp: true });
  const firstCardSegment = 1 / Math.max(safeItems.length, 1);
  const headingFadeEnd = firstCardSegment * 0.75;

  const headingY = useTransform(
    cardProgress,
    [0, headingFadeEnd],
    reduceMotion ? [0, 0] : [0, -50],
    { clamp: true }
  );
  const headingOpacity = useTransform(cardProgress, [0, headingFadeEnd], [1, 0], { clamp: true });
  const headingPointerEvents = useTransform(cardProgress, (p) =>
    p >= headingFadeEnd ? 'none' : 'auto'
  );

  // Clicking a card/dot jumps cleanly onto that project's center hold plateau
  const handleJumpToProject = (targetIdx = 0) => {
    const track = trackRef.current;
    if (!track) return;
    const rect = track.getBoundingClientRect();
    const docTop = rect.top + (window.scrollY || window.pageYOffset || 0);
    const scrollable = Math.max(0, track.offsetHeight - window.innerHeight);
    const total = Math.max(safeItems.length, 1);
    const fracInProjects =
      total <= 1
        ? 0.2
        : targetIdx >= total - 1
          ? (total - 0.35) / total
          : (targetIdx + 0.12) / total;
    const overallProgress = 0.20 + Math.min(0.99, Math.max(0, fracInProjects)) * 0.80;
    const targetY = docTop + scrollable * overallProgress;
    setIsStackExpanded(false);
    if (window.lenis) {
      window.lenis.scrollTo(targetY, { duration: 1.0 });
    } else {
      window.scrollTo({ top: targetY, behavior: 'smooth' });
    }
  };

  useEffect(() => {
    const unsubscribe = cardProgress.on('change', (val) => {
      const total = Math.max(safeItems.length, 1);
      const nextIdx = Math.min(
        total - 1,
        Math.max(0, Math.round(getContinuousIndex(val, total)))
      );
      setActiveIndex((prev) => (prev === nextIdx ? prev : nextIdx));
    });
    return () => unsubscribe();
  }, [cardProgress, safeItems.length]);

  // Trigger ScrollTrigger measurement cleanly after sticky height mounts
  useEffect(() => {
    const t = setTimeout(() => {
      if (window.ScrollTrigger) {
        window.ScrollTrigger.sort();
        window.ScrollTrigger.refresh();
      }
    }, 150);
    return () => clearTimeout(t);
  }, [safeItems.length]);

  const totalHeightVh = Math.round(145 + Math.max(1, safeItems.length) * 84);

  return (
    <section className="lps-section">
      <div className="lps-grain" aria-hidden="true"></div>
      <OrganicColorTransition
        mode="bottom-solid"
        place="above"
        overlayColor="#efe9e1"
        edgeColor="#e6dfd5"
        seed={43.1}
      />
      <div
        className="lps-track"
        id="capabilities"
        ref={trackRef}
        style={{ height: `${totalHeightVh}vh` }}
      >
        <div className="lps-sticky" ref={stickyRef}>

          {/* ==============================================================
              PHASE 1: LAPTOP SHOWCASE (Zooms Full-Screen on Scroll)
             ============================================================== */}
          <motion.div
            className="lps-laptop-layer"
            style={{ opacity: laptopLayerOpacity }}
          >
            {/* Bold Top Statement */}
            <motion.div
              className="lps-header"
              style={{ opacity: headerOpacity, y: headerY }}
            >
              <motion.div style={{ opacity: entryOpacity, y: entryY }}>
                <h2 className="lps-title">
                  BUILD AI PRODUCTS.
                  <br />
                  SOLVE REAL PROBLEMS.
                </h2>
              </motion.div>
            </motion.div>

            {/* Center Stage Grid */}
            <div className="lps-stage-grid">
              {/* Left Handwritten Note & Curved Arrow */}
              <motion.div
                className="lps-callout-left"
                style={{ opacity: calloutOpacity, x: calloutX }}
              >
                <div className="lps-handwriting">
                  Builds AI Solutions
                  <br />
                  that create
                  <br />
                  real impact.
                </div>
                <svg
                  className="lps-hand-arrow"
                  viewBox="0 0 80 50"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M8 6 C 18 32, 44 40, 72 34" />
                  <path d="M62 27 L 74 34 L 64 43" />
                </svg>
              </motion.div>

              {/* Center 3D Laptop + Architectural Pedestal */}
              <div className="lps-laptop-column">
                <motion.div
                  className="lps-laptop-assembly"
                  ref={laptopRef}
                  style={{
                    transformOrigin: transformOriginStr,
                    rotateY: laptopRotateY,
                    rotateX: laptopRotateX,
                    rotateZ: laptopRotateZ,
                    scale: laptopScale,
                    x: laptopX,
                    y: laptopY
                  }}
                >
                  <div className="lps-lid">
                    <div className="lps-notch" aria-hidden="true">
                      <span className="lps-camera-dot"></span>
                    </div>

                    <div className="lps-screen" ref={screenRef}>
                      <motion.div
                        className="lps-screen-glare"
                        style={{ opacity: glareOpacity }}
                        aria-hidden="true"
                      />

                      {/* Exact 1:1 Mirror of Phase 2 Stage Inside Laptop Screen */}
                      <motion.div
                        className="lps-screen-stage"
                        onClick={() => handleJumpToProject(0)}
                        style={{
                          cursor: 'pointer',
                          width: stageWidth,
                          height: stageHeight,
                          scale: innerStageScale,
                          x: '-50%',
                          y: '-50%'
                        }}
                      >
                        <div className="lps-fs-bg-layer">
                          <div className="lps-fs-bg-item" style={{ opacity: 1 }}>
                            {primaryHasVideo ? (
                              <video
                                className="lps-fs-bg-video"
                                src={primaryProject.video}
                                poster={primaryProject.image || undefined}
                                autoPlay
                                muted
                                loop
                                playsInline
                                onError={() => setPrimaryVideoFailed(true)}
                              />
                            ) : (
                              <img
                                className="lps-fs-bg-image"
                                src={primaryProject.image}
                                alt={primaryProject.imageAlt || primaryProject.title}
                              />
                            )}
                          </div>
                          <div className="lps-fs-scrim" />
                          <div className="lps-fs-grid" aria-hidden="true" />
                        </div>

                        <div className="lps-fs-topbar" aria-hidden="true">
                          {heading && (
                            <div className="lps-fs-heading-wrap">
                              <div className="lps-fs-heading">{heading}</div>
                            </div>
                          )}

                          {safeItems.length > 1 && (
                            <div className="lps-fs-nav">
                              <span className="lps-fs-counter">
                                01 / {String(safeItems.length).padStart(2, '0')}
                              </span>
                              <div className="lps-fs-dots">
                                {safeItems.map((item, idx) => (
                                  <span
                                    key={item.title || idx}
                                    className={`lps-fs-dot ${idx === 0 ? 'is-active' : ''}`}
                                  />
                                ))}
                              </div>
                            </div>
                          )}
                        </div>

                        <div className="lps-stack-shell" aria-hidden="true">
                          <div className="lps-stack-cards is-stacked">
                            {previewItems.map((item, idx) => {
                              const logoSrc =
                                item.logo ||
                                PROJECT_DEFAULT_LOGOS[idx % PROJECT_DEFAULT_LOGOS.length];
                              const numStr = item.number || String(idx + 1).padStart(2, '0');
                              const eyebrowText = (
                                item.eyebrow ||
                                item.category ||
                                'Production AI'
                              ).toUpperCase();
                              const tabY =
                                idx === 0
                                  ? '0px'
                                  : `${(Math.min(idx, 3.6) * 11).toFixed(2)}px`;
                              const tabScale =
                                idx === 0
                                  ? 1
                                  : Math.max(0.82, 1 - Math.min(idx, 4) * 0.045);
                              const tabOpacity =
                                idx === 0
                                  ? 1
                                  : idx <= 2.1
                                    ? 1 - idx * 0.1
                                    : Math.max(0, ((3.6 - idx) / 1.5) * 0.72);
                              const shade =
                                idx === 0
                                  ? 1
                                  : Math.max(0.55, 1 - Math.min(idx, 3) * 0.14);

                              return (
                                <div
                                  key={`${item.title || 'preview'}-${idx}`}
                                  className="lps-notif-card is-stacked"
                                  style={{
                                    transform: `translateY(${tabY}) scale(${tabScale})`,
                                    opacity: tabOpacity,
                                    zIndex: Math.max(safeItems.length, 1) - idx
                                  }}
                                >
                                  <div className="lps-notif-shade" style={{ opacity: shade }}>
                                    <div className="lps-notif-inner">
                                      <div className="lps-notif-thumb">
                                        <img src={logoSrc} alt="" />
                                      </div>
                                      <div className="lps-notif-body">
                                        <div className="lps-notif-top">
                                          <span className="lps-notif-eyebrow">{eyebrowText}</span>
                                          <span className="lps-notif-time">PROJECT {numStr}</span>
                                        </div>
                                        <div className="lps-notif-title">{item.title}</div>
                                        <p className="lps-notif-desc">{item.description}</p>
                                      </div>
                                      <span className="lps-notif-ext">
                                        <ArrowUpRight size={15} strokeWidth={2} />
                                      </span>
                                    </div>
                                  </div>
                                </div>
                              );
                            })}
                          </div>

                          {safeItems.length > 1 && (
                            <div className="lps-stack-toggle">
                              <ArrowDown size={15} strokeWidth={2} />
                            </div>
                          )}
                        </div>
                      </motion.div>
                    </div>
                  </div>

                  {/* Full 3D Space-Gray MacBook Pro Keyboard Deck, Side Ports & Trackpad */}
                  <motion.div
                    className="lps-deck"
                    style={{ opacity: pedestalOpacity }}
                    aria-hidden="true"
                  >
                    <div className="lps-studio-shadow" />
                    <div className="lps-deck-hinge" />
                    <div className="lps-deck-surface">
                      <div className="lps-deck-speaker lps-deck-speaker--left" />
                      <div className="lps-deck-kb-well">
                        <div className="lps-kb-row lps-kb-fn">
                          {Array.from({ length: 14 }).map((_, k) => (
                            <span key={k} className="lps-key" />
                          ))}
                        </div>
                        <div className="lps-kb-row lps-kb-num">
                          {Array.from({ length: 14 }).map((_, k) => (
                            <span key={k} className={`lps-key ${k === 13 ? 'is-wide' : ''}`} />
                          ))}
                        </div>
                        <div className="lps-kb-row lps-kb-qwerty">
                          {Array.from({ length: 14 }).map((_, k) => (
                            <span key={k} className={`lps-key ${k === 0 ? 'is-med' : ''}`} />
                          ))}
                        </div>
                        <div className="lps-kb-row lps-kb-asdf">
                          {Array.from({ length: 13 }).map((_, k) => (
                            <span key={k} className={`lps-key ${k === 0 || k === 12 ? 'is-wide' : ''}`} />
                          ))}
                        </div>
                        <div className="lps-kb-row lps-kb-zxcv">
                          {Array.from({ length: 12 }).map((_, k) => (
                            <span key={k} className={`lps-key ${k === 0 || k === 11 ? 'is-xwide' : ''}`} />
                          ))}
                        </div>
                        <div className="lps-kb-row lps-kb-bottom">
                          <span className="lps-key" />
                          <span className="lps-key" />
                          <span className="lps-key" />
                          <span className="lps-key is-med" />
                          <span className="lps-key is-space" />
                          <span className="lps-key is-med" />
                          <span className="lps-key" />
                          <span className="lps-key" />
                          <span className="lps-key" />
                          <span className="lps-key" />
                        </div>
                      </div>
                      <div className="lps-deck-speaker lps-deck-speaker--right" />
                      <div className="lps-deck-trackpad" />
                    </div>
                    <div className="lps-deck-front-edge">
                      <div className="lps-deck-thumb-notch" />
                    </div>
                    <div className="lps-deck-side-left">
                      <span className="lps-port-magsafe" />
                      <span className="lps-port-usbc" />
                      <span className="lps-port-usbc" />
                      <span className="lps-port-jack" />
                    </div>
                  </motion.div>
                </motion.div>
              </div>

              {/* Right Floating Capabilities Card */}
              <motion.div
                className="lps-domain-card"
                style={{ opacity: domainOpacity, x: domainX }}
              >
                {DOMAIN_ITEMS.map((item) => {
                  const Icon = item.icon;
                  return (
                    <div key={item.label} className="lps-domain-item">
                      <span className="lps-domain-icon">
                        <Icon size={17} strokeWidth={1.7} />
                      </span>
                      <span>{item.label}</span>
                    </div>
                  );
                })}
              </motion.div>
            </div>
          </motion.div>

          {/* ==============================================================
              PHASE 2: FULL-SCREEN PROJECT BACKDROP + MONOCHROME STACKED CARDS
              Active notification card slides left on scroll as stacked cards advance
             ============================================================== */}
          <motion.div
            className="lps-fullscreen-handoff"
            style={{
              opacity: handoffOpacity,
              pointerEvents: handoffPointerEvents
            }}
          >
            {/* Full-Screen Layered Project Video / Motion Backdrop */}
            <div className="lps-fs-bg-layer">
              {safeItems.map((item, index) => (
                <FullScreenProjectBackground
                  key={`${item.title || 'project'}-bg-${index}`}
                  item={item}
                  index={index}
                  total={safeItems.length}
                  progress={cardProgress}
                />
              ))}
              <div className="lps-fs-scrim" />
              <div className="lps-fs-grid" aria-hidden="true" />
            </div>

            {/* Minimal Top Bar & Monochrome Stone Progress Indicator */}
            <div className="lps-fs-topbar">
              {heading && (
                <motion.div
                  className="lps-fs-heading-wrap"
                  style={{
                    y: headingY,
                    opacity: headingOpacity,
                    pointerEvents: headingPointerEvents,
                    willChange: 'transform, opacity'
                  }}
                >
                  <h2 className="lps-fs-heading">{heading}</h2>
                </motion.div>
              )}

              {safeItems.length > 1 && (
                <div className="lps-fs-nav" aria-label="Project slide progress">
                  <span className="lps-fs-counter">
                    {String(activeIndex + 1).padStart(2, '0')} /{' '}
                    {String(safeItems.length).padStart(2, '0')}
                  </span>
                  <div className="lps-fs-dots">
                    {safeItems.map((item, idx) => (
                      <button
                        key={item.title || idx}
                        type="button"
                        onClick={() => handleJumpToProject(idx)}
                        className={`lps-fs-dot ${idx === activeIndex ? 'is-active' : ''}`}
                        aria-label={`Jump to project ${idx + 1}: ${item.title || ''}`}
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Lower-Middle Charcoal Glass Notification Deck (Stacked / Expanded) */}
            <div className={`lps-stack-shell ${isStackExpanded ? 'is-expanded' : ''}`}>
              <div className={`lps-stack-cards ${isStackExpanded ? 'is-expanded' : 'is-stacked'}`}>
                {safeItems.map((item, index) => (
                  <NotificationDeckCard
                    key={`${item.title || 'project'}-card-${index}`}
                    item={item}
                    index={index}
                    total={safeItems.length}
                    progress={cardProgress}
                    reduceMotion={reduceMotion}
                    isExpanded={isStackExpanded}
                    isActive={index === activeIndex}
                    onSelect={handleJumpToProject}
                  />
                ))}
              </div>

              {safeItems.length > 1 && (
                <button
                  type="button"
                  className="lps-stack-toggle"
                  onClick={() => setIsStackExpanded((prev) => !prev)}
                  aria-label={isStackExpanded ? 'Collapse project stack' : 'Expand all projects'}
                  title={isStackExpanded ? 'Stack view' : 'View all projects'}
                >
                  {isStackExpanded ? (
                    <ArrowUp size={15} strokeWidth={2} />
                  ) : (
                    <ArrowDown size={15} strokeWidth={2} />
                  )}
                </button>
              )}
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}

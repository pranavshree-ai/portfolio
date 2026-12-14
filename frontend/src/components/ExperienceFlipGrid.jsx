import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import './ExperienceFlipGrid.css';

export default function ExperienceFlipGrid({
  experience = {},
  education = [],
  general = {},
  onNavigate
}) {
  const [activeCardId, setActiveCardId] = useState(null);
  const [hoveredCardId, setHoveredCardId] = useState(null);
  const [cursorPos, setCursorPos] = useState({ x: 0, y: 0 });
  const [backdropCursor, setBackdropCursor] = useState({ visible: false, x: 0, y: 0 });
  const lastTriggerRef = useRef(null);
  const closeBtnRef = useRef(null);
  const shouldReduceMotion = useReducedMotion();

  const cards = useMemo(() => {
    const mail = general.email || 'pranav.shree96@gmail.com';
    const github = general.githubUrl || 'https://github.com/shreecloudai';
    const expLocation = experience.location || 'Pune';
    const expPeriod = experience.period || 'Jul 2026 – Present';
    const edu0Period = education[0]?.period || 'Jun 2025 – Mar 2027';
    const edu1Period = education[1]?.period || 'May 2023 – May 2025';

    return [
      {
        id: 'fourise',
        span: 'wide',
        initials: 'FS',
        name: experience.company || 'Fourise Software Solutions',
        shortName: 'Fourise Software',
        subtitle: `${expLocation} · ${expPeriod}`,
        role: experience.role || 'Data Analytics Intern · AI/ML',
        period: `${expPeriod} · ${expLocation}`,
        project: 'GRGPT · 1M+ Gov RAG',
        image: '/images/experience/cover_fourise.jpg',
        bio:
          experience.leadSummary ||
          'Led GRGPT engineering: a domain-restricted RAG assistant over 100K+ Maharashtra Gov PDFs in Qdrant with bilingual retrieval.',
        highlights: Array.isArray(experience.bullets) ? experience.bullets.slice(0, 3) : [],
        stats: [
          ['1.03M', 'vectors'],
          ['2–3s', 'recall']
        ],
        primaryLabel: 'Contact Pranav',
        primaryHref: `mailto:${mail}`,
        secondaryLabel: 'Projects →',
        secondarySection: 'capabilities'
      },
      {
        id: 'dypatil',
        span: 'narrow',
        initials: 'DP',
        name: education[0]?.institution || 'DY Patil Technical Campus',
        shortName: 'DY Patil Campus',
        subtitle: `MCA · ${edu0Period.replace(' (Expected)', '')}`,
        role: education[0]?.degreeType || 'Postgraduate Degree',
        period: edu0Period,
        project: 'MCA · Computer & IT',
        image: '/images/experience/cover_dypatil.jpg',
        bio:
          'Postgraduate specialization in deep learning, transformer attention, INT8/FP16 GPU quantization, and containerized production MLOps.',
        highlights: [],
        stats: [
          ['MCA', '2025–2027'],
          ['42ms', 'p50 ONNX']
        ],
        primaryLabel: 'View Stack',
        primarySection: 'skills',
        secondaryLabel: 'Impact →',
        secondarySection: 'impact'
      },
      {
        id: 'shivaji',
        span: 'narrow',
        initials: 'SU',
        name: education[1]?.institution || 'Shivaji University',
        shortName: 'Shivaji University',
        subtitle: `BCA · ${edu1Period}`,
        role: education[1]?.degreeType || 'Undergraduate Degree',
        period: edu1Period,
        project: 'BCA · Computer Science',
        image: '/images/experience/cover_shivaji.jpg',
        bio:
          'Core CS foundations in data structures, algorithms, relational & vector databases, software engineering, and statistical ML modeling.',
        highlights: [],
        stats: [
          ['BCA', 'graduated'],
          ['2025', 'CS & IT']
        ],
        primaryLabel: 'About Pranav',
        primarySection: 'about-narrative-box',
        secondaryLabel: 'GitHub →',
        secondaryHref: github
      },
      {
        id: 'autonomous',
        span: 'wide',
        initials: 'AS',
        name: 'Autonomous Systems',
        shortName: 'Autonomous Systems',
        subtitle: 'Open Source · 2024 – Present',
        role: 'Open Source · Architectures',
        period: '2024 – Present · Public Repos',
        project: 'Agent-525 · Asteri · PetrolSeq',
        image: '/images/experience/cover_autonomous.jpg',
        bio:
          'Planner-Writer-Critic multi-agent workflows, dual-AI LLM evaluation pipelines with Pydantic, and reproducible Docker CI/CD stacks.',
        highlights: [],
        stats: [
          ['94%', 'judge match'],
          ['8 Repos', 'OSS tools']
        ],
        primaryLabel: 'Explore Repos',
        primaryHref: github,
        secondaryLabel: 'Automation →',
        secondarySection: 'automation'
      }
    ];
  }, [experience, education, general]);

  const activeCard = useMemo(
    () => cards.find((c) => c.id === activeCardId) || null,
    [cards, activeCardId]
  );

  const openCard = useCallback((id, targetEl) => {
    lastTriggerRef.current = targetEl || null;
    setHoveredCardId(null);
    setBackdropCursor({ visible: false, x: 0, y: 0 });
    setActiveCardId(id);
  }, []);

  const closeModal = useCallback(() => {
    setActiveCardId(null);
    setBackdropCursor({ visible: false, x: 0, y: 0 });
    requestAnimationFrame(() => {
      lastTriggerRef.current?.focus({ preventScroll: true });
    });
  }, []);

  const handleNavigate = useCallback(
    (sectionId) => {
      setActiveCardId(null);
      setBackdropCursor({ visible: false, x: 0, y: 0 });
      document.body.style.overflow = '';
      window.lenis?.start();
      if (sectionId) {
        requestAnimationFrame(() => {
          onNavigate?.(sectionId);
        });
      }
    },
    [onNavigate]
  );

  useEffect(() => {
    if (!activeCard) return undefined;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.lenis?.stop();

    const focusTimer = requestAnimationFrame(() => {
      closeBtnRef.current?.focus({ preventScroll: true });
    });

    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeModal();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      cancelAnimationFrame(focusTimer);
      window.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = prevOverflow;
      window.lenis?.start();
    };
  }, [activeCard, closeModal]);

  const handleCardPointerMove = (e) => {
    if (e.pointerType !== 'mouse') return;
    const rect = e.currentTarget.getBoundingClientRect();
    setCursorPos({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top
    });
  };

  return (
    <div className="expflip-section-wrap">
      <header className="expflip-header" data-section-reveal>
        <div>
          <p className="expflip-eyebrow">
            {experience.sectionTag || 'Experience'} · Credentials
          </p>
          <h2 className="expflip-title">
            {experience.heading || 'Experience'}
          </h2>
          <p className="expflip-subtitle">
            Roles shipped in production, formal computer science degrees, and open-source AI architectures. Select any card to explore details.
          </p>
        </div>
      </header>

      <div className="expbento-grid" data-section-reveal>
        {cards.map((card) => {
          const isHovered = hoveredCardId === card.id;
          return (
            <button
              key={card.id}
              type="button"
              className={`expbento-card expbento-card--${card.span}`}
              aria-label={`${card.shortName} — ${card.subtitle}. Open details`}
              onClick={(e) => openCard(card.id, e.currentTarget)}
              onPointerEnter={(e) => {
                if (e.pointerType === 'mouse') {
                  const rect = e.currentTarget.getBoundingClientRect();
                  setCursorPos({ x: e.clientX - rect.left, y: e.clientY - rect.top });
                  setHoveredCardId(card.id);
                }
              }}
              onPointerMove={handleCardPointerMove}
              onPointerLeave={() => {
                setHoveredCardId((prev) => (prev === card.id ? null : prev));
              }}
            >
              <img
                src={card.image}
                alt={card.shortName}
                className="expbento-img"
                loading="eager"
                decoding="sync"
              />
              <div className="expbento-scrim" aria-hidden="true" />

              <div className="expbento-meta">
                <h3 className="expbento-title">{card.shortName}</h3>
                <p className="expbento-subtitle">{card.subtitle}</p>
              </div>

              {isHovered && (
                <span
                  className="expbento-cursor-pill"
                  aria-hidden="true"
                  style={{
                    transform: `translate3d(${cursorPos.x}px, ${cursorPos.y}px, 0) translate(-50%, -125%)`
                  }}
                >
                  Open
                </span>
              )}
            </button>
          );
        })}
      </div>

      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {activeCard && (
              <motion.div
                className="expbento-modal-backdrop"
                role="dialog"
                aria-modal="true"
                aria-labelledby="expbento-modal-title"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: shouldReduceMotion ? 0.12 : 0.22 }}
                onClick={closeModal}
                onPointerMove={(e) => {
                  if (e.pointerType !== 'mouse') return;
                  const isOverBackdrop = e.target === e.currentTarget;
                  setBackdropCursor({
                    visible: isOverBackdrop,
                    x: e.clientX,
                    y: e.clientY
                  });
                }}
                onPointerLeave={() =>
                  setBackdropCursor((prev) => ({ ...prev, visible: false }))
                }
              >
                {backdropCursor.visible && (
                  <span
                    className="expbento-cursor-pill expbento-cursor-pill--fixed"
                    aria-hidden="true"
                    style={{
                      transform: `translate3d(${backdropCursor.x}px, ${backdropCursor.y}px, 0) translate(-50%, -125%)`
                    }}
                  >
                    Close
                  </span>
                )}

                <motion.div
                  className="expbento-modal"
                  initial={
                    shouldReduceMotion
                      ? { opacity: 0 }
                      : { opacity: 0, scale: 0.96, y: 14 }
                  }
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={
                    shouldReduceMotion
                      ? { opacity: 0 }
                      : { opacity: 0, scale: 0.97, y: 10 }
                  }
                  transition={{
                    duration: shouldReduceMotion ? 0.12 : 0.28,
                    ease: [0.22, 1, 0.36, 1]
                  }}
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="expbento-modal-media">
                    <img
                      src={activeCard.image}
                      alt={activeCard.name}
                      className="expbento-modal-img"
                    />
                    <div className="expbento-modal-media-scrim" aria-hidden="true" />
                    <button
                      ref={closeBtnRef}
                      type="button"
                      className="expbento-modal-close"
                      onClick={closeModal}
                      aria-label="Close details"
                    >
                      Close
                    </button>
                    <div className="expbento-modal-media-caption">
                      <span className="expbento-modal-role-tag">{activeCard.role}</span>
                      <p className="expbento-modal-project-tag">{activeCard.project}</p>
                    </div>
                  </div>

                  <div className="expbento-modal-body">
                    <div className="expbento-modal-head">
                      <div className="expbento-modal-badge">{activeCard.initials}</div>
                      <div>
                        <h3 id="expbento-modal-title" className="expbento-modal-title">
                          {activeCard.name}
                        </h3>
                        <p className="expbento-modal-period">{activeCard.period}</p>
                      </div>
                    </div>

                    <p className="expbento-modal-bio">{activeCard.bio}</p>

                    {activeCard.highlights.length > 0 && (
                      <ul className="expbento-modal-highlights">
                        {activeCard.highlights.map((item, idx) => (
                          <li key={idx}>{item}</li>
                        ))}
                      </ul>
                    )}

                    <div className="expbento-modal-stats">
                      {activeCard.stats.map(([val, lbl]) => (
                        <div key={lbl} className="expbento-modal-stat-item">
                          <p className="expbento-modal-stat-val">{val}</p>
                          <p className="expbento-modal-stat-label">{lbl}</p>
                        </div>
                      ))}
                    </div>

                    <div className="expbento-modal-actions">
                      {activeCard.primaryHref ? (
                        <a
                          href={activeCard.primaryHref}
                          target={activeCard.primaryHref.startsWith('http') ? '_blank' : undefined}
                          rel={activeCard.primaryHref.startsWith('http') ? 'noreferrer' : undefined}
                          className="expflip-btn-primary"
                        >
                          {activeCard.primaryLabel}
                        </a>
                      ) : (
                        <button
                          type="button"
                          className="expflip-btn-primary"
                          onClick={() => handleNavigate(activeCard.primarySection)}
                        >
                          {activeCard.primaryLabel}
                        </button>
                      )}

                      {activeCard.secondaryHref ? (
                        <a
                          href={activeCard.secondaryHref}
                          target="_blank"
                          rel="noreferrer"
                          className="expflip-btn-secondary"
                        >
                          {activeCard.secondaryLabel}
                        </a>
                      ) : (
                        <button
                          type="button"
                          className="expflip-btn-secondary"
                          onClick={() => handleNavigate(activeCard.secondarySection)}
                        >
                          {activeCard.secondaryLabel}
                        </button>
                      )}
                    </div>
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </div>
  );
}

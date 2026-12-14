import { useEffect, useRef, useState } from 'react';
import './testimonial-marquee.css';

const TONES = ['#ffb38a', '#9ad7ff', '#c4b5fd', '#a7f3d0', '#fcd34d', '#f9a8d4', '#93c5fd', '#fdba74'];

const toneFor = (name) =>
  TONES[Array.from(name).reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) % TONES.length];

const initials = (name) =>
  String(name)
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

function Stars({ n }) {
  return (
    <span className="tsm-stars" role="img" aria-label={`${n} out of 5 rating`}>
      {Array.from({ length: 5 }, (_, i) => (
        <svg key={i} viewBox="0 0 20 20" className={i < n ? 'is-on' : ''} aria-hidden="true">
          <path d="M10 1.6l2.5 5.3 5.8.7-4.3 4 1.1 5.7L10 14.5l-5.1 2.8 1.1-5.7-4.3-4 5.8-.7z" />
        </svg>
      ))}
    </span>
  );
}

/** Ghost cards are repeats that fill the seamless loop: hidden from screen readers and Tab. */
function Card({ t, ghost, showStars }) {
  return (
    <figure
      className="tsm-card"
      tabIndex={ghost ? -1 : 0}
      aria-hidden={ghost || undefined}
      inert={ghost ? true : undefined}
    >
      {showStars && t.rating ? <Stars n={t.rating} /> : null}
      <blockquote className="tsm-quote">{t.quote}</blockquote>
      <figcaption className="tsm-who">
        <span
          className="tsm-avatar"
          style={{ background: t.color ?? toneFor(t.name) }}
          aria-hidden="true"
        >
          {t.badge || initials(t.name)}
        </span>
        <span className="tsm-meta">
          <span className="tsm-name">{t.name}</span>
          <span className="tsm-role">{t.role}</span>
        </span>
      </figcaption>
    </figure>
  );
}

/**
 * Opposite-drifting marquee rows that pause on hover and lift the card under the cursor.
 */
export function TestimonialMarquee({ rows, speed = 36, showStars = true, className = '' }) {
  const root = useRef(null);
  const [reps, setReps] = useState(() => rows.map(() => 1));

  useEffect(() => {
    const el = root.current;
    if (!el) return undefined;

    const measure = () => {
      const rowEls = Array.from(el.querySelectorAll('.tsm-row'));
      const next = rowEls.map((row, i) => {
        const group = row.querySelector('.tsm-group');
        const track = row.querySelector('.tsm-track');
        if (!group || !track) return 1;
        const cur = reps[i] ?? 1;
        const one = group.offsetWidth / cur;
        track.style.setProperty('--tsm-dur', `${(group.offsetWidth / speed).toFixed(2)}s`);
        return one > 0 ? Math.max(1, Math.ceil(row.clientWidth / one)) : 1;
      });
      if (next.some((n, i) => n !== reps[i])) setReps(next);
    };

    measure();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;
    if (ro) ro.observe(el);
    return () => {
      if (ro) ro.disconnect();
    };
  }, [reps, speed]);

  useEffect(() => {
    const el = root.current;
    if (!el) return undefined;

    let onScreen = false;
    const sync = () => el.classList.toggle('is-live', onScreen && !document.hidden);
    const io =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(([en]) => {
            onScreen = Boolean(en?.isIntersecting);
            sync();
          })
        : null;

    if (io) {
      io.observe(el);
    } else {
      onScreen = true;
      sync();
    }
    document.addEventListener('visibilitychange', sync);

    const release = () =>
      el.querySelectorAll('.is-held, .is-lift').forEach((n) => n.classList.remove('is-held', 'is-lift'));

    const onDown = (e) => {
      if (e.pointerType === 'mouse') return;
      const target = e.target;
      const card = target && typeof target.closest === 'function' ? target.closest('.tsm-card') : null;
      const already = card?.classList.contains('is-lift');
      release();
      if (card && el.contains(card) && !already) {
        card.classList.add('is-lift');
        card.closest('.tsm-row')?.classList.add('is-held');
      }
    };

    document.addEventListener('pointerdown', onDown);
    return () => {
      if (io) io.disconnect();
      document.removeEventListener('visibilitychange', sync);
      document.removeEventListener('pointerdown', onDown);
    };
  }, []);

  return (
    <div ref={root} className={`tsm ${className}`}>
      {rows.map((row, ri) => {
        const n = reps[ri] ?? 1;
        const cards = (copy) =>
          Array.from({ length: n }, (_, r) =>
            row.map((t, ti) => (
              <Card key={`${copy}-${r}-${ti}`} t={t} ghost={copy > 0 || r > 0} showStars={showStars} />
            ))
          );
        return (
          <div key={ri} className="tsm-row" style={{ '--tsm-way': ri % 2 ? 'reverse' : 'normal' }}>
            <div className="tsm-track">
              <div className="tsm-group">{cards(0)}</div>
              <div className="tsm-group tsm-clone">{cards(1)}</div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

export default TestimonialMarquee;

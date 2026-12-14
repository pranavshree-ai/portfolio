"use client";

/**
 * Flip card — a card with two faces that turns over in 3D. With a mouse it flips when the
 * cursor comes onto it and flips back when it leaves; a click, a tap or Enter/Space on the
 * keyboard turns it over and leaves it there. While it turns the card lifts off the page,
 * its shadow spreads and softens, and a soft light passes over the face.
 *
 * It can turn around the up-and-down axis ("y", like a door) or the side-to-side axis
 * ("x", like a calendar page). Only the face you can see can be reached with Tab, so links
 * on the back are skipped until the card is turned. With reduced motion the faces cross-fade.
 */
import React, { useEffect, useRef, useState } from "react";
import "./flip-card.css";

export function FlipCard({
  front,
  back,
  axis = "y",
  trigger = "hover",
  label = "card",
  flipped,
  defaultFlipped = false,
  onFlip,
  duration = 900,
  className = "",
  style,
}) {
  const [own, setOwn] = useState(defaultFlipped);
  const on = flipped ?? own;
  const root = useRef(null);
  const lastPointer = useRef("");
  const keyboard = useRef(false);
  // counts flips so the lift animation restarts every time (it alternates two keyframe names)
  const [turns, setTurns] = useState(0);

  const set = (v) => {
    if (v === on) return;
    if (flipped === undefined) setOwn(v);
    setTurns((t) => t + 1);
    onFlip?.(v);
  };

  // when a keyboard user turns the card, keep focus on the face that is now showing
  useEffect(() => {
    if (!keyboard.current) return;
    keyboard.current = false;
    root.current
      ?.querySelector(on ? ".flc-back .flc-hit" : ".flc-front .flc-hit")
      ?.focus({ preventScroll: true });
  }, [on]);

  const enter = (e) => {
    if (trigger === "hover" && e.pointerType === "mouse") set(true);
  };
  const leave = (e) => {
    if (trigger === "hover" && e.pointerType === "mouse") set(false);
  };
  const down = (e) => {
    lastPointer.current = e.pointerType;
  };
  const click = (e) => {
    // a mouse already flipped it on hover; ignore its click so the card doesn't turn back under the cursor
    if (trigger === "hover" && lastPointer.current === "mouse" && e.detail > 0) return;
    keyboard.current = e.detail === 0;
    lastPointer.current = "";
    set(!on);
  };

  return (
    <div
      ref={root}
      className={`flc ${className}`}
      data-axis={axis}
      data-flipped={on || undefined}
      style={{ "--flc-dur": `${duration}ms`, ...style }}
      onPointerEnter={enter}
      onPointerLeave={leave}
      onPointerDown={down}
    >
      <span className={`flc-shadow ${turns ? (turns % 2 ? "is-a" : "is-b") : ""}`} aria-hidden="true" />
      <div className={`flc-lift ${turns ? (turns % 2 ? "is-a" : "is-b") : ""}`}>
        <div className="flc-inner">
          <div className="flc-face flc-front" inert={on ? "" : undefined}>
            <button
              type="button"
              className="flc-hit"
              aria-pressed={false}
              aria-label={`Show more about ${label}`}
              onClick={click}
            />
            <div className="flc-content">{front}</div>
            <span className="flc-sheen" aria-hidden="true" />
          </div>
          <div className="flc-face flc-back" inert={!on ? "" : undefined}>
            <button
              type="button"
              className="flc-hit"
              aria-pressed={true}
              aria-label={`Turn ${label} back over`}
              onClick={click}
            />
            <div className="flc-content">{back}</div>
            <span className="flc-sheen" aria-hidden="true" />
          </div>
        </div>
      </div>
    </div>
  );
}

export default FlipCard;

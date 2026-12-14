import React, { useEffect, useRef } from 'react';
import './OrganicColorTransition.css';

function parseHexRgb(hex) {
  const clean = hex.replace('#', '').trim();
  if (clean.length === 3) {
    return [
      parseInt(clean[0] + clean[0], 16) / 255,
      parseInt(clean[1] + clean[1], 16) / 255,
      parseInt(clean[2] + clean[2], 16) / 255
    ];
  }
  return [
    (parseInt(clean.slice(0, 2), 16) || 0) / 255,
    (parseInt(clean.slice(2, 4), 16) || 0) / 255,
    (parseInt(clean.slice(4, 6), 16) || 0) / 255
  ];
}

// ============================================================================
// SHARED SINGLETON WEBGL 3D-SIMPLEX TOPOGRAPHIC SCROLL-FILL RENDERER
// Overlays directly onto the preceding section (no empty spacer gap),
// letting the previous section's content/color remain visible through the
// transparent upper mask while the incoming color rises dynamically on scroll.
// ============================================================================
const VERT_SRC = `
attribute vec2 aPos;
varying vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

const FRAG_SRC = `
#ifdef GL_OES_standard_derivatives
#extension GL_OES_standard_derivatives : enable
#endif
precision highp float;

varying vec2 vUv;
uniform vec2 uRes;
uniform float uProgress;
uniform float uSeed;
uniform float uThreshold;
uniform float uReveal;
uniform float uMode; // 0.0 = top-solid, 1.0 = bottom-solid
uniform vec3 uOverlayColor;
uniform vec3 uEdgeColor;
uniform vec3 uContourColor;

vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 mod289(vec4 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 permute(vec4 x) { return mod289(((x * 34.0) + 1.0) * x); }
vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }

float snoise(vec3 v) {
  const vec2 C = vec2(1.0 / 6.0, 1.0 / 3.0);
  const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);

  vec3 i  = floor(v + dot(v, C.yyy));
  vec3 x0 = v - i + dot(i, C.xxx);

  vec3 g = step(x0.yzx, x0.xyz);
  vec3 l = 1.0 - g;
  vec3 i1 = min(g.xyz, l.zxy);
  vec3 i2 = max(g.xyz, l.zxy);

  vec3 x1 = x0 - i1 + C.xxx;
  vec3 x2 = x0 - i2 + C.yyy;
  vec3 x3 = x0 - D.yyy;

  i = mod289(i);
  vec4 p = permute(permute(permute(
             i.z + vec4(0.0, i1.z, i2.z, 1.0))
           + i.y + vec4(0.0, i1.y, i2.y, 1.0))
           + i.x + vec4(0.0, i1.x, i2.x, 1.0));

  float n_ = 0.142857142857;
  vec3 ns = n_ * D.wyz - D.xzx;

  vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
  vec4 x_ = floor(j * ns.z);
  vec4 y_ = floor(j - 7.0 * x_);

  vec4 x = x_ * ns.x + ns.yyyy;
  vec4 y = y_ * ns.x + ns.yyyy;
  vec4 h = 1.0 - abs(x) - abs(y);

  vec4 b0 = vec4(x.xy, y.xy);
  vec4 b1 = vec4(x.zw, y.zw);

  vec4 s0 = floor(b0) * 2.0 + 1.0;
  vec4 s1 = floor(b1) * 2.0 + 1.0;
  vec4 sh = -step(h, vec4(0.0));

  vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy;
  vec4 a1 = b1.xzyw + s1.xzyw * sh.zzww;

  vec3 p0 = vec3(a0.xy, h.x);
  vec3 p1 = vec3(a0.zw, h.y);
  vec3 p2 = vec3(a1.xy, h.z);
  vec3 p3 = vec3(a1.zw, h.w);

  vec4 norm = taylorInvSqrt(vec4(dot(p0, p0), dot(p1, p1), dot(p2, p2), dot(p3, p3)));
  p0 *= norm.x;
  p1 *= norm.y;
  p2 *= norm.z;
  p3 *= norm.w;

  vec4 m = max(0.6 - vec4(dot(x0, x0), dot(x1, x1), dot(x2, x2), dot(x3, x3)), 0.0);
  m = m * m;
  return 42.0 * dot(m * m, vec4(dot(p0, x0), dot(p1, x1), dot(p2, x2), dot(p3, x3)));
}

float fbm(vec3 p) {
  float sum = 0.0;
  float amp = 0.55;
  float freq = 1.0;
  for (int i = 0; i < 4; i++) {
    sum += amp * snoise(p * freq);
    freq *= 2.06;
    amp *= 0.48;
  }
  return sum;
}

void main() {
  float ny = 1.0 - vUv.y;
  vec2 p = vec2(vUv.x * (uRes.x / 235.0), ny * (uRes.y / 170.0));
  p.x += uSeed * 13.7;
  p.y += uSeed * 7.3;

  float z = uProgress * 2.8;
  vec2 q = vec2(
    fbm(vec3(p + vec2(0.0, 0.0), z * 0.72)),
    fbm(vec3(p + vec2(5.2, 1.3), z * 0.72))
  );
  float raw = fbm(vec3(p + 0.48 * q, z));
  float n = clamp(raw * 1.65, -1.0, 1.0);

  // Keeps ny=0 (top) 100% transparent and ny=1 (bottom) 100% solid incoming color
  float revealShape = smoothstep(0.0, 0.55, uReveal);
  float env = pow(sin(3.14159265 * clamp(ny, 0.0, 1.0)), 0.42);
  float field = ny + (0.46 * revealShape) * env * n;

  #ifdef GL_OES_standard_derivatives
    float aa = max(0.0035, fwidth(field) * 1.1);
  #else
    float aa = 0.007;
  #endif

  float t = smoothstep(uThreshold - aa, uThreshold + aa, field);
  float maskAlpha = mix(1.0 - t, t, uMode);

  // Radial vignette match across X so band merges seamlessly into radial-gradient sections
  float horizDist = abs(vUv.x - 0.5) * 2.0;
  vec3 fillCol = mix(uOverlayColor, uEdgeColor, pow(clamp(horizDist, 0.0, 1.0), 1.65));

  float edgeFade = smoothstep(0.0, 0.14, ny) * smoothstep(1.0, 0.86, ny);
  float contourPhase = abs(fract(raw * 4.5 + ny * 2.2) - 0.5);
  float contourFade = smoothstep(0.0, 0.25, uReveal);
  float contourLine = (1.0 - smoothstep(0.0, 0.025, contourPhase)) * 0.045 * edgeFade * contourFade;

  if (maskAlpha > 0.004) {
    vec3 col = mix(fillCol, uContourColor, contourLine);
    gl_FragColor = vec4(col, maskAlpha);
  } else {
    gl_FragColor = vec4(uContourColor, contourLine);
  }
}
`;

let sharedGL = null;

function getSharedGL() {
  if (sharedGL !== null) return sharedGL;
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl', {
      alpha: true,
      antialias: false,
      premultipliedAlpha: false,
      preserveDrawingBuffer: true
    });
    if (!gl) {
      sharedGL = false;
      return false;
    }
    gl.getExtension('OES_standard_derivatives');

    const compile = (type, src) => {
      const sh = gl.createShader(type);
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        gl.deleteShader(sh);
        return null;
      }
      return sh;
    };

    const vs = compile(gl.VERTEX_SHADER, VERT_SRC);
    const fs = compile(gl.FRAGMENT_SHADER, FRAG_SRC);
    if (!vs || !fs) {
      sharedGL = false;
      return false;
    }

    const prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      sharedGL = false;
      return false;
    }

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
      gl.STATIC_DRAW
    );

    const aPos = gl.getAttribLocation(prog, 'aPos');
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);
    gl.useProgram(prog);

    sharedGL = {
      canvas,
      gl,
      uRes: gl.getUniformLocation(prog, 'uRes'),
      uProgress: gl.getUniformLocation(prog, 'uProgress'),
      uSeed: gl.getUniformLocation(prog, 'uSeed'),
      uThreshold: gl.getUniformLocation(prog, 'uThreshold'),
      uReveal: gl.getUniformLocation(prog, 'uReveal'),
      uMode: gl.getUniformLocation(prog, 'uMode'),
      uOverlayColor: gl.getUniformLocation(prog, 'uOverlayColor'),
      uEdgeColor: gl.getUniformLocation(prog, 'uEdgeColor'),
      uContourColor: gl.getUniformLocation(prog, 'uContourColor')
    };
    return sharedGL;
  } catch {
    sharedGL = false;
    return false;
  }
}

export default function OrganicColorTransition({
  mode = 'bottom-solid',
  overlayColor = '#070709',
  edgeColor,
  contourTone = 'auto',
  place = 'above',
  hideUntilScroll = false,
  seed = 17
}) {
  const wrapRef = useRef(null);
  const canvasRef = useRef(null);

  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return;

    const rgb = parseHexRgb(overlayColor);
    const edgeRgb = parseHexRgb(edgeColor || overlayColor);
    const isDarkOverlay = rgb[0] * 0.299 + rgb[1] * 0.587 + rgb[2] * 0.114 < 0.5;
    const useLightContour =
      contourTone === 'light' || (contourTone === 'auto' && isDarkOverlay);
    const contourRgb = useLightContour ? [1, 1, 1] : [0.094, 0.078, 0.063];

    const prefersReducedMotion =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let cssW = 1200;
    let cssH = 260;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let isVisible = false;
    let currentProgress = -1;
    let currentReveal = hideUntilScroll ? 0 : 1;
    let rafId = 0;

    const computeTargets = () => {
      const rect = wrap.getBoundingClientRect();
      const vh = window.innerHeight || 800;
      const progress = prefersReducedMotion
        ? 0.5
        : Math.min(1, Math.max(0, (vh - rect.top) / (vh + rect.height)));

      if (!hideUntilScroll) {
        return { progress, reveal: 1 };
      }

      const sy = window.scrollY || window.pageYOffset || 0;
      const enteredPx = vh - rect.bottom;
      if (sy <= 2 || enteredPx <= 2) {
        return { progress: 0, reveal: 0 };
      }
      const reveal = Math.min(1, Math.min(sy / 40, (enteredPx - 2) / 140));
      return { progress, reveal };
    };

    const drawState = (progress, reveal) => {
      const targetW = Math.max(1, Math.round(cssW * dpr));
      const targetH = Math.max(1, Math.round(cssH * dpr));

      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      const dispCtx = canvas.getContext('2d');
      if (reveal <= 0.001) {
        if (dispCtx) {
          dispCtx.clearRect(0, 0, targetW, targetH);
        }
        return;
      }

      const ctxObj = getSharedGL();
      if (!ctxObj) return;

      const { canvas: glCanvas, gl } = ctxObj;
      if (glCanvas.width !== targetW || glCanvas.height !== targetH) {
        glCanvas.width = targetW;
        glCanvas.height = targetH;
      }

      const baseThreshold = 0.86 - progress * 0.72;
      const threshold = 1.04 * (1 - reveal) + baseThreshold * reveal;

      gl.viewport(0, 0, targetW, targetH);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);

      gl.uniform2f(ctxObj.uRes, cssW, cssH);
      gl.uniform1f(ctxObj.uProgress, progress);
      gl.uniform1f(ctxObj.uSeed, seed);
      gl.uniform1f(ctxObj.uThreshold, threshold);
      gl.uniform1f(ctxObj.uReveal, reveal);
      gl.uniform1f(ctxObj.uMode, mode === 'bottom-solid' ? 1.0 : 0.0);
      gl.uniform3f(ctxObj.uOverlayColor, rgb[0], rgb[1], rgb[2]);
      gl.uniform3f(ctxObj.uEdgeColor, edgeRgb[0], edgeRgb[1], edgeRgb[2]);
      gl.uniform3f(ctxObj.uContourColor, contourRgb[0], contourRgb[1], contourRgb[2]);

      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      if (dispCtx) {
        dispCtx.clearRect(0, 0, targetW, targetH);
        dispCtx.drawImage(glCanvas, 0, 0);
      }
    };

    const tick = () => {
      rafId = 0;
      if (!isVisible) return;

      const { progress: targetP, reveal: targetR } = computeTargets();
      if (currentProgress < 0) {
        currentProgress = targetP;
        currentReveal = targetR;
        drawState(currentProgress, currentReveal);
      } else {
        const diffP = targetP - currentProgress;
        const diffR = targetR - currentReveal;
        if (Math.abs(diffP) > 0.0004 || Math.abs(diffR) > 0.001) {
          currentProgress += diffP * 0.24;
          const rEase = targetR === 0 ? 0.38 : 0.28;
          currentReveal += diffR * rEase;
          if (targetR === 0 && currentReveal < 0.035) {
            currentReveal = 0;
          }
          drawState(currentProgress, currentReveal);
        }
      }
      rafId = requestAnimationFrame(tick);
    };

    const measure = () => {
      const rect = wrap.getBoundingClientRect();
      cssW = Math.max(320, Math.round(rect.width || window.innerWidth));
      cssH = Math.max(180, Math.round(rect.height || 260));
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      const { progress, reveal } = computeTargets();
      currentProgress = progress;
      currentReveal = reveal;
      drawState(currentProgress, currentReveal);
    };

    measure();

    let io;
    if (typeof IntersectionObserver !== 'undefined') {
      io = new IntersectionObserver(
        (entries) => {
          isVisible = Boolean(entries[0]?.isIntersecting);
          if (isVisible) {
            const { progress, reveal } = computeTargets();
            currentProgress = progress;
            currentReveal = reveal;
            drawState(currentProgress, currentReveal);
            if (!rafId) rafId = requestAnimationFrame(tick);
          } else if (rafId) {
            cancelAnimationFrame(rafId);
            rafId = 0;
          }
        },
        { rootMargin: '180px 0px' }
      );
      io.observe(wrap);
    } else {
      isVisible = true;
      rafId = requestAnimationFrame(tick);
    }

    let ro;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(measure);
      ro.observe(wrap);
    }

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      if (io) io.disconnect();
      if (ro) ro.disconnect();
    };
  }, [mode, overlayColor, edgeColor, contourTone, hideUntilScroll, seed]);

  return (
    <div
      ref={wrapRef}
      className={`otb-band ${place === 'bottom' ? 'otb-at-bottom' : ''}`}
      aria-hidden="true"
    >
      <canvas ref={canvasRef} className="otb-canvas" />
    </div>
  );
}

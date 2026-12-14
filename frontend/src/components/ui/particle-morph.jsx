"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Color,
  NormalBlending,
  PerspectiveCamera,
  Points,
  Scene,
  ShaderMaterial,
  Sphere,
  Vector3,
  WebGLRenderer,
} from "three";
import "./particle-morph.css";

const VERTEX_SHADER = `
uniform float uMix;
uniform float uTime;
uniform float uSFrom;
uniform float uSTo;
uniform float uWFrom;
uniform float uWTo;
uniform float uRFrom;
uniform float uRTo;
uniform float uDrift;
uniform float uSize;
uniform float uPx;
uniform float uCam;
uniform float uRepel;
uniform float uRad;
uniform float uLift;
uniform float uBurst;
uniform float uBurstR;
uniform vec3 uMouse;
uniform vec3 uBurstAt;
uniform vec3 uColA;
uniform vec3 uColB;
uniform vec3 uColC;

attribute vec3 aFrom;
attribute vec3 aTo;
attribute vec4 aRand;

varying vec3 vCol;
varying float vA;

vec3 mod289(vec3 x){return x-floor(x*(1./289.))*289.;}
vec4 mod289(vec4 x){return x-floor(x*(1./289.))*289.;}
vec4 perm(vec4 x){return mod289(((x*34.)+1.)*x);}
vec4 tis(vec4 r){return 1.79284291400159-.85373472095314*r;}

float snoise(vec3 v){
  const vec2 C=vec2(1./6.,1./3.);
  const vec4 D=vec4(0.,.5,1.,2.);
  vec3 i=floor(v+dot(v,C.yyy));
  vec3 x0=v-i+dot(i,C.xxx);
  vec3 g=step(x0.yzx,x0.xyz);
  vec3 l=1.-g;
  vec3 i1=min(g.xyz,l.zxy);
  vec3 i2=max(g.xyz,l.zxy);
  vec3 x1=x0-i1+C.xxx;
  vec3 x2=x0-i2+C.yyy;
  vec3 x3=x0-D.yyy;
  i=mod289(i);
  vec4 p=perm(perm(perm(
    i.z+vec4(0.,i1.z,i2.z,1.))
    +i.y+vec4(0.,i1.y,i2.y,1.))
    +i.x+vec4(0.,i1.x,i2.x,1.));
  float n_=.142857142857;
  vec3 ns=n_*D.wyz-D.xzx;
  vec4 j=p-49.*floor(p*ns.z*ns.z);
  vec4 x_=floor(j*ns.z);
  vec4 y_=floor(j-7.*x_);
  vec4 x=x_*ns.x+ns.yyyy;
  vec4 y=y_*ns.x+ns.yyyy;
  vec4 h=1.-abs(x)-abs(y);
  vec4 b0=vec4(x.xy,y.xy);
  vec4 b1=vec4(x.zw,y.zw);
  vec4 s0=floor(b0)*2.+1.;
  vec4 s1=floor(b1)*2.+1.;
  vec4 sh=-step(h,vec4(0.));
  vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy;
  vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
  vec3 p0=vec3(a0.xy,h.x);
  vec3 p1=vec3(a0.zw,h.y);
  vec3 p2=vec3(a1.xy,h.z);
  vec3 p3=vec3(a1.zw,h.w);
  vec4 nm=tis(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));
  p0*=nm.x; p1*=nm.y; p2*=nm.z; p3*=nm.w;
  vec4 m=max(.6-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.);
  m=m*m;
  return 42.*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));
}

vec3 flow(vec3 p, float t){
  return vec3(
    snoise(vec3(p.y, p.z, t)),
    snoise(vec3(p.z, p.x, t + 31.7)),
    snoise(vec3(p.x, p.y, t + 57.3))
  );
}

vec3 rotY(vec3 v, float a){
  float c=cos(a), s=sin(a);
  return vec3(c*v.x+s*v.z, v.y, -s*v.x+c*v.z);
}

vec3 shape(vec3 v, float w, float r, float s){
  float h=(sin(v.x*2.4+uTime*1.1)*.13+sin(v.z*3.1-uTime*.9+v.x)*.09)*w;
  v.y+=h;
  float c=cos(.62*w), sn=sin(.62*w);
  v=vec3(v.x, c*v.y-sn*v.z, sn*v.y+c*v.z);
  return rotY(v, r)*s;
}

void main(){
  float k=clamp((uMix-aRand.x*.42)/.58, 0., 1.);
  k=k<.5 ? 4.*k*k*k : 1.-pow(-2.*k+2., 3.)*.5;

  vec3 a=shape(aFrom, uWFrom, uRFrom, uSFrom);
  vec3 b=shape(aTo, uWTo, uRTo, uSTo);
  float sc=mix(uSFrom, uSTo, k);
  vec3 p=mix(a, b, k);
  float mid=sin(k*3.14159);

  p+=flow(p/sc*1.1+aRand.w*.3, uTime*.11)*sc*(.013*uDrift+mid*.32);
  p.y+=uLift;

  vec2 d=p.xy-uMouse.xy;
  float dl=length(d);
  float f=smoothstep(uRad, 0., dl);
  p.xy+=d/(dl+1e-4)*f*f*uRad*.6*uRepel;
  p.z+=f*uRad*.5*uRepel;

  vec2 db=p.xy-uBurstAt.xy;
  float bl=length(db);
  float ring=exp(-pow((bl-uBurstR)/(.18*sc), 2.))*uBurst;
  p.xy+=db/(bl+1e-4)*ring*.22*sc;
  p.z+=ring*.3*sc;

  vec4 mv=modelViewMatrix*vec4(p, 1.);
  gl_Position=projectionMatrix*mv;

  float sz=uSize*(.55+aRand.y*.9)*(1.+mid*.6+ring*.8);
  gl_PointSize=sz*uPx*(uCam/-mv.z);

  float side=clamp(p.x/(sc*2.2)+.5+(aRand.z-.5)*.35, 0., 1.);
  vCol=mix(uColA, uColB, smoothstep(0., 1., side));
  vCol=mix(vCol, uColC, step(.93, aRand.z)*.85+f*.35);
  vA=(.55+aRand.y*.45)*(1.+mid*.5+f*.6);
}
`;

const FRAGMENT_SHADER = `
uniform float uLightMode;
varying vec3 vCol;
varying float vA;

void main(){
  float r=length(gl_PointCoord-.5);
  float a=smoothstep(.5, 0., r);
  a=a*a*(.6+.4*smoothstep(.22, 0., r));
  if(a<.01) discard;
  gl_FragColor=uLightMode>.5
    ? vec4(vCol, min(1., a*vA*1.38))
    : vec4(vCol*a*vA, 1.);
}
`;

function hashRand(i, seed) {
  const n = Math.sin(i * 12.9898 + seed * 78.233) * 43758.5453;
  return n - Math.floor(n);
}

function sampleTextPositions(word, fontFamily, count) {
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  const pos = new Float32Array(count * 3);
  if (!ctx) return { pos, w: 2, h: 0.5 };

  const canvasW = 1600;
  let fontSize = 400;
  ctx.font = `800 ${fontSize}px ${fontFamily}`;
  const rawWidth = ctx.measureText(word).width || 1;
  fontSize = Math.min(420, (fontSize * (canvasW * 0.92)) / rawWidth);
  const canvasH = Math.max(120, Math.ceil(fontSize * 1.35));

  canvas.width = canvasW;
  canvas.height = canvasH;
  ctx.font = `800 ${fontSize}px ${fontFamily}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#fff";
  ctx.fillText(word, canvasW / 2, canvasH / 2 + fontSize * 0.04);

  const measuredW = ctx.measureText(word).width;
  const imgData = ctx.getImageData(0, 0, canvasW, canvasH).data;
  const coords = [];
  let minY = canvasH;
  let maxY = 0;

  for (let y = 0; y < canvasH; y += 2) {
    for (let x = 0; x < canvasW; x += 2) {
      if (imgData[(y * canvasW + x) * 4 + 3] > 140) {
        coords.push(x, y);
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  const halfW = measuredW / 2 || 1;
  const centerY = (minY + maxY) / 2;
  const totalPts = coords.length / 2;

  for (let i = 0; i < count; i++) {
    const idx = totalPts ? Math.floor(hashRand(i, 1) * totalPts) : 0;
    const x = totalPts ? coords[idx * 2] + (hashRand(i, 2) - 0.5) * 2 : canvasW / 2;
    const y = totalPts ? coords[idx * 2 + 1] + (hashRand(i, 3) - 0.5) * 2 : canvasH / 2;
    pos[i * 3] = (x - canvasW / 2) / halfW;
    pos[i * 3 + 1] = -(y - centerY) / halfW;
    pos[i * 3 + 2] = (hashRand(i, 4) - 0.5) * 0.1;
  }

  return { pos, w: 2, h: Math.max(0.2, (maxY - minY) / halfW) };
}

function sampleShapePositions(shapeName, count) {
  const pos = new Float32Array(count * 3);

  if (shapeName === "sphere") {
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < count; i++) {
      const y = 1 - ((i + 0.5) / count) * 2;
      const r = Math.sqrt(1 - y * y);
      const theta = goldenAngle * i;
      const rad = 1 - hashRand(i, 5) * 0.05;
      pos.set([Math.cos(theta) * r * rad, y * rad, Math.sin(theta) * r * rad], i * 3);
    }
    return { pos, w: 2, h: 2 };
  }

  if (shapeName === "torus") {
    for (let i = 0; i < count; i++) {
      const u = hashRand(i, 6) * Math.PI * 2;
      const v = hashRand(i, 7) * Math.PI * 2;
      const x = (1 + 0.36 * Math.cos(v)) * Math.cos(u);
      const y = (1 + 0.36 * Math.cos(v)) * Math.sin(u);
      const z = 0.36 * Math.sin(v);
      pos.set(
        [
          x,
          Math.cos(1.12) * z - Math.sin(1.12) * y,
          Math.sin(1.12) * z + Math.cos(1.12) * y,
        ],
        i * 3
      );
    }
    return { pos, w: 2.72, h: 1.9 };
  }

  const cols = Math.ceil(Math.sqrt(count * 1.8));
  const rows = Math.ceil(count / cols);
  for (let i = 0; i < count; i++) {
    const c = i % cols;
    const r = Math.floor(i / cols);
    pos.set(
      [
        (c / (cols - 1) - 0.5) * 3.4 + (hashRand(i, 8) - 0.5) * 0.01,
        0,
        (r / Math.max(1, rows - 1) - 0.5) * 1.9,
      ],
      i * 3
    );
  }
  return { pos, w: 3.4, h: 1.5 };
}

export function ParticleMorph({
  children,
  word = "PRANAV JADHAV",
  shapes = ["text", "sphere"],
  labels,
  mode = "timer",
  interval = 4.5,
  intervals,
  count = 20000,
  colors = ["#a493ff", "#58e1e6", "#fff4dc"],
  lightColors = ["#5b3fe0", "#0b8f9c", "#18142e"],
  light,
  size = 3.2,
  drift = 1,
  repel = 1,
  lift = 0,
  controls = true,
  controlsPlacement = "bottom-right",
  onChange,
  className = "",
  style,
}) {
  const rootRef = useRef(null);
  const stageRef = useRef(null);
  const selectShapeRef = useRef(() => {});
  const onChangeRef = useRef(onChange);

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  const [activeIdx, setActiveIdx] = useState(0);
  const [isLightTheme, setIsLightTheme] = useState(false);

  const shapeKey = shapes.join(",");
  const intervalsKey = Array.isArray(intervals) ? intervals.join(",") : "";
  const useLightSurface = light ?? isLightTheme;
  const palette = useLightSurface ? lightColors : colors;
  const paletteKey = palette.join(",");

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return undefined;

    const checkTheme = () => {
      const themeEl = root.closest("[data-theme]");
      const attrTheme = root.getAttribute("data-theme") ?? themeEl?.getAttribute("data-theme");
      const hasBodyLight = document.body?.classList.contains("theme-light");
      setIsLightTheme(attrTheme === "light" || Boolean(hasBodyLight));
    };

    checkTheme();
    const obs = new MutationObserver(checkTheme);
    const themeTarget = root.closest("[data-theme]") || document.documentElement;
    obs.observe(themeTarget, { attributes: true, attributeFilter: ["data-theme", "class"] });
    if (document.body) {
      obs.observe(document.body, { attributes: true, attributeFilter: ["class", "data-theme"] });
    }
    return () => obs.disconnect();
  }, []);

  useEffect(() => {
    const root = rootRef.current;
    const stage = stageRef.current;
    if (!root || !stage) return undefined;

    const shapeList = shapeKey.split(",").filter(Boolean);
    if (!shapeList.length) return undefined;

    const reducedMotion =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const setFallback = () => {
      root.dataset.gl = "off";
    };

    let renderer;
    try {
      renderer = new WebGLRenderer({
        alpha: true,
        antialias: false,
        powerPreference: "high-performance",
      });
    } catch {
      setFallback();
      return undefined;
    }

    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    renderer.setPixelRatio(dpr);
    renderer.setClearColor(0x000000, 0);
    renderer.domElement.className = "pmo-canvas";
    stage.appendChild(renderer.domElement);
    root.dataset.gl = "on";

    const isSmallScreen = Math.min(window.innerWidth, window.innerHeight) < 700;
    const particleCount = Math.max(1000, Math.round(count * (isSmallScreen ? 0.6 : 1)));

    const scene = new Scene();
    const camZ = 10;
    const camera = new PerspectiveCamera(35, 1, 0.1, 100);
    camera.position.set(0, 0, camZ);

    const fontFamily = getComputedStyle(root).fontFamily || "'Plus Jakarta Sans', sans-serif";
    const shapeCache = {};
    const getShapeData = (name) => {
      if (!shapeCache[name]) {
        shapeCache[name] =
          name === "text"
            ? sampleTextPositions(word, fontFamily, particleCount)
            : sampleShapePositions(name, particleCount);
      }
      return shapeCache[name];
    };

    const initialPos = getShapeData(shapeList[0]).pos;
    const geometry = new BufferGeometry();
    const fromAttr = new BufferAttribute(new Float32Array(initialPos), 3);
    const toAttr = new BufferAttribute(new Float32Array(initialPos), 3);
    const randArray = new Float32Array(particleCount * 4);
    for (let i = 0; i < particleCount; i++) {
      randArray.set(
        [hashRand(i, 11), hashRand(i, 12), hashRand(i, 13), hashRand(i, 14) * 10],
        i * 4
      );
    }

    geometry.setAttribute("position", toAttr);
    geometry.setAttribute("aFrom", fromAttr);
    geometry.setAttribute("aTo", toAttr);
    geometry.setAttribute("aRand", new BufferAttribute(randArray, 4));
    geometry.boundingSphere = new Sphere(new Vector3(), 100);

    const [colA, colB, colC] = paletteKey.split(",");
    const uniforms = {
      uMix: { value: 1 },
      uTime: { value: 0 },
      uSFrom: { value: 1 },
      uSTo: { value: 1 },
      uWFrom: { value: 0 },
      uWTo: { value: 0 },
      uRFrom: { value: 0 },
      uRTo: { value: 0 },
      uDrift: { value: drift },
      uSize: { value: size },
      uPx: { value: dpr },
      uCam: { value: camZ },
      uRepel: { value: 0 },
      uRad: { value: 1 },
      uLift: { value: 0 },
      uBurst: { value: 0 },
      uBurstR: { value: 0 },
      uMouse: { value: new Vector3(99, 99, 0) },
      uBurstAt: { value: new Vector3(99, 99, 0) },
      uColA: { value: new Color(colA) },
      uColB: { value: new Color(colB) },
      uColC: { value: new Color(colC) },
      uLightMode: { value: useLightSurface ? 1 : 0 },
    };

    const material = new ShaderMaterial({
      uniforms,
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      depthTest: false,
      blending: useLightSurface ? NormalBlending : AdditiveBlending,
    });

    const points = new Points(geometry, material);
    points.frustumCulled = false;
    scene.add(points);

    let stageW = 0;
    let stageH = 0;
    let halfViewW = 1;
    let halfViewH = 1;

    const getFitScale = (name) => {
      const data = getShapeData(name);
      const wFrac = name === "text" ? 0.84 : 0.62;
      const hFrac = name === "text" ? 0.4 : 0.42;
      return Math.min((halfViewW * 2 * wFrac) / data.w, (halfViewH * 2 * hFrac) / data.h);
    };

    let fromIdx = 0;
    let toIdx = 0;
    let mixProgress = 1;
    let queuedIdx = -1;

    const getShapeRotation = (name, t) => {
      if (name === "sphere" || name === "torus") return t * 0.22;
      if (name === "wave") return Math.sin(t * 0.18) * 0.22;
      return Math.sin(t * 0.32) * 0.16;
    };

    const resize = () => {
      stageW = stage.clientWidth;
      stageH = stage.clientHeight;
      if (!stageW || !stageH) return;

      renderer.setSize(stageW, stageH, false);
      camera.aspect = stageW / stageH;
      camera.updateProjectionMatrix();

      halfViewH = Math.tan((camera.fov * Math.PI) / 360) * camZ;
      halfViewW = halfViewH * camera.aspect;

      uniforms.uSFrom.value = getFitScale(shapeList[fromIdx]);
      uniforms.uSTo.value = getFitScale(shapeList[toIdx]);
      uniforms.uRad.value = Math.min(halfViewW, halfViewH) * 0.34;

      const cssLift = parseFloat(getComputedStyle(root).getPropertyValue("--pmo-lift"));
      uniforms.uLift.value = (Number.isFinite(cssLift) ? cssLift : lift) * halfViewH;
      uniforms.uSize.value =
        size * Math.max(0.7, Math.min(1.25, Math.min(stageW, stageH * 1.4) / 900));
    };

    const notifyShape = (idx) => {
      root.dataset.shape = shapeList[idx];
      setActiveIdx(idx);
      onChangeRef.current?.(idx);
    };

    let elapsed = 0;
    let idleTimer = 0;
    let rafId = 0;
    let lastTime = 0;
    let isVisible = false;
    let tickCount = 0;
    let slowFrames = 0;
    let isReady = false;
    let disposed = false;

    const renderFrame = () => renderer.render(scene, camera);

    const startLoop = () => {
      if (rafId || !isVisible || document.hidden || reducedMotion || !isReady) return;
      lastTime = 0;
      const loop = (now) => {
        rafId = requestAnimationFrame(loop);
        const dt = lastTime ? Math.min(0.05, (now - lastTime) / 1000) : 1 / 60;
        if (lastTime) {
          slowFrames = now - lastTime > 24 ? slowFrames + 1 : Math.max(0, slowFrames - 1);
          if (slowFrames > 45 && dpr > 1) {
            dpr = Math.max(1, dpr - 0.5);
            renderer.setPixelRatio(dpr);
            uniforms.uPx.value = dpr;
            resize();
            slowFrames = 0;
          }
        }
        lastTime = now;
        step(dt);
        renderFrame();
        if (++tickCount % 6 === 0) {
          root.dataset.mix = mixProgress.toFixed(2);
        }
      };
      rafId = requestAnimationFrame(loop);
      root.dataset.running = "true";
    };

    const stopLoop = () => {
      cancelAnimationFrame(rafId);
      rafId = 0;
      lastTime = 0;
      root.dataset.running = "false";
    };

    const morphTo = (idx) => {
      const fromArr = fromAttr.array;
      const toArr = toAttr.array;
      fromArr.set(toArr);
      toArr.set(getShapeData(shapeList[idx]).pos);
      fromAttr.needsUpdate = true;
      toAttr.needsUpdate = true;

      fromIdx = toIdx;
      toIdx = idx;
      mixProgress = reducedMotion ? 1 : 0;

      uniforms.uSFrom.value = getFitScale(shapeList[fromIdx]);
      uniforms.uSTo.value = getFitScale(shapeList[toIdx]);
      uniforms.uWFrom.value = shapeList[fromIdx] === "wave" ? 1 : 0;
      uniforms.uWTo.value = shapeList[toIdx] === "wave" ? 1 : 0;
      idleTimer = 0;

      notifyShape(idx);
      if (reducedMotion) {
        step(0);
        renderFrame();
      } else {
        startLoop();
      }
    };

    const requestMorph = (idx) => {
      const target = ((idx % shapeList.length) + shapeList.length) % shapeList.length;
      if (target === toIdx && mixProgress >= 1) return;
      if (mixProgress < 1) {
        queuedIdx = target;
        return;
      }
      morphTo(target);
    };

    selectShapeRef.current = requestMorph;

    const pointerTarget = new Vector3(99, 99, 0);
    let targetRepel = 0;
    let currentRepel = 0;
    let lastPointerTime = -1e9;

    const toWorldCoords = (clientX, clientY, outVec) => {
      const rect = root.getBoundingClientRect();
      outVec.set(
        (((clientX - rect.left) / rect.width) * 2 - 1) * halfViewW,
        (-((clientY - rect.top) / rect.height) * 2 + 1) * halfViewH,
        0
      );
    };

    const onPointerMove = (e) => {
      toWorldCoords(e.clientX, e.clientY, pointerTarget);
      lastPointerTime = performance.now();
      targetRepel = e.pointerType === "mouse" ? repel : repel * 0.8;
      startLoop();
    };

    const onPointerLeave = () => {
      targetRepel = 0;
    };

    const onPointerDown = (e) => {
      if (e.target.closest("a,button,input,select,textarea,label")) return;
      toWorldCoords(e.clientX, e.clientY, uniforms.uBurstAt.value);
      uniforms.uBurst.value = 1;
      uniforms.uBurstR.value = 0;
      if (mode !== "scroll") requestMorph(toIdx + 1);
      startLoop();
    };

    const onScroll = () => {
      const rect = root.getBoundingClientRect();
      const prog = Math.min(
        0.999,
        Math.max(0, (window.innerHeight - rect.top) / (window.innerHeight + rect.height))
      );
      const nextIdx = Math.floor(prog * shapeList.length);
      if (nextIdx !== toIdx || queuedIdx >= 0) {
        requestMorph(nextIdx);
      }
    };

    const holdList = intervalsKey
      ? intervalsKey.split(",").map((v) => parseFloat(v))
      : [];

    const step = (dt) => {
      elapsed += dt;
      uniforms.uTime.value = elapsed;

      if (mixProgress < 1) {
        mixProgress = Math.min(1, mixProgress + dt / 2.1);
        if (mixProgress >= 1 && queuedIdx >= 0) {
          const next = queuedIdx;
          queuedIdx = -1;
          if (next !== toIdx) morphTo(next);
        }
      } else if (mode === "timer") {
        const currentHold = Number.isFinite(holdList[toIdx]) ? holdList[toIdx] : interval;
        idleTimer += dt;
        if (idleTimer > currentHold) requestMorph(toIdx + 1);
      }

      uniforms.uMix.value = mixProgress;
      uniforms.uRFrom.value = getShapeRotation(shapeList[fromIdx], elapsed);
      uniforms.uRTo.value = getShapeRotation(shapeList[toIdx], elapsed);

      if (performance.now() - lastPointerTime > 1800 && targetRepel > 0 && !root.matches(":hover")) {
        targetRepel = 0;
      }
      currentRepel += (targetRepel - currentRepel) * (1 - Math.exp(-dt * 6));
      uniforms.uRepel.value = currentRepel;
      uniforms.uMouse.value.lerp(pointerTarget, 1 - Math.exp(-dt * 14));

      if (uniforms.uBurst.value > 0) {
        uniforms.uBurstR.value += dt * Math.max(halfViewW, halfViewH) * 1.3;
        uniforms.uBurst.value = Math.max(0, uniforms.uBurst.value - dt * 0.9);
      }
    };

    const io = new IntersectionObserver(([entry]) => {
      isVisible = entry.isIntersecting;
      if (isVisible) startLoop();
      else stopLoop();
    });

    const ro = new ResizeObserver(() => {
      resize();
      if (isReady) {
        step(0);
        renderFrame();
      }
    });

    const onContextLost = (e) => {
      e.preventDefault();
      stopLoop();
      setFallback();
    };

    const onVisibilityChange = () => {
      if (document.hidden) stopLoop();
      else startLoop();
    };

    renderer.domElement.addEventListener("webglcontextlost", onContextLost);
    document.addEventListener("visibilitychange", onVisibilityChange);

    const init = () => {
      if (disposed) return;
      delete shapeCache.text;
      const startPos = getShapeData(shapeList[0]).pos;
      fromAttr.array.set(startPos);
      toAttr.array.set(startPos);
      fromAttr.needsUpdate = true;
      toAttr.needsUpdate = true;
      uniforms.uWFrom.value = uniforms.uWTo.value = shapeList[0] === "wave" ? 1 : 0;

      resize();
      isReady = true;
      notifyShape(0);

      if (reducedMotion) {
        step(0);
        renderFrame();
      } else {
        const arr = fromAttr.array;
        for (let i = 0; i < particleCount; i++) {
          const rad = 1.6 + hashRand(i, 21) * 1.4;
          const ang = hashRand(i, 22) * Math.PI * 2;
          const zOff = (hashRand(i, 23) - 0.5) * 2;
          arr.set([Math.cos(ang) * rad, Math.sin(ang) * rad * 0.6, zOff], i * 3);
        }
        fromAttr.needsUpdate = true;
        uniforms.uSFrom.value = getFitScale(shapeList[0]);
        mixProgress = 0;
        step(0);
        renderFrame();
      }

      io.observe(root);
      ro.observe(stage);
      if (mode === "scroll") {
        window.addEventListener("scroll", onScroll, { passive: true });
        onScroll();
      }
      if (!reducedMotion) {
        root.addEventListener("pointermove", onPointerMove, { passive: true });
        root.addEventListener("pointerleave", onPointerLeave);
      }
      root.addEventListener("pointerdown", onPointerDown);
      startLoop();
    };

    if (document.fonts?.ready) {
      document.fonts.ready.then(init, init);
    } else {
      init();
    }

    return () => {
      disposed = true;
      selectShapeRef.current = () => {};
      stopLoop();
      io.disconnect();
      ro.disconnect();
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      renderer.domElement.removeEventListener("webglcontextlost", onContextLost);
      root.removeEventListener("pointermove", onPointerMove);
      root.removeEventListener("pointerleave", onPointerLeave);
      root.removeEventListener("pointerdown", onPointerDown);
      geometry.dispose();
      material.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
    };
  }, [shapeKey, word, mode, interval, intervalsKey, count, paletteKey, useLightSurface, size, drift, repel, lift]);

  const shapeLabels = shapes.map(
    (s, i) => labels?.[i] ?? (s === "text" ? word : s[0].toUpperCase() + s.slice(1))
  );

  const rootStyle = {
    "--pmo-a": palette[0],
    "--pmo-b": palette[1],
    "--pmo-c": palette[2],
    ...style,
  };

  return (
    <div ref={rootRef} className={`pmo ${className}`} style={rootStyle}>
      <div ref={stageRef} className="pmo-stage" aria-hidden="true" />
      <div className="pmo-fallback" aria-hidden="true">
        <span>{word}</span>
      </div>
      {children && <div className="pmo-content">{children}</div>}
      {controls && (
        <div
          className={`pmo-controls pmo-controls--${controlsPlacement}`}
          role="group"
          aria-label="Particle shape"
        >
          {shapeLabels.map((lbl, idx) => (
            <button
              key={lbl}
              type="button"
              aria-pressed={activeIdx === idx}
              onClick={(e) => {
                e.stopPropagation();
                selectShapeRef.current(idx);
              }}
            >
              {lbl}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export default ParticleMorph;

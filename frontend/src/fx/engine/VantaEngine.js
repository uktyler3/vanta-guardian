import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { vanta } from '../vantaStore';
import { AURA_FRAG, BEAM_FRAG, BG_FRAG, BG_VERT, PARTICLE_FRAG, PARTICLE_VERT, PLATE_FRAG, RING_FRAG, SIMPLE_VERT } from './shaders';
import { GuardianRelief, PROFILE } from './GuardianRelief';
import { createGuardian } from './GuardianModel';

const STATE_ENERGY = { idle: 0.22, listening: 0.6, thinking: 0.85, speaking: 0.7, executing: 1.0 };
const LAYOUT = {
  home: { yaw: 0, beam: 1, rings: 1, side: 0, plate: 1, edge: [0.9, 0.9] },
  chat: { yaw: 0, beam: 0, rings: 0, side: 1, plate: 0, edge: [1.15, 0.55] },
  compact: { yaw: 0, beam: 0, rings: 0.85, side: 0, plate: 0.55, edge: [0.7, 0.7] },
};
const FOV = 30;
const DIST = 10;
const additive = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide };
const ASSETS = `${process.env.PUBLIC_URL || ''}/assets`;

export class VantaEngine {
  constructor(canvas, q, onSlow) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: q.aa, alpha: false, powerPreference: 'high-performance' });
    this.renderer.setClearColor(0x000000, 1);
    this.renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
    this.q = { ...q, aniso: this.renderer.capabilities.getMaxAnisotropy() };
    this.onSlow = onSlow;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 100);
    this.camera.position.set(0, 0, DIST);
    Object.assign(this, { t: 0, energy: 0.22, level: 0, flash: 0, opacity: 0, yaw: 0, beamK: 1, ringK: 1, sideK: 0, plateK: 1, frame: 0 });
    this.edgeK = new THREE.Vector2(0.9, 0.9);
    this.rigPos = new THREE.Vector3();
    this.rigScale = 1;
    this.placed = false;
    this.buildBackground();
    this.buildParticles();
    this.buildRig();
    if (this.q.bloom) {
      this.composer = new EffectComposer(this.renderer);
      this.composer.addPass(new RenderPass(this.scene, this.camera));
      this.bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.6, 0.5, 0.7);
      this.composer.addPass(this.bloom);
      this.composer.addPass(new OutputPass());
    }
    this.resize();
    this.onResize = () => this.resize();
    this.onPointer = (e) => {
      const p = vanta.get().pointer;
      p.x = (e.clientX / window.innerWidth) * 2 - 1;
      p.y = -((e.clientY / window.innerHeight) * 2 - 1);
    };
    window.addEventListener('resize', this.onResize);
    window.addEventListener('pointermove', this.onPointer, { passive: true });
    this.last = performance.now();
    this.fps = { frames: 0, time: 0, slow: 0 };
    this.loop = this.loop.bind(this);
    this.raf = requestAnimationFrame(this.loop);
  }

  buildBackground() {
    const loader = new THREE.TextureLoader();
    const smoke = loader.load(`${ASSETS}/fx/smoke.webp`);
    const edge = loader.load(`${ASSETS}/fx/edge_plate.webp`);
    edge.wrapT = THREE.MirroredRepeatWrapping;
    smoke.wrapS = THREE.MirroredRepeatWrapping;
    smoke.wrapT = THREE.MirroredRepeatWrapping;
    const mat = new THREE.ShaderMaterial({
      vertexShader: BG_VERT,
      fragmentShader: BG_FRAG.replace(/OCTAVES/g, String(this.q.octaves)),
      uniforms: { uSmoke: { value: smoke }, uEdge: { value: edge }, uCol: { value: new THREE.Vector4(0, 1, 0, 1) },
        uEdgeK: { value: this.edgeK }, uTime: { value: 0 }, uEnergy: { value: 0 }, uFlash: { value: 0 }, uLevel: { value: 0 },
        uRes: { value: new THREE.Vector2(1, 1) }, uFocus: { value: new THREE.Vector2(0.5, 0.65) } },
      depthTest: false, depthWrite: false,
    });
    this.bg = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat);
    this.bg.frustumCulled = false;
    this.bg.renderOrder = -10;
    this.scene.add(this.bg);
  }

  buildParticles() {
    const n = this.q.particles;
    const seeds = new Float32Array(n * 3).map(() => Math.random());
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    geo.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 3));
    const mat = new THREE.ShaderMaterial({
      vertexShader: PARTICLE_VERT, fragmentShader: PARTICLE_FRAG, ...additive,
      uniforms: { uTime: { value: 0 }, uEnergy: { value: 0 }, uSize: { value: 5 }, uPR: { value: 1 },
        uArea: { value: new THREE.Vector2(10, 10) } },
    });
    this.particles = new THREE.Points(geo, mat);
    this.particles.frustumCulled = false;
    this.particles.renderOrder = 1;
    this.scene.add(this.particles);
  }

  ring({ size, radius, width, seg = 0, ticks = 0, speed, colA, colB }) {
    const mat = new THREE.ShaderMaterial({
      vertexShader: SIMPLE_VERT, fragmentShader: RING_FRAG, ...additive,
      uniforms: { uTime: { value: 0 }, uEnergy: { value: 0 }, uLevel: { value: 0 }, uOpacity: { value: 1 },
        uRadius: { value: radius }, uWidth: { value: width }, uSeg: { value: seg }, uTicks: { value: ticks },
        uSpeed: { value: speed }, uColA: { value: new THREE.Color(colA) }, uColB: { value: new THREE.Color(colB) } },
    });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), mat);
    m.renderOrder = 3;
    return m;
  }

  buildRig() {
    this.rig = new THREE.Group();
    this.guardian = createGuardian(this.q, GuardianRelief);
    const auraMat = new THREE.ShaderMaterial({ vertexShader: SIMPLE_VERT, fragmentShader: AURA_FRAG, ...additive,
      uniforms: { uTime: { value: 0 }, uEnergy: { value: 0 }, uLevel: { value: 0 }, uOpacity: { value: 1 } } });
    this.aura = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.9), auraMat);
    this.aura.position.z = -0.35;
    this.aura.renderOrder = 0;
    this.halo = this.ring({ size: 1.5, radius: 0.84, width: 0.006, ticks: 90, speed: 0.12, colA: 0x9b4dff, colB: 0x2f8bff });
    this.halo.position.set(0, 0.05, -0.25);
    this.inner = this.ring({ size: 1.3, radius: 0.88, width: 0.005, seg: 5, speed: -0.2, colA: 0x4fc3ff, colB: 0xc77dff });
    this.inner.position.set(0, 0.05, -0.22);
    this.neck = this.ring({ size: 1.25, radius: 0.82, width: 0.009, seg: 3, speed: 0.3, colA: 0x2f8bff, colB: 0xb05cff });
    this.neck.position.set(0, -0.36, 0.02);
    this.neck.rotation.x = -Math.PI / 2 + 0.3;
    this.orbit = this.ring({ size: 1.6, radius: 0.9, width: 0.004, speed: 0.4, colA: 0xc77dff, colB: 0x4fc3ff });
    const beamMat = new THREE.ShaderMaterial({ vertexShader: SIMPLE_VERT, fragmentShader: BEAM_FRAG, ...additive,
      uniforms: { uTime: { value: 0 }, uEnergy: { value: 0 }, uOpacity: { value: 1 } } });
    this.beam = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.24, 0.5, 40, 1, true), beamMat);
    this.beam.position.y = -0.62;
    this.beam.renderOrder = 1;
    this.rings = [this.halo, this.inner, this.neck, this.orbit];
    const plateTex = new THREE.TextureLoader().load(`${ASSETS}/fx/aura_plate.webp`);
    this.plate = new THREE.Mesh(new THREE.PlaneGeometry(1.75, 1.75), new THREE.ShaderMaterial({
      vertexShader: SIMPLE_VERT, fragmentShader: PLATE_FRAG.replace(/OCTAVES/g, '2'), ...additive,
      uniforms: { uTex: { value: plateTex }, uTime: { value: 0 }, uEnergy: { value: 0 }, uOpacity: { value: 1 }, uFlash: { value: 0 }, uLevel: { value: 0 } },
    }));
    this.plate.position.set(0, 0.06, -0.45);
    this.plate.renderOrder = 0;
    this.side = new GuardianRelief(this.q, PROFILE);
    this.echo = new GuardianRelief(this.q, PROFILE);
    this.echoHolder = new THREE.Group();
    this.echoHolder.position.set(-0.1, -1.85, -0.3);
    this.echoHolder.scale.setScalar(0.72);
    this.echoHolder.add(this.echo.group);
    this.rig.add(this.plate, this.aura, ...this.rings, this.beam, this.guardian.group, this.side.group, this.echoHolder);
    this.scene.add(this.rig);
  }

  resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const pr = Math.min(window.devicePixelRatio || 1, this.q.dpr);
    this.renderer.setPixelRatio(pr);
    this.renderer.setSize(w, h, false);
    if (this.composer) {
      this.composer.setPixelRatio(pr);
      this.composer.setSize(w, h);
      this.bloom.resolution.set(w * 0.5, h * 0.5);
    }
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.viewH = 2 * DIST * Math.tan(THREE.MathUtils.degToRad(FOV / 2));
    this.viewW = this.viewH * this.camera.aspect;
    this.bg.material.uniforms.uRes.value.set(w * pr, h * pr);
    this.particles.material.uniforms.uArea.value.set(this.viewW * 1.1, this.viewH * 1.2);
    this.particles.material.uniforms.uPR.value = pr;
  }

  place(dt, s) {
    const el = s.anchor;
    if (!el || !el.isConnected) return false;
    const r = el.getBoundingClientRect();
    if (r.height < 4) return false;
    const wpp = this.viewH / window.innerHeight;
    const tx = (r.left + r.width / 2 - window.innerWidth / 2) * wpp;
    const ty = -(r.top + r.height / 2 - window.innerHeight / 2) * wpp;
    const sc = r.height * wpp;
    const a = this.placed ? Math.min(1, dt * 5) : 1;
    this.rigPos.x += (tx - this.rigPos.x) * a;
    this.rigPos.y += (ty - this.rigPos.y) * a;
    this.rigScale += (sc - this.rigScale) * a;
    this.placed = true;
    return true;
  }

  animateRings(t, dt, s) {
    const spin = dt * (0.15 + this.energy * 1.1) * (s.reducedMotion ? 0.2 : 1);
    this.halo.rotation.z += spin * 0.6;
    this.inner.rotation.z -= spin;
    this.neck.rotation.z -= spin * 1.4;
    this.orbit.rotation.set(1.25 + Math.sin(t * 0.3) * 0.25, Math.sin(t * 0.21) * 0.6, this.orbit.rotation.z + spin * 0.8);
    this.aura.lookAt(this.camera.position);
    const k = this.opacity * this.ringK;
    for (const r of this.rings) {
      const u = r.material.uniforms;
      u.uTime.value = t; u.uEnergy.value = this.energy; u.uLevel.value = this.level; u.uOpacity.value = k;
    }
    for (const [m, o] of [[this.aura, this.opacity], [this.beam, this.opacity * this.beamK]]) {
      const u = m.material.uniforms;
      u.uTime.value = t; u.uEnergy.value = this.energy; u.uOpacity.value = o;
      if (u.uLevel) u.uLevel.value = this.level;
    }
  }

  loop(now) {
    this.raf = requestAnimationFrame(this.loop);
    if (document.hidden) { this.last = now; return; }
    const real = Math.min((now - this.last) / 1000, 0.1);
    const dt = Math.min(real, 0.05);
    this.last = now;
    const s = vanta.get();
    this.t += dt * (s.reducedMotion ? 0.2 : 1);
    const t = this.t;
    const target = STATE_ENERGY[s.state] ?? 0.22;
    this.energy += (target - this.energy) * Math.min(1, dt * (target > this.energy ? 2.5 : 0.55));
    s.energy = this.energy;
    this.level += (s.level - this.level) * Math.min(1, dt * 12);
    this.flash = Math.max(this.flash * Math.pow(0.015, dt), s.flash);
    s.flash = 0;

    const lay = LAYOUT[s.layout] || LAYOUT.compact;
    const visible = this.place(dt, s);
    const k = Math.min(1, dt * 3);
    this.opacity += ((visible ? 1 : 0) - this.opacity) * Math.min(1, dt * 4);
    this.yaw += (lay.yaw - this.yaw) * k;
    this.beamK += (lay.beam - this.beamK) * k;
    this.ringK += (lay.rings - this.ringK) * k;
    this.sideK += (lay.side - this.sideK) * k;
    this.plateK += (lay.plate - this.plateK) * k;
    this.edgeK.x += (lay.edge[0] - this.edgeK.x) * k;
    this.edgeK.y += (lay.edge[1] - this.edgeK.y) * k;
    const colEl = document.getElementById('vanta-column');
    if (colEl) {
      const cr = colEl.getBoundingClientRect();
      this.bg.material.uniforms.uCol.value.set(cr.left / window.innerWidth, cr.right / window.innerWidth, 0, 1);
    }
    this.rig.position.copy(this.rigPos);
    this.rig.scale.setScalar(this.rigScale);
    this.rig.visible = this.opacity > 0.01;

    const gs = { state: s.state, energy: this.energy, level: this.level, pointer: s.pointer, yaw: this.yaw, flash: this.flash };
    this.guardian.update(t, dt, { ...gs, opacity: this.opacity * (1 - this.sideK) });
    this.side.update(t, dt, { ...gs, yaw: 0, opacity: this.opacity * this.sideK });
    this.echo.update(t + 4.1, dt, { ...gs, yaw: 0, opacity: this.opacity * this.sideK * 0.6 });
    const pl = this.plate.material.uniforms;
    pl.uTime.value = t; pl.uEnergy.value = this.energy; pl.uFlash.value = this.flash; pl.uLevel.value = this.level;
    pl.uOpacity.value = this.opacity * this.plateK;
    this.plate.visible = pl.uOpacity.value > 0.01;
    this.animateRings(t, dt, s);
    const bu = this.bg.material.uniforms;
    bu.uTime.value = t; bu.uEnergy.value = this.energy; bu.uFlash.value = this.flash; bu.uLevel.value = this.level;
    if (visible) bu.uFocus.value.set(this.rigPos.x / this.viewW + 0.5, this.rigPos.y / this.viewH + 0.5);
    const pu = this.particles.material.uniforms;
    pu.uTime.value = t; pu.uEnergy.value = this.energy;
    if (this.bloom) this.bloom.strength = 0.5 + this.energy * 0.45 + this.flash * 0.3;

    if (++this.frame % 4 === 0) document.documentElement.style.setProperty('--vx-energy', this.energy.toFixed(2));
    if (this.composer) this.composer.render(); else this.renderer.render(this.scene, this.camera);
    this.trackFps(real);
  }

  trackFps(real) {
    const f = this.fps;
    f.frames += 1;
    f.time += real;
    if (f.time < 2) return;
    const fps = f.frames / f.time;
    f.frames = 0;
    f.time = 0;
    f.slow = fps < 38 ? f.slow + 1 : 0;
    if (f.slow >= 2 && this.onSlow) { f.slow = 0; this.onSlow(fps); }
  }

  dispose() {
    cancelAnimationFrame(this.raf);
    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('pointermove', this.onPointer);
    this.guardian.dispose();
    this.side.dispose();
    this.echo.dispose();
    this.bg.material.uniforms.uSmoke.value.dispose();
    this.scene.traverse((o) => { if (o.isMesh || o.isPoints) { o.geometry.dispose(); o.material.dispose(); } });
    this.composer?.dispose();
    this.renderer.dispose();
  }
}

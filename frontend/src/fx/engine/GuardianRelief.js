import * as THREE from 'three';
import { GUARDIAN_FRAG, GUARDIAN_VERT } from './shaders';
import { GuardianMotion } from './guardianMotion';

const BASE = `${process.env.PUBLIC_URL || ''}/assets/guardian`;
export const HEAD = { name: 'head', w: 1040, h: 1520 };
export const PROFILE = { name: 'profile', w: 580, h: 880 };

// 2.5D relief guardian built from the reference artwork + depth map. Interface: group, update(), dispose().
export class GuardianRelief {
  constructor(q, asset = HEAD) {
    this.group = new THREE.Group();
    this.motion = new GuardianMotion();
    const loader = new THREE.TextureLoader();
    const tex = (f) => {
      const t = loader.load(`${BASE}/${f}`);
      t.minFilter = THREE.LinearMipmapLinearFilter;
      t.anisotropy = q.aniso || 4;
      return t;
    };
    this.uniforms = {
      uColor: { value: tex(`${asset.name}_color.webp`) },
      uDepth: { value: tex(`${asset.name}_depth.png`) },
      uMasks: { value: tex(`${asset.name}_masks.png`) },
      uDepthScale: { value: 0.24 },
      uNormalStrength: { value: 9.0 },
      uTexel: { value: new THREE.Vector2(2 / asset.w, 2 / asset.h) },
      uCTexel: { value: new THREE.Vector2(1 / asset.w, 1 / asset.h) },
      uTime: { value: 0 }, uEnergy: { value: 0 }, uEye: { value: 0.5 }, uLevel: { value: 0 },
      uOpacity: { value: 1 }, uFlash: { value: 0 }, uLight: { value: new THREE.Vector3(0.4, 0.5, 1) },
    };
    const geo = new THREE.PlaneGeometry(asset.w / asset.h, 1, q.seg[0], q.seg[1]);
    const mat = new THREE.ShaderMaterial({
      uniforms: this.uniforms, vertexShader: GUARDIAN_VERT,
      fragmentShader: GUARDIAN_FRAG.replace(/OCTAVES/g, '3'),
      transparent: true, depthWrite: true,
    });
    this.mesh = new THREE.Mesh(geo, mat);
    this.mesh.renderOrder = 2;
    this.group.add(this.mesh);
    this._q = new THREE.Quaternion();
    this._l = new THREE.Vector3();
  }

  update(t, dt, s) {
    this.motion.step(t, dt, s);
    this.motion.apply(this.group, t);
    this.group.visible = s.opacity > 0.01;
    const u = this.uniforms;
    u.uTime.value = t;
    u.uEnergy.value = s.energy;
    u.uLevel.value = s.level;
    u.uEye.value = this.motion.eye;
    u.uOpacity.value = s.opacity;
    u.uFlash.value = s.flash;
    this._l.set(Math.sin(t * 0.4) * 0.9, 0.45 + Math.sin(t * 0.3) * 0.35, 1).normalize();
    this._q.copy(this.group.quaternion).invert();
    u.uLight.value.copy(this._l.applyQuaternion(this._q));
  }

  dispose() {
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
    ['uColor', 'uDepth', 'uMasks'].forEach((k) => this.uniforms[k].value.dispose());
  }
}

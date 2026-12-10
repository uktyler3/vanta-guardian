import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { GuardianMotion } from './guardianMotion';

// Drop-in replacement for GuardianRelief once a full 3D head (.glb) exists.
// Materials whose name contains "eye" or "glow" are driven by the guardian state.
export class GuardianModel {
  constructor(url) {
    this.group = new THREE.Group();
    this.motion = new GuardianMotion();
    this.glow = [];
    this.scene = new THREE.Scene();
    this.light = new THREE.PointLight(0xa070ff, 2, 10);
    this.light.position.set(1, 1, 2);
    this.group.add(this.light, new THREE.AmbientLight(0x4030a0, 0.6));
    new GLTFLoader().load(url, (gltf) => {
      const obj = gltf.scene;
      const box = new THREE.Box3().setFromObject(obj);
      const size = box.getSize(new THREE.Vector3());
      obj.position.sub(box.getCenter(new THREE.Vector3()));
      obj.scale.setScalar(1 / size.y);
      obj.traverse((o) => {
        if (o.isMesh && /eye|glow/i.test(o.material?.name || '')) this.glow.push(o.material);
      });
      this.group.add(obj);
    });
  }

  update(t, dt, s) {
    this.motion.step(t, dt, s);
    this.motion.apply(this.group, t);
    this.glow.forEach((m) => { m.emissiveIntensity = this.motion.eye * 3; });
    this.light.position.x = Math.sin(t * 0.4) * 1.5;
  }

  dispose() {
    this.group.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } });
  }
}

export function createGuardian(q, Relief) {
  const url = process.env.REACT_APP_GUARDIAN_MODEL_URL;
  return url ? new GuardianModel(url) : new Relief(q);
}

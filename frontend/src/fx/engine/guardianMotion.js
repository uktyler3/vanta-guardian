// Shared head motion for any guardian implementation (relief or GLB): idle, listening, thinking, speaking, executing.
export class GuardianMotion {
  constructor() {
    this.rot = { x: 0, y: 0, z: 0 };
    this.lean = 0;
    this.eye = 0.5;
  }

  step(t, dt, s) {
    let yaw = s.yaw + Math.sin(t * 0.37) * 0.12 + Math.sin(t * 0.11 + 1.3) * 0.06 + s.pointer.x * 0.12;
    let pitch = Math.sin(t * 0.29) * 0.05 - s.pointer.y * 0.06;
    let roll = Math.sin(t * 0.23) * 0.03;
    let lean = 0;
    if (s.state === 'listening') { pitch -= 0.07; yaw *= 0.6; lean = 0.06; }
    if (s.state === 'thinking') { roll += Math.sin(t * 2.1) * 0.04; pitch += 0.05; yaw += Math.sin(t * 1.7) * 0.05; }
    if (s.state === 'speaking') { pitch += s.level * 0.14 + Math.sin(t * 5.2) * 0.012; }
    if (s.state === 'executing') { yaw = s.yaw + (yaw - s.yaw) * 0.35; pitch *= 0.35; lean = 0.03; }
    const a = Math.min(1, dt * 3);
    this.rot.x += (pitch - this.rot.x) * a;
    this.rot.y += (yaw - this.rot.y) * a;
    this.rot.z += (roll - this.rot.z) * a;
    this.lean += (lean - this.lean) * a;
    let eye = 0.45 + s.energy * 0.55 + s.level * 1.4;
    if (s.state === 'thinking') eye += Math.sin(t * 9) * 0.15;
    if (Math.random() < 0.01) eye += 0.25;
    this.eye += (eye - this.eye) * Math.min(1, dt * 10);
  }

  apply(group, t) {
    group.rotation.set(this.rot.x, this.rot.y, this.rot.z);
    group.position.set(0, Math.sin(t * 0.9) * 0.008, this.lean);
    group.scale.setScalar(1 + Math.sin(t * 1.15) * 0.006);
  }
}

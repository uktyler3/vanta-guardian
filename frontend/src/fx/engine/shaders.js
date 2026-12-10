export const NOISE = /* glsl */ `
float hash(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p+45.32); return fract(p.x*p.y); }
float vnoise(vec2 p){
  vec2 i = floor(p), f = fract(p);
  float a = hash(i), b = hash(i+vec2(1.,0.)), c = hash(i+vec2(0.,1.)), d = hash(i+vec2(1.,1.));
  vec2 u = f*f*(3.-2.*f);
  return mix(a,b,u.x) + (c-a)*u.y*(1.-u.x) + (d-b)*u.x*u.y;
}
float fbm(vec2 p){
  float v = 0., a = 0.5;
  for(int i=0;i<OCTAVES;i++){ v += a*vnoise(p); p = p*2.03 + vec2(1.7,9.2); a *= 0.5; }
  return v;
}
`;

export const BG_VERT = /* glsl */ `
varying vec2 vUv;
void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

export const BG_FRAG = /* glsl */ `
precision highp float;
uniform float uTime, uEnergy, uFlash, uLevel;
uniform vec2 uRes, uFocus;
varying vec2 vUv;
${NOISE}
void main(){
  vec2 uv = vUv;
  vec2 p = (uv - 0.5) * vec2(uRes.x/uRes.y, 1.0);
  float t = uTime * (0.6 + uEnergy*0.9);
  vec2 q = vec2(fbm(p*1.6 + vec2(0.0, t*0.05)), fbm(p*1.6 + vec2(5.2, -t*0.04)));
  float n = fbm(p*2.2 + q*1.8 + vec2(t*0.03, t*0.06));
  float n2 = fbm(p*3.1 - q*1.2 + vec2(-t*0.05, t*0.02) + 11.0);
  vec3 purple = vec3(0.50, 0.10, 1.00);
  vec3 blue = vec3(0.10, 0.42, 1.00);
  vec3 smoke = mix(purple, blue, smoothstep(0.35, 0.75, n2));
  float edge = smoothstep(0.25, 0.95, abs(uv.x-0.5)*2.0);
  float dens = pow(smoothstep(0.40, 0.92, n), 2.0);
  vec3 col = smoke * dens * (0.12 + edge*1.25) * (0.6 + uEnergy*0.9);
  vec2 fd = (uv - uFocus) * vec2(uRes.x/uRes.y, 1.0);
  float focus = exp(-dot(fd,fd)*7.0);
  col += mix(purple, blue, 0.35) * focus * (0.12 + uEnergy*0.3 + uLevel*0.5);
  col += vec3(0.45, 0.35, 1.0) * uFlash * 0.22 * (0.4 + dens);
  float vig = smoothstep(1.25, 0.25, length((uv-0.5)*vec2(1.0, 0.9)));
  col *= 0.35 + 0.65*vig;
  gl_FragColor = vec4(col, 1.0);
}
`;

export const PARTICLE_VERT = /* glsl */ `
attribute vec3 aSeed;
uniform float uTime, uEnergy, uSize, uPR;
uniform vec2 uArea;
varying float vA; varying float vHue;
void main(){
  float speed = 0.06 + aSeed.y*0.18;
  vec3 p;
  p.x = (aSeed.x-0.5)*uArea.x + sin(uTime*0.35 + aSeed.z*20.0)*0.18;
  p.y = mod(aSeed.y*uArea.y + uTime*speed*(1.0+uEnergy*2.5), uArea.y) - uArea.y*0.5;
  p.z = (aSeed.z-0.5)*3.5;
  vec4 mv = modelViewMatrix*vec4(p,1.0);
  gl_Position = projectionMatrix*mv;
  float tw = 0.5+0.5*sin(uTime*3.0 + aSeed.x*60.0);
  vA = tw*(0.3+uEnergy*0.7);
  vHue = aSeed.z;
  gl_PointSize = uSize*uPR*(0.5+aSeed.x)*(10.0/-mv.z)*(0.8+uEnergy*0.7);
}
`;

export const PARTICLE_FRAG = /* glsl */ `
precision mediump float;
varying float vA; varying float vHue;
void main(){
  float d = length(gl_PointCoord-0.5);
  float a = smoothstep(0.5, 0.0, d);
  vec3 c = mix(vec3(0.72,0.35,1.0), vec3(0.35,0.75,1.0), vHue);
  gl_FragColor = vec4(c*a*vA*1.4, a*vA);
}
`;

export const SIMPLE_VERT = /* glsl */ `
varying vec2 vUv;
void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }
`;

export const RING_FRAG = /* glsl */ `
precision mediump float;
uniform float uTime, uEnergy, uSpeed, uDash, uOpacity, uLevel;
uniform vec3 uColA, uColB;
varying vec2 vUv;
void main(){
  float a = vUv.x;
  float flow = fract(a*uDash - uTime*uSpeed);
  float headA = pow(flow, 10.0)*2.2;
  float flow2 = fract(a*uDash*0.5 + uTime*uSpeed*0.7);
  float headB = pow(flow2, 14.0)*1.4;
  float base = 0.22 + 0.18*sin(a*6.2831*3.0 + uTime*1.3);
  float core = 1.0 - abs(vUv.y-0.5)*2.0;
  vec3 col = mix(uColA, uColB, 0.5+0.5*sin(a*6.2831 + uTime*0.6));
  float i = (base + headA + headB) * (0.45 + uEnergy*1.3 + uLevel*0.8) * (0.6+core*0.6) * uOpacity;
  gl_FragColor = vec4(col*i, i);
}
`;

export const AURA_FRAG = /* glsl */ `
precision mediump float;
uniform float uTime, uEnergy, uLevel, uOpacity;
varying vec2 vUv;
void main(){
  vec2 p = vUv-0.5;
  float r = length(p*vec2(1.0,0.85));
  float g = exp(-r*r*14.0);
  float ring = exp(-pow((r-0.36)*22.0, 2.0)) * (0.5+0.5*sin(atan(p.y,p.x)*6.0 + uTime*2.0));
  vec3 col = mix(vec3(0.55,0.12,1.0), vec3(0.12,0.45,1.0), 0.5+0.5*sin(uTime*0.7));
  float i = (g*(0.35+uEnergy*0.6+uLevel*1.2) + ring*0.25*uEnergy) * uOpacity;
  gl_FragColor = vec4(col*i, i);
}
`;

export const BEAM_FRAG = /* glsl */ `
precision mediump float;
uniform float uTime, uEnergy, uOpacity;
varying vec2 vUv;
void main(){
  float v = vUv.y;
  float lines = 0.5+0.5*sin(v*90.0 - uTime*8.0);
  float side = pow(sin(vUv.x*3.14159*2.0)*0.5+0.5, 3.0);
  float fade = smoothstep(0.0, 0.5, v) * smoothstep(1.0, 0.75, v);
  vec3 col = mix(vec3(0.15,0.45,1.0), vec3(0.6,0.25,1.0), v);
  float i = (0.25 + lines*0.5) * (0.4+side*0.6) * fade * (0.45+uEnergy) * uOpacity;
  gl_FragColor = vec4(col*i, i);
}
`;

export const GUARDIAN_VERT = /* glsl */ `
uniform sampler2D uDepth;
uniform float uDepthScale, uTime, uLevel;
varying vec2 vUv;
void main(){
  vUv = uv;
  float d = texture2D(uDepth, uv).r;
  vec3 p = position;
  float jaw = smoothstep(0.35, 0.0, uv.y) * uLevel * 0.02;
  p.z += d*uDepthScale + d*sin(uTime*1.25)*0.004 + jaw;
  gl_Position = projectionMatrix*modelViewMatrix*vec4(p,1.0);
}
`;

export const GUARDIAN_FRAG = /* glsl */ `
precision highp float;
uniform sampler2D uColor, uDepth, uMasks;
uniform float uTime, uEnergy, uEye, uLevel, uOpacity, uNormalStrength, uFlash;
uniform vec3 uLight;
uniform vec2 uTexel;
varying vec2 vUv;
${NOISE}
void main(){
  vec4 c = texture2D(uColor, vUv);
  if(c.a < 0.03) discard;
  vec3 m = texture2D(uMasks, vUv).rgb;
  float dl = texture2D(uDepth, vUv - vec2(uTexel.x,0.)).r;
  float dr = texture2D(uDepth, vUv + vec2(uTexel.x,0.)).r;
  float dd = texture2D(uDepth, vUv - vec2(0.,uTexel.y)).r;
  float du = texture2D(uDepth, vUv + vec2(0.,uTexel.y)).r;
  float lum = dot(c.rgb, vec3(0.299,0.587,0.114));
  vec3 n = normalize(vec3((dl-dr)*uNormalStrength + dFdx(lum)*-1.5, (dd-du)*uNormalStrength + dFdy(lum)*-1.5, 1.0));
  vec3 L = normalize(uLight);
  float diff = max(dot(n, L), 0.0);
  vec3 H = normalize(L + vec3(0.,0.,1.));
  float spec = pow(max(dot(n,H),0.0), 48.0);
  float rim = pow(1.0 - max(n.z,0.0), 2.0);
  float sweepPos = fract(uTime*0.09)*2.6 - 0.8;
  float sweep = smoothstep(0.07, 0.0, abs(vUv.x*0.7 + vUv.y*0.5 - sweepPos));
  vec3 col = c.rgb*(0.78 + 0.32*diff);
  col += spec*vec3(0.62,0.66,1.0)*(0.35+lum*1.2);
  col += rim*mix(vec3(0.55,0.2,1.0), vec3(0.2,0.5,1.0), vUv.x)*0.45;
  col += sweep*vec3(0.55,0.5,1.0)*0.22*(0.4+lum)*(1.0-m.g);
  float flow = vnoise(vUv*vec2(7.0,16.0) + vec2(0.0, -uTime*2.6));
  float flow2 = vnoise(vUv*vec2(11.0,5.0) + vec2(uTime*1.7, 0.0));
  float current = smoothstep(0.62, 0.92, max(flow, flow2*0.95)) * m.r * (0.25 + uEnergy*1.8);
  col += current * mix(vec3(0.35,0.6,1.0), vec3(0.85,0.35,1.0), flow) * 1.5;
  col += m.r * c.rgb * (uLevel*1.6 + uFlash*0.6);
  col += m.g * vec3(1.0,0.42,1.0) * uEye * 1.5;
  col += m.g * vec3(1.0) * pow(uEye, 3.0) * 0.25;
  col += 0.03*sin(vUv.y*520.0 + uTime*6.0)*uEnergy;
  gl_FragColor = vec4(col, c.a*uOpacity);
}
`;

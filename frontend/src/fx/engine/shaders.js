export const NOISE = /* glsl */ `
float hash(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p+45.32); return fract(p.x*p.y); }
vec2 grad2(vec2 p){ float a = hash(p)*6.28318; return vec2(cos(a), sin(a)); }
float gnoise(vec2 p){
  vec2 i = floor(p), f = fract(p);
  vec2 u = f*f*f*(f*(f*6.0-15.0)+10.0);
  float a = dot(grad2(i), f), b = dot(grad2(i+vec2(1.,0.)), f-vec2(1.,0.));
  float c = dot(grad2(i+vec2(0.,1.)), f-vec2(0.,1.)), d = dot(grad2(i+vec2(1.,1.)), f-vec2(1.,1.));
  return 0.5 + 0.5*1.41*mix(mix(a,b,u.x), mix(c,d,u.x), u.y);
}
float fbm(vec2 p){
  float v = 0., a = 0.5;
  for(int i=0;i<OCTAVES;i++){ v += a*gnoise(p); p = mat2(1.6,1.2,-1.2,1.6)*p + 3.1; a *= 0.5; }
  return v;
}
`;

export const BG_VERT = /* glsl */ `
varying vec2 vUv;
void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

export const BG_FRAG = /* glsl */ `
precision highp float;
uniform sampler2D uSmoke, uEdge;
uniform vec4 uCol;
uniform vec2 uEdgeK;
uniform float uTime, uEnergy, uFlash, uLevel;
uniform vec2 uRes, uFocus;
varying vec2 vUv;
${NOISE}
void main(){
  vec2 uv = vUv;
  float aspect = uRes.x/uRes.y;
  vec2 p = (uv - 0.5) * vec2(aspect, 1.0);
  float t = uTime * (0.7 + uEnergy*1.1);
  vec2 suv = vec2((uv.x-0.5)*aspect/0.67 + 0.5, uv.y);
  vec2 warp = vec2(fbm(p*1.7 + vec2(0.0, t*0.05)), fbm(p*1.7 + vec2(4.3, -t*0.045))) - 0.5;
  vec3 s1 = texture2D(uSmoke, suv*vec2(1.0, 0.96) + vec2(sin(t*0.05)*0.02, -t*0.006) + warp*0.07).rgb;
  vec3 s2 = texture2D(uSmoke, vec2(1.0-suv.x, suv.y)*1.18 + vec2(t*0.004, -t*0.011) - warp*0.11).rgb;
  vec3 s3 = texture2D(uSmoke, suv*0.72 + vec2(0.15, 0.1) + vec2(-t*0.003, t*0.007) + warp*0.16).rgb;
  float edge = smoothstep(0.15, 0.95, abs(uv.x-0.5)*2.0);
  float bottom = smoothstep(0.45, 0.0, uv.y);
  float wisp = pow(smoothstep(0.45, 0.95, fbm(p*2.6 + warp*2.0 + vec2(t*0.03, t*0.05))), 2.0);
  vec3 smoke = s1*0.42 + s2*0.22 + s3*0.14;
  smoke = pow(smoke, vec3(1.25)) * 1.7;
  smoke += mix(vec3(0.5,0.12,1.0), vec3(0.12,0.45,1.0), smoothstep(0.3,0.7,warp.x+0.5)) * wisp * 0.12;
  float mask = 0.1 + edge*0.72 + bottom*0.25;
  vec2 fd = (uv - uFocus) * vec2(aspect, 1.0);
  float focus = exp(-dot(fd,fd)*6.0);
  vec3 col = smoke * mask * (0.45 + uEnergy*0.6 + uFlash*0.6) * (1.0 + focus*0.6);
  col += vec3(0.42,0.16,1.0) * focus * (0.05 + uEnergy*0.12 + uLevel*0.3);
  col += vec3(0.35,0.3,1.0) * uFlash * 0.05;
  float vig = smoothstep(1.3, 0.2, length((uv-0.5)*vec2(1.1, 0.95)));
  col *= 0.3 + 0.7*vig;
  float cw = max(uCol.y - uCol.x, 0.05);
  float ex = (uv.x - (uCol.x - 0.14*cw)) / (0.62*cw);
  float rx = ((uCol.y + 0.14*cw) - uv.x) / (0.62*cw);
  float wl = smoothstep(0.0, 0.12, ex) * smoothstep(1.0, 0.8, ex);
  float wr = smoothstep(0.0, 0.12, rx) * smoothstep(1.0, 0.8, rx);
  vec2 ew = warp*0.025;
  vec3 eL = texture2D(uEdge, vec2(clamp(ex,0.,1.), uv.y*0.92 + 0.04 + sin(t*0.13)*0.03) + ew).rgb * wl;
  vec3 eR = texture2D(uEdge, vec2(clamp(rx,0.,1.), 0.96 - uv.y*0.92 + cos(t*0.11)*0.03) - ew).rgb * wr;
  float flL = 0.35 + 0.65*smoothstep(0.32, 0.78, gnoise(vec2(uv.y*3.5 - t*1.6, t*2.7)));
  float flR = 0.35 + 0.65*smoothstep(0.32, 0.78, gnoise(vec2(uv.y*3.5 + t*1.4, t*2.9 + 5.0)));
  col += (eL*flL*uEdgeK.x + eR*flR*uEdgeK.y) * (0.5 + uEnergy*0.8 + uFlash*0.9);
  gl_FragColor = vec4(col, 1.0);
}
`;

export const PLATE_FRAG = /* glsl */ `
precision highp float;
uniform sampler2D uTex;
uniform float uTime, uEnergy, uOpacity, uFlash, uLevel;
varying vec2 vUv;
${NOISE}
void main(){
  vec2 p = vUv - 0.5;
  float ang = sin(uTime*0.15)*0.03;
  mat2 R = mat2(cos(ang), -sin(ang), sin(ang), cos(ang));
  vec2 w = vec2(gnoise(vUv*4.0 + uTime*0.4), gnoise(vUv*4.0 - uTime*0.35)) - 0.5;
  vec3 a = texture2D(uTex, R*p + 0.5 + w*0.012).rgb;
  vec3 b = texture2D(uTex, vec2(1.0 - vUv.x, vUv.y) + w*0.02).rgb;
  float f1 = 0.5 + 0.5*gnoise(vec2(uTime*7.0, 1.3));
  float f2 = 0.5 + 0.5*gnoise(vec2(uTime*6.0, 7.1));
  float band = 0.55 + 0.45*gnoise(vUv*3.0 + vec2(uTime*2.0, -uTime*1.5));
  vec3 col = (a*f1 + b*f2*0.4) * band * (0.6 + uEnergy*0.9 + uFlash*0.8 + uLevel*0.6);
  col *= smoothstep(0.5, 0.4, max(abs(p.x), abs(p.y))) * uOpacity;
  gl_FragColor = vec4(col, max(col.r, max(col.g, col.b)));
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
  a *= a;
  vec3 c = mix(vec3(0.78,0.45,1.0), vec3(0.45,0.8,1.0), vHue);
  gl_FragColor = vec4(c*a*vA*1.6, a*vA);
}
`;

export const SIMPLE_VERT = /* glsl */ `
varying vec2 vUv;
void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }
`;

// Analytic holographic ring drawn on a quad: perfectly smooth at any resolution.
export const RING_FRAG = /* glsl */ `
precision highp float;
uniform float uTime, uEnergy, uLevel, uOpacity, uRadius, uWidth, uSeg, uSpeed, uTicks;
uniform vec3 uColA, uColB;
varying vec2 vUv;
void main(){
  vec2 p = vUv - 0.5;
  float r = length(p)*2.0;
  float a = atan(p.y, p.x)/6.28318 + 0.5;
  float aa = fwidth(r)*1.2;
  float d = abs(r - uRadius);
  float core = 1.0 - smoothstep(uWidth, uWidth + aa, d);
  float halo = exp(-d*d/(uWidth*uWidth*60.0))*0.55 + exp(-d*d/(uWidth*uWidth*700.0))*0.18;
  float segA = fract(a*uSeg + uTime*uSpeed*0.15);
  float seg = uSeg > 0.0 ? smoothstep(0.0, 0.02, segA)*smoothstep(0.86, 0.8, segA) : 1.0;
  float runner = pow(fract(a - uTime*uSpeed), 14.0)*2.5 + pow(fract(a*2.0 + uTime*uSpeed*0.6), 20.0)*1.4;
  float td = abs(r - (uRadius + uWidth*7.0));
  float tick = uTicks > 0.0 ? (1.0 - smoothstep(uWidth*0.6, uWidth*0.6 + aa, td)) * step(0.55, fract(a*uTicks)) : 0.0;
  vec3 col = mix(uColA, uColB, 0.5 + 0.5*sin(a*6.28318*2.0 + uTime*0.8));
  float drive = 0.5 + uEnergy*0.9 + uLevel*0.9;
  float i = (core*seg*(0.9 + runner) + halo*(0.6 + runner*0.6) + tick*0.45) * drive * uOpacity;
  vec3 hot = mix(col, vec3(1.0), core*runner*0.35);
  gl_FragColor = vec4(hot*i, i);
}
`;

export const AURA_FRAG = /* glsl */ `
precision mediump float;
uniform float uTime, uEnergy, uLevel, uOpacity;
varying vec2 vUv;
void main(){
  vec2 p = vUv-0.5;
  float r = length(p*vec2(1.0,0.85));
  float g = exp(-r*r*12.0);
  vec3 col = mix(vec3(0.55,0.12,1.0), vec3(0.12,0.45,1.0), 0.5+0.5*sin(uTime*0.7 + p.x*4.0));
  float i = g*(0.14 + uEnergy*0.3 + uLevel*0.8) * uOpacity;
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
uniform vec2 uTexel, uCTexel;
varying vec2 vUv;
${NOISE}
float lumAt(vec2 uv){ return dot(texture2D(uColor, uv).rgb, vec3(0.299,0.587,0.114)); }
void main(){
  vec4 c = texture2D(uColor, vUv);
  if(c.a < 0.03) discard;
  vec3 m = texture2D(uMasks, vUv).rgb;
  float dl = texture2D(uDepth, vUv - vec2(uTexel.x,0.)).r;
  float dr = texture2D(uDepth, vUv + vec2(uTexel.x,0.)).r;
  float dd = texture2D(uDepth, vUv - vec2(0.,uTexel.y)).r;
  float du = texture2D(uDepth, vUv + vec2(0.,uTexel.y)).r;
  float lx = lumAt(vUv - vec2(uCTexel.x,0.)) - lumAt(vUv + vec2(uCTexel.x,0.));
  float ly = lumAt(vUv - vec2(0.,uCTexel.y)) - lumAt(vUv + vec2(0.,uCTexel.y));
  float lum = dot(c.rgb, vec3(0.299,0.587,0.114));
  vec3 n = normalize(vec3((dl-dr)*uNormalStrength + lx*1.6, (dd-du)*uNormalStrength + ly*1.6, 1.0));
  vec3 L = normalize(uLight);
  float diff = max(dot(n, L), 0.0);
  vec3 H = normalize(L + vec3(0.,0.,1.));
  float spec = pow(max(dot(n,H),0.0), 64.0);
  vec3 R = reflect(vec3(0.,0.,-1.), n);
  vec3 env = mix(vec3(0.04,0.02,0.12), vec3(0.62,0.42,1.0), smoothstep(-0.3, 0.9, R.y));
  env += vec3(0.25,0.55,1.0)*pow(max(R.x,0.0),2.5) + vec3(0.75,0.25,1.0)*pow(max(-R.x,0.0),2.5);
  float fres = pow(1.0 - max(n.z,0.0), 2.5);
  float metal = smoothstep(0.05, 0.45, lum) * (1.0 - m.g);
  float sweepPos = fract(uTime*0.08)*2.8 - 0.9;
  float sweep = smoothstep(0.06, 0.0, abs(vUv.x*0.7 + vUv.y*0.5 - sweepPos));
  vec3 col = c.rgb*(0.72 + 0.32*diff);
  col += env*(0.03 + fres*0.32)*metal;
  col += spec*vec3(0.75,0.78,1.0)*(0.25 + lum*1.0)*metal;
  col += sweep*vec3(0.7,0.62,1.0)*0.3*(0.3+lum)*(1.0-m.g);
  float flow = gnoise(vUv*vec2(8.0,18.0) + vec2(0.0, -uTime*2.6));
  float flow2 = gnoise(vUv*vec2(12.0,6.0) + vec2(uTime*1.8, 0.0));
  float current = smoothstep(0.66, 0.9, max(flow, flow2*0.97)) * m.r * (0.25 + uEnergy*1.9);
  col += current * mix(vec3(0.4,0.65,1.0), vec3(0.9,0.4,1.0), flow) * 1.7;
  col += m.r * c.rgb * (uLevel*1.6 + uFlash*0.7);
  col += m.g * vec3(1.0,0.45,1.0) * uEye * 1.6;
  col += m.g * vec3(1.0) * pow(uEye, 3.0) * 0.3;
  gl_FragColor = vec4(col, c.a*uOpacity);
}
`;

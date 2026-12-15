// ---------------------------------------------------------------------------
// GLSL ES 3.00 shader sources
// ---------------------------------------------------------------------------
const SHADERS = {};

SHADERS.mainVS = `#version 300 es
precision highp float;
layout(location=0) in vec3 aPos;
layout(location=1) in vec3 aNor;
layout(location=2) in vec2 aUV;
layout(location=3) in vec3 aCol;
layout(location=4) in float aTile;
layout(location=5) in float aEmit;
uniform mat4 uVP;
uniform mat4 uModel;
flat out float vTile;
out vec3 vPos; out vec3 vNor; out vec2 vUV; out vec3 vCol; out float vEmit;
void main(){
  vec4 wp = uModel * vec4(aPos, 1.0);
  vPos = wp.xyz;
  vNor = mat3(uModel) * aNor;
  vUV = aUV; vCol = aCol; vTile = aTile; vEmit = aEmit;
  gl_Position = uVP * wp;
}`;

SHADERS.mainFS = `#version 300 es
precision highp float;
precision highp sampler2DShadow;
flat in float vTile;
in vec3 vPos; in vec3 vNor; in vec2 vUV; in vec3 vCol; in float vEmit;
uniform sampler2D uAtlas;
uniform sampler2DShadow uShadow;
uniform sampler2DShadow uShadowDyn;
uniform mat4 uShadowMat;
uniform vec3 uCamPos, uSunDir, uSunCol, uSkyCol, uGndCol, uFogCol;
uniform float uFogDens, uTime, uEmissiveBoost, uClipZ, uBandZ, uShadowOn;
uniform vec3 uBandCol;
uniform vec4 uLPos[4];
uniform vec3 uLCol[4];
out vec4 outColor;
float shadowFactor(vec3 p, vec3 n, float ndl){
  vec4 sc = uShadowMat * vec4(p + n * 0.12, 1.0);
  vec3 proj = sc.xyz / sc.w * 0.5 + 0.5;
  if(proj.x < 0.0 || proj.x > 1.0 || proj.y < 0.0 || proj.y > 1.0 || proj.z > 1.0) return 1.0;
  float bias = 0.0011 + 0.0058 * (1.0 - ndl);
  float texel = 1.0 / 2048.0;
  float s1 = 0.0, s2 = 0.0;
  for(int x=-1;x<=1;x++){
    for(int y=-1;y<=1;y++){
      vec2 off = vec2(float(x), float(y)) * texel * 1.4;
      s1 += texture(uShadow, vec3(proj.xy + off, proj.z - bias));
      s2 += texture(uShadowDyn, vec3(proj.xy + off, proj.z - bias));
    }
  }
  return min(s1, s2) / 9.0;
}
void main(){
  if(vPos.z > uClipZ) discard;
  vec3 N = normalize(vNor);
  if(!gl_FrontFacing) N = -N;
  float tv = floor(vTile + 0.5);
  float colI = mod(tv, 4.0);
  float rowI = floor(tv / 4.0);
  vec2 f = clamp(fract(vUV), 0.012, 0.988);
  vec2 auv = (vec2(colI, rowI) + f) * 0.25;
  vec3 tex = textureGrad(uAtlas, auv, dFdx(vUV) * 0.25, dFdy(vUV) * 0.25).rgb;
  vec3 base = tex * vCol;
  float ndl = max(dot(N, uSunDir), 0.0);
  float sh = mix(1.0, shadowFactor(vPos, N, ndl), uShadowOn);
  vec3 hemi = mix(uGndCol, uSkyCol, N.y * 0.5 + 0.5);
  vec3 lit = base * (hemi + uSunCol * ndl * sh);
  for(int i=0;i<4;i++){
    vec3 d = uLPos[i].xyz - vPos;
    float dist = length(d);
    float rad = uLPos[i].w;
    float att = clamp(1.0 - dist / rad, 0.0, 1.0);
    att *= att;
    float nl = max(dot(N, d / max(dist, 0.001)) * 0.72 + 0.28, 0.0);
    lit += base * uLCol[i] * (nl * att);
  }
  lit += base * vEmit * (1.25 + uEmissiveBoost) + vCol * vEmit * 0.3;
  float bandD = (vPos.z - uBandZ) * 1.15;
  float band = exp(-bandD * bandD);
  lit += uBandCol * band * (0.7 + 0.5 * base);
  float dcam = length(vPos - uCamPos);
  float fog = 1.0 - exp(-max(dcam - 26.0, 0.0) * uFogDens);
  fog = clamp(fog, 0.0, 0.95);
  vec3 col = mix(lit, uFogCol, fog);
  col = col / (1.0 + col * 0.14);
  col = pow(col, vec3(0.95));
  outColor = vec4(col, 1.0);
}`;

SHADERS.shadowVS = `#version 300 es
precision highp float;
layout(location=0) in vec3 aPos;
uniform mat4 uLightVP;
uniform mat4 uModel;
uniform float uClipZ;
void main(){
  vec4 wp = uModel * vec4(aPos, 1.0);
  if(wp.z > uClipZ) gl_Position = vec4(3.0, 3.0, 3.0, 1.0);
  else gl_Position = uLightVP * wp;
}`;

SHADERS.shadowFS = `#version 300 es
precision highp float;
void main(){}`;

SHADERS.skyVS = `#version 300 es
precision highp float;
out vec2 vNdc;
void main(){
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2)) * 2.0 - 1.0;
  vNdc = p;
  gl_Position = vec4(p, 1.0, 1.0);
}`;

SHADERS.skyFS = `#version 300 es
precision highp float;
in vec2 vNdc;
uniform mat4 uInvVP;
uniform vec3 uCamPos, uSunDir, uSunCol;
uniform float uTime, uMood;
out vec4 outColor;
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123); }
float vnoise(vec2 p){
  vec2 i = floor(p), f = fract(p);
  vec2 u = f*f*(3.0-2.0*f);
  return mix(mix(hash(i), hash(i+vec2(1.0,0.0)), u.x), mix(hash(i+vec2(0.0,1.0)), hash(i+vec2(1.0,1.0)), u.x), u.y);
}
float fbm(vec2 p){
  float s = 0.0, a = 0.5;
  for(int i=0;i<5;i++){ s += a * vnoise(p); p = p * 2.03 + vec2(17.3, 9.1); a *= 0.5; }
  return s;
}
void main(){
  vec4 far = uInvVP * vec4(vNdc, 1.0, 1.0);
  vec3 dir = normalize(far.xyz / far.w - uCamPos);
  float y = dir.y;
  vec3 zenith = vec3(0.11, 0.31, 0.68);
  vec3 mid = vec3(0.40, 0.63, 0.88);
  vec3 horizon = vec3(0.98, 0.88, 0.74);
  float t = clamp(y, 0.0, 1.0);
  vec3 sky = mix(horizon, mid, smoothstep(0.0, 0.22, t));
  sky = mix(sky, zenith, smoothstep(0.16, 0.85, t));
  if(y < 0.0){
    vec3 below = mix(horizon, vec3(0.62, 0.76, 0.90), clamp(-y * 2.6, 0.0, 1.0));
    below = mix(below, vec3(0.36, 0.50, 0.70), smoothstep(0.22, 0.9, -y));
    sky = mix(horizon, below, smoothstep(0.0, 0.14, -y));
  }
  float sd = max(dot(dir, uSunDir), 0.0);
  sky += uSunCol * (pow(sd, 900.0) * 3.0 + pow(sd, 40.0) * 0.42 + pow(sd, 5.0) * 0.16);
  if(y > 0.015){
    vec2 p = dir.xz / (dir.y + 0.10);
    float tm = uTime * 0.0045;
    float n = fbm(p * 0.42 + vec2(tm, tm * 0.35));
    float n2 = fbm(p * 1.15 - vec2(tm * 1.4, tm * 0.5) + 4.7);
    float c = smoothstep(0.50, 0.80, n * 0.72 + n2 * 0.38);
    float fade = smoothstep(0.015, 0.20, y);
    float lit = smoothstep(0.35, 0.85, n2);
    vec3 cloudCol = mix(vec3(0.78, 0.82, 0.9), vec3(1.0, 0.96, 0.88), lit);
    cloudCol += uSunCol * 0.12 * pow(sd, 3.0);
    sky = mix(sky, cloudCol, c * fade * 0.82);
  }
  float dth = (hash(gl_FragCoord.xy + fract(uTime)) - 0.5) / 255.0;
  sky += dth;
  outColor = vec4(sky, 1.0);
}`;

SHADERS.cloudVS = `#version 300 es
precision highp float;
layout(location=0) in vec3 aPos;
layout(location=1) in vec3 aNor;
layout(location=2) in vec2 aUV;
layout(location=3) in vec3 aCol;
uniform mat4 uVP;
out vec3 vPos; out vec3 vNor; out vec3 vCol;
void main(){
  vPos = aPos; vNor = aNor; vCol = aCol;
  gl_Position = uVP * vec4(aPos, 1.0);
}`;

SHADERS.cloudFS = `#version 300 es
precision highp float;
in vec3 vPos; in vec3 vNor; in vec3 vCol;
uniform vec3 uCamPos, uSunDir, uFogCol, uCloudLit, uCloudShade;
uniform float uFogDens, uCloudDark, uCloudAlpha;
out vec4 outColor;
void main(){
  vec3 N = normalize(vNor);
  if(!gl_FrontFacing) N = -N;
  vec3 V = normalize(uCamPos - vPos);
  float nv = abs(dot(N, V));
  float ndl = dot(N, uSunDir) * 0.5 + 0.5;
  float h = N.y * 0.5 + 0.5;
  vec3 col = mix(uCloudShade, uCloudLit, clamp(ndl * 0.48 + h * 0.62, 0.0, 1.0));
  col = mix(col, vCol, 0.4);
  col += pow(1.0 - nv, 3.0) * vec3(0.16, 0.16, 0.15) * max(dot(N, uSunDir), 0.0);
  float dcam = length(vPos - uCamPos);
  float fog = clamp(1.0 - exp(-max(dcam - 26.0, 0.0) * uFogDens), 0.0, 0.97);
  col = mix(col, mix(uFogCol, col, 0.35), fog * (1.0 - uCloudDark * 0.45));
  col = col / (1.0 + col * 0.10);
  float alpha = uCloudAlpha * smoothstep(0.04, 0.55, nv);
  outColor = vec4(col, alpha);
}`;

SHADERS.waterVS = `#version 300 es
precision highp float;
layout(location=0) in vec3 aPos;
layout(location=1) in vec3 aNor;
layout(location=2) in vec2 aUV;
uniform mat4 uVP;
out vec3 vPos; out vec2 vUV; out vec3 vNor;
void main(){ vPos = aPos; vUV = aUV; vNor = aNor; gl_Position = uVP * vec4(aPos, 1.0); }`;

SHADERS.waterFS = `#version 300 es
precision highp float;
in vec3 vPos; in vec2 vUV; in vec3 vNor;
uniform vec3 uCamPos, uSunDir, uSunCol, uDeepCol, uShallowCol, uGlowCol;
uniform float uTime, uAlpha, uSparkle, uMode;
out vec4 outColor;
void main(){
  vec2 wp = vPos.xz;
  float t = uTime;
  float warp = sin(wp.x * 0.8 + t * 0.9) * 0.5 + sin(wp.y * 1.1 - t * 0.7) * 0.5;
  float dx = cos(wp.x * 1.5 + warp + t * 1.3) * 0.11 + sin(wp.x * 3.9 - wp.y * 2.4 + t * 2.2) * 0.06;
  float dz = cos(wp.y * 1.9 + warp * 1.3 - t * 1.5) * 0.11 + cos(wp.x * 3.1 + wp.y * 3.3 + t * 1.8) * 0.06;
  vec3 N = normalize(vec3(dx, 1.0, dz));
  vec3 V = normalize(uCamPos - vPos);
  float fres = pow(1.0 - max(dot(N, V), 0.0), 3.0);
  vec3 skyRef = mix(vec3(0.55, 0.74, 0.94), vec3(0.98, 0.92, 0.82), 0.45);
  float r = length(vUV * 2.0 - 1.0);
  float edge = uMode > 0.5 ? smoothstep(0.0, 0.20, vUV.x) * smoothstep(1.0, 0.80, vUV.x) : smoothstep(1.0, 0.80, r);
  float flowT = uMode > 0.5 ? (vUV.y * 10.0 + vUV.x * 2.0) : r * 8.0;
  float flow = 0.5 + 0.5 * sin(warp * 2.2 + flowT - t * 1.4);
  vec3 col = mix(uDeepCol, uShallowCol, flow);
  col = mix(col, skyRef, fres * 0.55);
  float caust = pow(0.5 + 0.5 * sin(wp.x * 4.3 + warp * 3.0 + t * 2.0) * sin(wp.y * 4.1 - warp * 2.2 - t * 1.3), 5.0);
  col += uGlowCol * (caust * 1.4 + 0.32);
  vec3 H = normalize(V + uSunDir);
  float spec = pow(max(dot(N, H), 0.0), 120.0) * uSparkle;
  col += uSunCol * spec * 1.5;
  float ripple = 0.86 + 0.14 * sin(wp.x * 3.0 + wp.y * 2.4 + t * 2.0);
  float alpha = uAlpha * ripple * edge;
  col = col / (1.0 + col * 0.12);
  outColor = vec4(col, alpha);
}`;

SHADERS.fallVS = `#version 300 es
precision highp float;
layout(location=0) in vec3 aPos;
layout(location=1) in vec3 aNor;
layout(location=2) in vec2 aUV;
uniform mat4 uVP;
out vec3 vPos; out vec2 vUV;
void main(){ vPos = aPos; vUV = aUV; gl_Position = uVP * vec4(aPos, 1.0); }`;

SHADERS.fallFS = `#version 300 es
precision highp float;
in vec3 vPos; in vec2 vUV;
uniform vec3 uCamPos, uTint;
uniform float uTime;
out vec4 outColor;
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123); }
float vnoise(vec2 p){
  vec2 i = floor(p), f = fract(p);
  vec2 u = f*f*(3.0-2.0*f);
  return mix(mix(hash(i), hash(i+vec2(1.0,0.0)), u.x), mix(hash(i+vec2(0.0,1.0)), hash(i+vec2(1.0,1.0)), u.x), u.y);
}
float fbm(vec2 p){
  float s = 0.0, a = 0.5;
  for(int i=0;i<4;i++){ s += a * vnoise(p); p = p * 2.02 + vec2(11.3, 5.7); a *= 0.5; }
  return s;
}
void main(){
  float t = uTime;
  vec2 p = vec2(vUV.x * 7.0, vUV.y * 2.2);
  float s1 = fbm(vec2(p.x, p.y - t * 1.35));
  float s2 = fbm(vec2(p.x * 1.9 + 3.0, p.y * 2.0 - t * 2.4));
  float streak = clamp(s1 * 0.72 + s2 * 0.5, 0.0, 1.0);
  float a = smoothstep(0.28, 0.74, streak);
  vec3 col = mix(uTint, vec3(0.96, 0.99, 1.0), a * 0.82);
  col += vec3(0.14, 0.18, 0.22) * pow(streak, 3.0);
  float edge = smoothstep(0.0, 0.22, vUV.x) * smoothstep(1.0, 0.78, vUV.x);
  float fadeBot = smoothstep(1.0, 0.74, vUV.y);
  float fadeTop = smoothstep(0.0, 0.11, vUV.y);
  float alpha = (0.42 + 0.55 * a) * edge * mix(1.0, fadeBot, 0.92) * fadeTop;
  outColor = vec4(col, alpha);
}`;

SHADERS.partVS = `#version 300 es
precision highp float;
layout(location=0) in vec3 aPos;
layout(location=1) in vec4 aCol;
layout(location=2) in float aSize;
layout(location=3) in float aSprite;
uniform mat4 uVP;
uniform float uViewH, uScale;
out vec4 vCol; out float vSprite;
void main(){
  vec4 clip = uVP * vec4(aPos, 1.0);
  gl_Position = clip;
  float d = max(clip.w, 0.1);
  gl_PointSize = clamp(aSize * uScale * uViewH / d, 0.0, 300.0);
  vCol = aCol; vSprite = aSprite;
}`;

SHADERS.partFS = `#version 300 es
precision highp float;
in vec4 vCol; in float vSprite;
uniform sampler2D uSprites;
out vec4 outColor;
void main(){
  float sx = mod(vSprite, 2.0);
  float sy = floor(vSprite / 2.0 + 0.001);
  vec2 cell = gl_PointCoord;
  cell.y = 1.0 - cell.y;
  vec2 uv = (vec2(sx, sy) + cell) * 0.5;
  float a = texture(uSprites, uv).r;
  float alpha = vCol.a * a;
  if(alpha < 0.003) discard;
  outColor = vec4(vCol.rgb, alpha);
}`;

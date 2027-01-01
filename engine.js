/* XOTIC engine: a small WebGL 2 renderer written for this site. No libraries, no downloads.
   journey.js describes each frame as a list of items; this file draws them.
   Sections: 1 math, 2 letter shapes, 3 geometry, 4 shaders, 5 renderer. */
(function(){
"use strict";

/* ====================== 1. MATH ====================== */
const M = {
  create(){ const o = new Float32Array(16); o[0]=o[5]=o[10]=o[15]=1; return o; },
  perspective(o, fovy, aspect, near, far){
    const f = 1/Math.tan(fovy/2), nf = 1/(near-far);
    o.fill(0); o[0]=f/aspect; o[5]=f; o[10]=(far+near)*nf; o[11]=-1; o[14]=2*far*near*nf; return o;
  },
  lookAt(o, e, c, roll){
    let zx=e[0]-c[0], zy=e[1]-c[1], zz=e[2]-c[2], l=Math.hypot(zx,zy,zz)||1; zx/=l; zy/=l; zz/=l;
    const ux=Math.sin(roll), uy=Math.cos(roll);
    let xx=uy*zz, xy=-ux*zz, xz=ux*zy-uy*zx; l=Math.hypot(xx,xy,xz)||1; xx/=l; xy/=l; xz/=l;
    const yx=zy*xz-zz*xy, yy=zz*xx-zx*xz, yz=zx*xy-zy*xx;
    o[0]=xx;o[1]=yx;o[2]=zx;o[3]=0; o[4]=xy;o[5]=yy;o[6]=zy;o[7]=0; o[8]=xz;o[9]=yz;o[10]=zz;o[11]=0;
    o[12]=-(xx*e[0]+xy*e[1]+xz*e[2]); o[13]=-(yx*e[0]+yy*e[1]+yz*e[2]); o[14]=-(zx*e[0]+zy*e[1]+zz*e[2]); o[15]=1;
    return o;
  },
  multiply(o, a, b){
    for (let c=0;c<4;c++) for (let r=0;r<4;r++)
      o[c*4+r] = a[r]*b[c*4] + a[4+r]*b[c*4+1] + a[8+r]*b[c*4+2] + a[12+r]*b[c*4+3];
    return o;
  },
  // Position, rotation (applied Z, then X, then Y) and scale.
  compose(o, p, r, s){
    const cx=Math.cos(r[0]), sx=Math.sin(r[0]), cy=Math.cos(r[1]), sy=Math.sin(r[1]), cz=Math.cos(r[2]), sz=Math.sin(r[2]);
    o[0]=(cy*cz+sy*sx*sz)*s[0]; o[1]=(cx*sz)*s[0];  o[2]=(-sy*cz+cy*sx*sz)*s[0]; o[3]=0;
    o[4]=(-cy*sz+sy*sx*cz)*s[1]; o[5]=(cx*cz)*s[1]; o[6]=(sy*sz+cy*sx*cz)*s[1];  o[7]=0;
    o[8]=(sy*cx)*s[2];           o[9]=(-sx)*s[2];   o[10]=(cy*cx)*s[2];          o[11]=0;
    o[12]=p[0]; o[13]=p[1]; o[14]=p[2]; o[15]=1;
    return o;
  }
};

/* ====================== 2. LETTER SHAPES (cap height 10) ====================== */
const S = 2.2;                                   // stroke weight
const R2 = Math.SQRT2;
const oct = (w, h, c) => [[w-c,h],[-w+c,h],[-w,h-c],[-w,-h+c],[-w+c,-h],[w-c,-h],[w,-h+c],[w,h-c]];
const flip = pts => pts.map(([x,y]) => [-x,-y]);

const cShape = (() => {
  const X=4.4, Y=5, c=2.9, a=1.6, ci=c-S*(2-R2);
  return [[X,Y-a],[X-a,Y],[-X+c,Y],[-X,Y-c],[-X,-Y+c],[-X+c,-Y],[X-a,-Y],[X,-Y+a],
    [X-S/R2,-Y+a+S/R2],[X-a+S*(1-R2),-Y+S],[-X+S+ci,-Y+S],[-X+S,-Y+S+ci],[-X+S,Y-S-ci],[-X+S+ci,Y-S],
    [X-a+S*(1-R2),Y-S],[X-S/R2,Y-a-S/R2]];
})();
const xTR = [[1.9,5],[.45,2.734],[1.75,.703],[4.5,5]];
const bowl = [[-.45,-.6],[1.4,-.6],[3,1],[3,3.4],[1.4,5],[-.45,5],[-.45,3.2],[.65,3.2],[1.2,2.65],[1.2,1.75],[.65,1.2],[-.45,1.2]];
const stem = [[-3,-5],[-3+S,-5],[-3+S,5],[-3,5]];

const SHAPES = {
  // One-piece versions, shown while a letter is closed so no seam shows.
  xD:{ o:[[-4.5,5],[1.9,-5],[4.5,-5],[-1.9,5]] },
  I:{ o:[[-1.2,-5],[1.2,-5],[1.2,5],[-1.2,5]] },
  xTL:{ o:[[-4.5,5],[-.003,-2.03],[1.297,.006],[-1.9,5]] },
  xBR:{ o:[[-1.297,-.006],[1.9,-5],[4.5,-5],[.003,2.03]] },
  xTR:{ o:xTR },
  xBL:{ o:flip(xTR) },
  O:{ o:oct(4.5,5,2.9), i:oct(4.5-S,5-S,2.9-S*(2-R2)) },
  T:{ o:[[-4.2,5],[-4.2,5-S],[-S/2,5-S],[-S/2,-5],[S/2,-5],[S/2,5-S],[4.2,5-S],[4.2,5]] },
  iL:{ o:[[-1.2,-5],[.3,-5],[.3,5],[-1.2,5]] },
  iR:{ o:[[-.3,-5],[1.2,-5],[1.2,5],[-.3,5]] },
  C:{ o:cShape },
  E:{ o:[[-3.2,-5],[3.2,-5],[3.2,-5+S],[-3.2+S,-5+S],[-3.2+S,-S/2],[2.4,-S/2],[2.4,S/2],[-3.2+S,S/2],[-3.2+S,5-S],[3.2,5-S],[3.2,5],[-3.2,5]] },
  L:{ o:[[-3,-5],[3,-5],[3,-5+S],[-3+S,-5+S],[-3+S,5],[-3,5]] },
  stem:{ o:stem },
  bowl:{ o:bowl },
  leg:{ o:[[.9,-5],[3.3,-5],[1.7,-.95],[-.45,-.95]] }
};
// Which meshes make up each letter, and how wide it is.
const LETTERS = {
  X:{ w:9,   parts:["xD","xTR","xBL"] },
  O:{ w:9,   parts:["O"] },
  T:{ w:8.4, parts:["T"] },
  I:{ w:2.4, parts:["I"] },
  C:{ w:8.8, parts:["C"] },
  E:{ w:6.4, parts:["E"] },
  L:{ w:6,   parts:["L"] },
  P:{ w:6,   parts:["stem","bowl"] },
  R:{ w:6.3, parts:["stem","bowl","leg"] }
};

/* ====================== 3. GEOMETRY ====================== */
const area = p => p.reduce((a,[x,y],i) => { const [u,v] = p[(i+1)%p.length]; return a + x*v - u*y; }, 0)/2;
const ccw = p => area(p) < 0 ? p.slice().reverse() : p.slice();

// Rounds every corner, which gives the letters their poured-metal edge.
function fillet(pts, radius){
  const out = [], n = pts.length;
  for (let i=0;i<n;i++){
    const V = pts[i], A = pts[(i+n-1)%n], B = pts[(i+1)%n];
    const la = Math.hypot(A[0]-V[0],A[1]-V[1]), lb = Math.hypot(B[0]-V[0],B[1]-V[1]);
    const u = [(A[0]-V[0])/la,(A[1]-V[1])/la], w = [(B[0]-V[0])/lb,(B[1]-V[1])/lb];
    const th = Math.acos(Math.max(-1,Math.min(1,u[0]*w[0]+u[1]*w[1])));
    if (th > Math.PI-.05 || radius <= 0){ out.push(V); continue; }
    const t = Math.tan(th/2), d = Math.min(radius/t, la*.48, lb*.48), r = d*t;
    let bx = u[0]+w[0], by = u[1]+w[1]; const bl = Math.hypot(bx,by)||1; bx/=bl; by/=bl;
    const h = r/Math.sin(th/2), cx = V[0]+bx*h, cy = V[1]+by*h;
    const a0 = Math.atan2(V[1]+u[1]*d-cy, V[0]+u[0]*d-cx);
    let a1 = Math.atan2(V[1]+w[1]*d-cy, V[0]+w[0]*d-cx), da = a1-a0;
    while (da > Math.PI) da -= 2*Math.PI;
    while (da < -Math.PI) da += 2*Math.PI;
    const steps = Math.max(2, Math.ceil(Math.abs(da)/(Math.PI/18)));
    for (let k=0;k<=steps;k++){ const a = a0 + da*k/steps; out.push([cx+Math.cos(a)*r, cy+Math.sin(a)*r]); }
  }
  return out;
}
// For each point: the direction into the metal, scaled so offsets keep corners square.
function inward(pts){
  const n = pts.length;
  return pts.map((V,i) => {
    let A = pts[(i+n-1)%n], B = pts[(i+1)%n];
    const nrm = (p,q) => { const dx=q[0]-p[0], dy=q[1]-p[1], l=Math.hypot(dx,dy)||1; return [-dy/l, dx/l]; };
    const a = nrm(A,V), b = nrm(V,B);
    let x = a[0]+b[0], y = a[1]+b[1]; const l = Math.hypot(x,y)||1; x/=l; y/=l;
    const k = 1/Math.max(.5, x*a[0]+y*a[1]);
    return { dir:[x,y], off:[x*k,y*k] };
  });
}
function earClip(pts){
  const V = [], tris = [];
  pts.forEach((p,i) => { const q = V.length ? pts[V[V.length-1]] : null; if (!q || Math.hypot(p[0]-q[0],p[1]-q[1]) > 1e-4) V.push(i); });
  const cross = (a,b,c) => (b[0]-a[0])*(c[1]-a[1]) - (b[1]-a[1])*(c[0]-a[0]);
  let guard = 2000;
  while (V.length > 3 && guard--){
    let cut = -1;
    for (let i=0;i<V.length && cut<0;i++){
      const ia = V[(i+V.length-1)%V.length], ib = V[i], ic = V[(i+1)%V.length];
      const a = pts[ia], b = pts[ib], c = pts[ic];
      if (cross(a,b,c) <= 1e-9) continue;
      const blocked = V.some(j => { if (j===ia||j===ib||j===ic) return false; const p = pts[j];
        return cross(a,b,p) > 1e-9 && cross(b,c,p) > 1e-9 && cross(c,a,p) > 1e-9; });
      if (!blocked){ tris.push(ia,ib,ic); cut = i; }
    }
    if (cut < 0){ let best = Infinity; V.forEach((ib,i) => {
        const v = Math.abs(cross(pts[V[(i+V.length-1)%V.length]], pts[ib], pts[V[(i+1)%V.length]]));
        if (v < best){ best = v; cut = i; } }); }
    V.splice(cut,1);
  }
  if (V.length === 3) tris.push(...V);
  return tris;
}
// Turns a flat outline into a bevelled solid.
function extrude(shape, { depth=3.2, bevel=.45, round=.6, segments=6 } = {}){
  const pos = [], nrm = [], idx = [];
  const push = (x,y,z,a,b,c) => { pos.push(x,y,z); nrm.push(a,b,c); return pos.length/3 - 1; };
  const outer = fillet(ccw(shape.o), round);
  const inner = shape.i ? fillet(ccw(shape.i), round) : null;
  const rows = [];
  for (let i=0;i<=segments;i++){ const a = Math.PI/2*(1-i/segments);
    rows.push([bevel*(1-Math.cos(a)), -depth/2+bevel-bevel*Math.sin(a), Math.cos(a), -Math.sin(a)]); }
  for (let i=0;i<=segments;i++){ const a = Math.PI/2*i/segments;
    rows.push([bevel*(1-Math.cos(a)), depth/2-bevel+bevel*Math.sin(a), Math.cos(a), Math.sin(a)]); }
  const contours = [outer]; if (inner) contours.push(inner.slice().reverse());
  const offsets = contours.map(inward);
  contours.forEach((c,ci) => {
    const info = offsets[ci], n = c.length, start = pos.length/3;
    rows.forEach(([inset,z,nr,nz]) => c.forEach((p,j) => {
      const q = info[j];
      push(p[0]+q.off[0]*inset, p[1]+q.off[1]*inset, z, -q.dir[0]*nr, -q.dir[1]*nr, nz);
    }));
    for (let r=0;r<rows.length-1;r++) for (let j=0;j<n;j++){
      const a = start+r*n+j, b = start+r*n+(j+1)%n, d = a+n, e = b+n;
      idx.push(a,b,e, a,e,d);
    }
  });
  const capOuter = outer.map((p,j) => [p[0]+offsets[0][j].off[0]*bevel, p[1]+offsets[0][j].off[1]*bevel]);
  let capInner = null;
  if (inner){
    const rev = contours[1];
    capInner = rev.map((p,j) => [p[0]+offsets[1][j].off[0]*bevel, p[1]+offsets[1][j].off[1]*bevel]).reverse();
  }
  [1,-1].forEach(side => {
    const z = side*depth/2, start = pos.length/3;
    capOuter.forEach(p => push(p[0],p[1],z,0,0,side));
    if (capInner){
      const mid = pos.length/3, n = capOuter.length;
      capInner.forEach(p => push(p[0],p[1],z,0,0,side));
      for (let j=0;j<n;j++){ const a=start+j, b=start+(j+1)%n, c=mid+j, d=mid+(j+1)%n; idx.push(a,b,d, a,d,c); }
    } else earClip(capOuter).forEach(i => idx.push(start+i));
  });
  return { pos:new Float32Array(pos), nrm:new Float32Array(nrm), idx:new Uint16Array(idx) };
}
// A unit cube with softened edges (24 vertices).
function chamferCube(c=.09){
  const pos = [], nrm = [], idx = [], h = .5, k = h-c;
  const faces = [[0,1],[0,-1],[1,1],[1,-1],[2,1],[2,-1]];
  const map = new Map();
  faces.forEach(([ax,sg]) => {
    const u = (ax+1)%3, v = (ax+2)%3, base = pos.length/3;
    [[-1,-1],[1,-1],[1,1],[-1,1]].forEach(([su,sv]) => {
      const p = [0,0,0]; p[ax] = sg*h; p[u] = su*k; p[v] = sv*k;
      const n = [0,0,0]; n[ax] = sg;
      const corner = [0,0,0]; corner[ax] = sg; corner[u] = su; corner[v] = sv;
      const key = corner.join();
      if (!map.has(key)) map.set(key, {});
      map.get(key)[ax] = pos.length/3;
      pos.push(...p); nrm.push(...n);
    });
    idx.push(base,base+1,base+2, base,base+2,base+3);
  });
  // corner triangles and edge strips
  map.forEach(v => idx.push(v[0],v[1],v[2]));
  [[0,1],[1,2],[2,0]].forEach(([a,b]) => {
    const o = 3-a-b;
    for (const sa of [-1,1]) for (const sb of [-1,1]){
      const k1 = [0,0,0], k2 = [0,0,0]; k1[a]=k2[a]=sa; k1[b]=k2[b]=sb; k1[o]=-1; k2[o]=1;
      const p = map.get(k1.join()), q = map.get(k2.join());
      idx.push(p[a],q[a],q[b], p[a],q[b],p[b]);
    }
  });
  return { pos:new Float32Array(pos), nrm:new Float32Array(nrm), idx:new Uint16Array(idx) };
}

/* ====================== 4. SHADERS ====================== */
const HEAD = `#version 300 es
precision highp float;
`;
// A photographic studio painted in maths: this is what the chrome reflects.
const ENV = `
uniform float uEnvRot, uEnvGain;
float panel(vec2 a, vec2 c, vec2 h, float soft){
  float dx = a.x - c.x; dx -= 6.2831853*floor(dx/6.2831853 + .5);
  vec2 q = abs(vec2(dx, a.y - c.y)) - h;
  float sd = length(max(q,0.)) + min(max(q.x,q.y),0.);
  return 1. - smoothstep(-soft, soft, sd);
}
vec3 envColor(vec3 d){
  float c = cos(uEnvRot), s = sin(uEnvRot);
  d = vec3(c*d.x - s*d.z, d.y, s*d.x + c*d.z);
  vec2 a = vec2(atan(d.x, d.z + 1e-5), asin(clamp(d.y,-1.,1.)));
  float y = d.y;
  float v = y > 0. ? mix(.05, .2, smoothstep(0., .9, y)) : mix(.05, .006, (1.-smoothstep(-.45, 0., y)));
  v += .62 * exp(-abs(y + .02) * 15.) * (.6 + .4*cos(a.x*2. + 1.));
  v += 2.7 * panel(a, vec2(-.8, .74), vec2(.55, .2), .12);
  v += 3.2 * panel(a, vec2(1.2, .05), vec2(.07, .85), .05);
  v += 1.25 * panel(a, vec2(.1, -.34), vec2(.85, .03), .025);
  v += 2.0 * panel(a, vec2(2.75, .3), vec2(.55, .07), .05);
  v += 1.8 * panel(a, vec2(-1.75, .08), vec2(.05, .62), .04);
  v += .62 * panel(a, vec2(.3, .48), vec2(.55, .24), .34);
  v += 1.1 * panel(a, vec2(-.36, .12), vec2(.035, .5), .09);
  return vec3(v * uEnvGain);
}`;

const CHROME_VS = HEAD+`
layout(location=0) in vec3 aPos;
layout(location=1) in vec3 aNrm;
uniform mat4 uViewProj, uModel;
out vec3 vW, vL, vNL;
void main(){
  vec4 w = uModel * vec4(aPos,1.);
  vW = w.xyz; vL = aPos; vNL = aNrm;
  gl_Position = uViewProj * w;
}`;
const CHROME_FS = HEAD+ENV+`
in vec3 vW, vL, vNL;
uniform mat4 uModel;
uniform vec3 uCam;
uniform float uTime, uDim, uLiquid, uFog, uCurve, uEmit, uEnc, uFloor, uCut;
out vec4 o;
void main(){
  // Jagged, block-sized edge where the letter is breaking apart.
  float edge = uCut + fract(sin(floor(vL.x*2.) * 78.233)*43758.5453)*.5 - .25;
  if (vL.y > edge) discard;
  vec3 V = normalize(uCam - vW);
  vec3 nl = vNL;
  float flatness = smoothstep(.97, 1., abs(vNL.z));
  nl.xy += vec2(vL.x*.05 + .05*sin(vL.y*.55 + uTime*.21), vL.y*.043 + .035*sin(vL.x*.8 - uTime*.17)) * flatness * uCurve;
  vec3 n = normalize(mat3(uModel) * nl);
  vec3 p = vW*.34; float t = uTime*.3;
  vec3 wob = vec3(
    sin(p.y*1.4 + t*.7 + 1.9*sin(p.x*.8 - t*.5)),
    sin(p.x*1.1 - t*.6 + 1.7*sin(p.y*1.2 + t*.4)),
    sin(p.z*1.2 + t*.5 + 1.3*sin(p.x*1.1 + t*.3)));
  n = normalize(n + wob*uLiquid);
  n = normalize(n + V*max(0., -dot(n,V))*1.3);
  vec3 r = reflect(-V, n);
  float ndv = clamp(dot(n,V), 0., 1.);
  vec3 col = envColor(r) * (.8 + .2*pow(1.-ndv, 5.));
  col += pow(max(dot(r, normalize(vec3(-.45,.7,.55))), 0.), 260.) * 6.;
  col *= uDim * mix(.72, 1., smoothstep(-1.6, 1.6, vL.z));
  col += uEmit;
  col += uDim * 1.1 * exp(-(edge - vL.y)*8.) * step(uCut, 5.6);
  float d = length(uCam - vW);
  col *= exp(-d*d*uFog*uFog);
  if (uFloor > -9000.) col *= .3*exp(-max(0., uFloor - vW.y)*.3);
  o = vec4(col*uEnc, 1.);
}`;

const CUBE_VS = HEAD+`
layout(location=0) in vec3 aPos;
layout(location=1) in vec3 aNrm;
layout(location=2) in vec3 aSrc;
layout(location=3) in vec3 aDst;
layout(location=4) in vec4 aRnd;
layout(location=5) in vec3 aMeta;
uniform mat4 uViewProj;
uniform vec3 uSrcAt, uDstAt, uHover;
uniform float uMorph, uSpacing, uSrcSize, uDstSize, uTime, uHoverSlab, uHoverAmt, uFront;
out vec3 vW, vN;
out float vLift, vShade, vSpark;
vec3 turn(vec3 v, vec3 k, float a){ return v*cos(a) + cross(k,v)*sin(a) + k*dot(k,v)*(1.-cos(a)); }
void main(){
  float p = clamp((uMorph - aRnd.w*.4)/.6, 0., 1.);
  p = p*p*(3.-2.*p);
  float burst = sin(p*3.14159265);
  vec3 dst = uDstAt + vec3((aMeta.x - 2.)*uSpacing, 0., 0.) + aDst;
  float hot = 1. - step(.5, abs(aMeta.x - uHoverSlab));
  float hd = distance(aMeta.yz, uHover.xy);
  dst.z += hot*uHoverAmt*(.35 + sin(hd*16. - uTime*7.)*exp(-hd*3.5)*.55)*step(.999,p);
  vec3 src = uSrcAt + aSrc;
  vec2 away = aSrc.xy + (aRnd.xy - .5)*2.5;
  away /= max(length(away), .001);
  vec3 at = mix(src, dst, p) + burst*vec3(away*(3. + 5.*aRnd.y), (aRnd.z-.5)*7.);
  vec3 axis = normalize(aRnd.xyz - .5);
  float ang = burst*(aRnd.x*8. - 4.);
  float size = mix(uSrcSize, uDstSize, p) * (1. - .12*burst);
  // Freed by the fracture line: each cube kicks out of the letter, tumbles, and hangs loose.
  float born = clamp((aSrc.y - uFront + (aRnd.x - .5)*.5) / 2.2, 0., 1.);
  float loose = born*born*(3.-2.*born) * (1. - p);
  float kick = sin(born*3.14159265) * (1. - p);
  at += loose*vec3((aRnd.xy - .5)*.9, (aRnd.z - .3)*1.5) + kick*vec3(0., 0., .5 + aRnd.y*1.1);
  ang += loose*(aRnd.y - .5)*1.3;
  size *= step(.001, born) * (1. - .16*loose);
  vSpark = (1. - smoothstep(0., .45, born)) * smoothstep(-6.4, -4.4, uFront) * (1. - p);
  vec3 w = at + turn(aPos*size, axis, ang);
  vW = w; vN = turn(aNrm, axis, ang); vLift = hot*uHoverAmt;
  vShade = mix(1., .22 + .95*smoothstep(-.65, .9, aDst.z), p);
  gl_Position = uViewProj * vec4(w,1.);
}`;
const CUBE_FS = HEAD+ENV+`
in vec3 vW, vN;
in float vLift, vShade, vSpark;
uniform vec3 uCam;
uniform float uTime, uDim, uFog, uEnc;
out vec4 o;
void main(){
  vec3 V = normalize(uCam - vW);
  vec3 n = normalize(vN);
  vec3 wob = vec3(sin(vW.y*.55 + uTime*.3), sin(vW.x*.4 - uTime*.25 + sin(vW.y*.3)), 0.);
  n = normalize(n + wob*.22);
  vec3 r = reflect(-V, n);
  vec3 col = envColor(r)*.82 + pow(max(dot(r, normalize(vec3(-.45,.7,.55))), 0.), 180.)*3.;
  col *= uDim*vShade*(1. + vLift*.5);
  col += vSpark*uDim*.5;
  float d = length(uCam - vW);
  col *= exp(-d*d*uFog*uFog);
  o = vec4(col*uEnc, 1.);
}`;

const SEA_VS = HEAD+`
layout(location=0) in vec2 aG;
uniform mat4 uViewProj;
uniform vec3 uAt;
uniform vec2 uSize;
uniform float uTime;
out vec3 vW, vN;
void main(){
  vec3 p = uAt + vec3(aG.x*uSize.x, 0., aG.y*uSize.y);
  float h = 0.; vec2 dh = vec2(0.);
  vec4 W[4] = vec4[4](vec4(.11,.23,1.1,.55), vec4(-.19,.12,.8,.48), vec4(.31,-.09,1.4,.19), vec4(.07,.43,1.7,.13));
  for (int i=0;i<4;i++){
    float ph = dot(W[i].xy, p.xz) + uTime*W[i].z*.55;
    h += W[i].w*sin(ph); dh += W[i].xy*W[i].w*cos(ph);
  }
  p.y += h; vW = p; vN = vec3(-dh.x, 1., -dh.y);
  gl_Position = uViewProj * vec4(p,1.);
}`;
const SEA_FS = HEAD+ENV+`
in vec3 vW, vN;
uniform vec3 uCam;
uniform float uTime, uDim, uFog, uEnc;
out vec4 o;
void main(){
  vec3 V = normalize(uCam - vW);
  vec2 q = vW.xz*.55;
  vec3 n = normalize(vN + .09*vec3(sin(q.x*1.7 + q.y*.6 + uTime*.7), 0., sin(q.y*2.1 - q.x*.4 + uTime*.55)));
  vec3 r = reflect(-V, n); r.y = abs(r.y);
  float ndv = clamp(dot(n,V), 0., 1.);
  vec3 col = envColor(r) * (.14 + .86*pow(1.-ndv, 3.)) * uDim;
  float d = length(uCam - vW);
  col *= exp(-d*d*uFog*uFog);
  o = vec4(col*uEnc, 1.);
}`;

const RIBBON_VS = HEAD+`
layout(location=0) in vec3 aR;
uniform mat4 uViewProj;
uniform vec3 uAt;
uniform float uTime, uSpan, uAmp, uWidth;
out vec3 vW, vN;
out float vV;
vec3 path(float u, float id){
  float t = uTime*(.16 + .03*id);
  return vec3((u-.5)*uSpan,
    (id-1.)*uAmp*.9 + uAmp*sin(u*(5.+id) + t + id*2.1) + uAmp*.35*sin(u*13. - t*1.5 + id),
    uAmp*.9*cos(u*(4.+id*.7) + t*.8 + id*4.) - id*4.);
}
void main(){
  float u = aR.x, v = aR.y, id = aR.z;
  vec3 p = path(u,id);
  float tw = u*(9. + id*2.) + uTime*.22 + id*2.;
  vec3 side = vec3(0., cos(tw), sin(tw));
  float half_ = uWidth*(.12 + .88*pow(sin(3.14159*u),2.))*(1.15 - .2*id);
  vec3 tang = normalize(path(u+.004,id) - p);
  vN = cross(tang, side);
  vW = uAt + p + side*half_*v;
  vV = v;
  gl_Position = uViewProj * vec4(vW,1.);
}`;
const RIBBON_FS = HEAD+ENV+`
in vec3 vW, vN;
in float vV;
uniform vec3 uCam;
uniform float uDim, uFog, uEnc;
out vec4 o;
void main(){
  vec3 V = normalize(uCam - vW);
  vec3 n = normalize(vN + .12*sin(vV*9.)*vec3(.3,1.,.2));
  if (dot(n,V) < 0.) n = -n;
  vec3 r = reflect(-V, n);
  vec3 col = envColor(r)*.6 + .3*pow(abs(vV), 14.);
  float d = length(uCam - vW);
  col *= uDim*exp(-d*d*uFog*uFog);
  o = vec4(col*uEnc, 1.);
}`;

const DUST_VS = HEAD+`
layout(location=0) in vec4 aS;
uniform mat4 uViewProj;
uniform vec3 uCam;
uniform float uTime, uPx;
out float vA;
void main(){
  vec3 box = vec3(60.,36.,70.);
  vec3 drift = vec3(sin(uTime*.05 + aS.w*20.)*1.4, uTime*.16*(.3+aS.w), cos(uTime*.04 + aS.w*11.));
  vec3 p = uCam + mod(aS.xyz*box + drift - uCam + box*.5, box) - box*.5;
  gl_Position = uViewProj * vec4(p,1.);
  float d = length(p - uCam);
  gl_PointSize = clamp(uPx*(.6 + aS.w*2.2)*16./d, 1., 7.*uPx);
  vA = smoothstep(2., 7., d)*(1. - smoothstep(20., 34., d))*(.25 + .75*pow(.5+.5*sin(uTime*(.4+aS.w) + aS.w*40.), 3.));
}`;
const DUST_FS = HEAD+`
in float vA;
uniform float uDim, uEnc;
out vec4 o;
void main(){
  float r = length(gl_PointCoord - .5)*2.;
  o = vec4(vec3((1.-smoothstep(.1, 1., r))*vA*uDim*.55*uEnc), 1.);
}`;

const GLOW_VS = HEAD+`
layout(location=0) in vec2 aQ;
uniform mat4 uViewProj, uModel;
out vec2 vQ;
void main(){ vQ = aQ; gl_Position = uViewProj * uModel * vec4(aQ,0.,1.); }`;
const GLOW_FS = HEAD+`
in vec2 vQ;
uniform float uDim, uEnc, uRing;
out vec4 o;
void main(){
  float r = length(vQ);
  float v = uRing > 0. ? exp(-pow((r - .8)*26., 2.))*.7 + exp(-pow((r-.8)*6.,2.))*.12
                       : exp(-r*r*4.5) - exp(-4.5);
  o = vec4(vec3(max(v,0.)*uDim*uEnc), 1.);
}`;

const LINE_VS = HEAD+`
layout(location=0) in vec4 aP;
uniform mat4 uViewProj, uModel;
uniform vec3 uCam;
uniform float uPx;
out float vT, vD;
void main(){
  vec4 w = uModel * vec4(aP.xyz,1.);
  gl_Position = uViewProj * w;
  vT = aP.w; vD = length(w.xyz - uCam);
  gl_PointSize = clamp(uPx*130./vD, 2., 14.*uPx);
}`;
const LINE_FS = HEAD+`
in float vT, vD;
uniform float uTime, uDim, uEnc, uFog, uPoints;
out vec4 o;
void main(){
  float v;
  if (uPoints > .5){
    float r = length(gl_PointCoord - .5)*2.;
    v = (1.-smoothstep(.55, 1., r))*(.5 + 1.6*pow(.5+.5*sin(uTime*1.3 + vT*40.), 8.)) + (1.-smoothstep(0., 1., r))*.12;
  } else {
    float f = fract(vT*.5 - uTime*.16);
    v = .09 + exp(-pow((f-.5)*13.,2.))*.85;
  }
  o = vec4(vec3(v*uDim*exp(-vD*vD*uFog*uFog)*uEnc), 1.);
}`;

const PORTAL_VS = HEAD+`
layout(location=0) in vec2 aQ;
uniform mat4 uViewProj, uModel;
out vec2 vUv; out vec3 vW;
void main(){ vUv = aQ*.5+.5; vec4 w = uModel*vec4(aQ,0.,1.); vW = w.xyz; gl_Position = uViewProj*w; }`;
const PORTAL_FS = HEAD+`
in vec2 vUv; in vec3 vW;
uniform float uTime, uDim, uEnc, uMode, uHot, uFloor;
out vec4 o;
float h(float n){ return fract(sin(n)*43758.5453); }
void main(){
  vec2 u = vUv; float v = .012 + .05*pow(1.-u.y, 3.);
  float speed = 1. + uHot*2.;
  if (uMode < .5){            // guides: lines of text drifting upward
    float y = u.y*17. - uTime*.35*speed; float row = floor(y), f = fract(y);
    float x = (u.x-.14)/.72; float len = .45 + .55*h(row);
    float words = step(.18, fract(x*(4.+3.*h(row+3.)) + h(row+7.)));
    float head = step(.86, h(row+11.));
    float ink = step(.0,x)*step(x,len)*words*step(.34,f)*step(f,.34+.26+head*.2);
    v += ink*(.2 + head*.85 + .15*h(row+2.));
  } else if (uMode < 1.5){    // tier lists: ranked bars
    float y = (1.-u.y)*7. - .9; float row = floor(y), f = fract(y);
    if (row >= 0. && row < 5.){
      float x = (u.x-.13)/.74; float w = 1. - row*.15;
      float sweep = exp(-pow((x - fract(uTime*.14*speed + row*.19)*1.6 + .3)*7., 2.));
      v += step(.0,x)*step(x,w)*step(.2,f)*step(f,.72)*(.82 - row*.17 + sweep*.9);
    }
  } else {                    // game hubs: a wall of lit windows
    vec2 g = vec2(u.x*5., u.y*11.); vec2 c = floor(g), f = fract(g);
    float id = c.x + c.y*7.;
    float lit = pow(.5+.5*sin(uTime*(.3+h(id)*.8)*speed + h(id+4.)*30.), 5.);
    float box = step(.14,f.x)*step(f.x,.86)*step(.14,f.y)*step(f.y,.86);
    v += box*(.025 + lit*.75);
  }
  float edge = smoothstep(0.,.1,u.x)*(1.-smoothstep(.9, 1., u.x))*smoothstep(0.,.05,u.y)*(1.-smoothstep(.95, 1., u.y));
  v *= (.45 + .55*edge)*(1. + uHot*.7);
  v += pow(1.-edge, 2.)*(.08 + .5*uHot);
  if (uFloor > -9000.) v *= .3*exp(-max(0., uFloor - vW.y)*.3);
  o = vec4(vec3(v*uDim*uEnc), 1.);
}`;

const QUAD_VS = HEAD+`
out vec2 vUv;
void main(){
  vec2 p = vec2((gl_VertexID<<1)&2, gl_VertexID&2);
  vUv = p; gl_Position = vec4(p*2.-1., 0., 1.);
}`;
const BG_FS = HEAD+`
in vec2 vUv;
uniform float uTime, uAspect, uSmoke, uRays, uEnc;
uniform vec4 uGlow, uGlow2;
uniform vec2 uHorizon, uShift;
out vec4 o;
float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
  return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
float fbm(vec2 p){ float v = 0., a = .55; for (int i=0;i<4;i++){ v += a*noise(p); p = p*2.03 + 7.1; a *= .5; } return v; }
float glow(vec4 g){ vec2 d = (vUv - g.xy)*vec2(uAspect,1.); return g.w*exp(-dot(d,d)/max(g.z*g.z,.001)); }
void main(){
  vec2 p = (vUv + uShift)*vec2(uAspect,1.);
  float t = uTime*.028;
  float warp = fbm(p*1.6 + vec2(t, -t*.6));
  float smoke = fbm(p*2.3 + warp*2.1 + vec2(-t*.7, t));
  float g = glow(uGlow) + glow(uGlow2);
  float v = g*(.55 + .9*smoke) + pow(smoke, 3.)*.05*uSmoke;
  vec2 d = (vUv - vec2(.28, 1.22))*vec2(uAspect,1.);
  float a = atan(d.x, -d.y);
  float rays = max(0., sin(a*21. + uTime*.07) * sin(a*47. - uTime*.05) + .25*sin(a*9. + uTime*.03));
  v += rays*uRays*exp(-length(d)*1.25)*.14*(.6+.8*warp);
  float line = exp(-abs(vUv.y - uHorizon.x)*55.) + .35*exp(-abs(vUv.y - uHorizon.x)*9.);
  v += line*uHorizon.y*exp(-pow((vUv.x-.5)*1.9, 2.));
  o = vec4(vec3(v*uEnc), 1.);
}`;
const COPY_FS = HEAD+`
in vec2 vUv; uniform sampler2D uTex; out vec4 o;
void main(){ o = texture(uTex, vUv); }`;
const DOWN_FS = HEAD+`
in vec2 vUv; uniform sampler2D uTex; uniform vec2 uTexel; uniform float uCut, uEnc; out vec4 o;
void main(){
  vec3 c = (texture(uTex, vUv+uTexel*vec2(-1,-1)).rgb + texture(uTex, vUv+uTexel*vec2(1,-1)).rgb
          + texture(uTex, vUv+uTexel*vec2(-1,1)).rgb + texture(uTex, vUv+uTexel*vec2(1,1)).rgb)*.25;
  if (uCut > 0.){ float l = max(c.r, .0001); c *= max(0., l - uCut*uEnc)/l; c = min(c, vec3(5.*uEnc)); }
  o = vec4(c,1.);
}`;
const UP_FS = HEAD+`
in vec2 vUv; uniform sampler2D uTex; uniform vec2 uTexel; uniform float uAmt; out vec4 o;
void main(){
  vec3 c = (texture(uTex, vUv+uTexel*vec2(-.8,-.8)).rgb + texture(uTex, vUv+uTexel*vec2(.8,-.8)).rgb
          + texture(uTex, vUv+uTexel*vec2(-.8,.8)).rgb + texture(uTex, vUv+uTexel*vec2(.8,.8)).rgb)*.25;
  o = vec4(c*uAmt,1.);
}`;
const POST_FS = HEAD+`
in vec2 vUv;
uniform sampler2D uScene, uBloom;
uniform float uEnc, uBlur, uFlash, uFade, uTime, uBloomAmt, uExposure;
uniform vec2 uCenter;
out vec4 o;
void main(){
  vec3 c;
  if (uBlur > .002){
    vec2 dir = (vUv - uCenter)*uBlur;
    vec3 acc = vec3(0.);
    float j = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898,78.233)))*43758.5453);
    for (int i=0;i<20;i++) acc += texture(uScene, vUv - dir*((float(i)+j*.7)/20.)).rgb;
    c = acc/20.;
  } else c = texture(uScene, vUv).rgb;
  c = (c + texture(uBloom, vUv).rgb*uBloomAmt)/uEnc*uExposure;
  c = clamp((c*(2.51*c+.03))/(c*(2.43*c+.59)+.14), 0., 1.);
  vec2 q = vUv - .5;
  c *= 1. - .55*smoothstep(.18, .62, dot(q,q));
  c = mix(c, vec3(.93), uFlash);
  c *= 1. - uFade;
  float n = fract(sin(dot(gl_FragCoord.xy + fract(uTime)*91.7, vec2(12.9898,78.233)))*43758.5453);
  c += (n - .5)*.04;
  o = vec4(vec3(dot(c, vec3(.2126,.7152,.0722))), 1.);
}`;

/* ====================== 5. RENDERER ====================== */
function create(canvas, opts={}){
  let gl = null;
  try { gl = canvas.getContext("webgl2", { antialias:false, alpha:false, depth:false, stencil:false, powerPreference:"high-performance" }); } catch {}
  if (!gl) return null;

  const low = !!opts.low;
  const float = !!gl.getExtension("EXT_color_buffer_float");
  const ENC = float ? 1 : .3;
  const FMT = float ? gl.RGBA16F : gl.RGBA8;
  let samples = low ? 0 : Math.min(4, gl.getParameter(gl.MAX_SAMPLES));

  function program(vs, fs){
    const make = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error("Shader: " + gl.getShaderInfoLog(s));
      return s; };
    const p = gl.createProgram();
    gl.attachShader(p, make(gl.VERTEX_SHADER, vs)); gl.attachShader(p, make(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error("Link: " + gl.getProgramInfoLog(p));
    const cache = {};
    return { p, u:name => name in cache ? cache[name] : (cache[name] = gl.getUniformLocation(p, name)) };
  }
  const P = {
    chrome:program(CHROME_VS, CHROME_FS), cube:program(CUBE_VS, CUBE_FS), sea:program(SEA_VS, SEA_FS),
    ribbon:program(RIBBON_VS, RIBBON_FS), dust:program(DUST_VS, DUST_FS), glow:program(GLOW_VS, GLOW_FS),
    line:program(LINE_VS, LINE_FS), portal:program(PORTAL_VS, PORTAL_FS), bg:program(QUAD_VS, BG_FS),
    copy:program(QUAD_VS, COPY_FS), down:program(QUAD_VS, DOWN_FS), up:program(QUAD_VS, UP_FS), post:program(QUAD_VS, POST_FS)
  };

  function buffer(data, target=gl.ARRAY_BUFFER, usage=gl.STATIC_DRAW){
    const b = gl.createBuffer(); gl.bindBuffer(target, b); gl.bufferData(target, data, usage); return b;
  }
  function attrib(loc, data, size, divisor=0){
    buffer(data); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0);
    if (divisor) gl.vertexAttribDivisor(loc, divisor);
  }
  function vao(setup, index){
    const v = gl.createVertexArray(); gl.bindVertexArray(v); setup();
    if (index) buffer(index, gl.ELEMENT_ARRAY_BUFFER);
    gl.bindVertexArray(null);
    return { v, n:index ? index.length : 0, type:index instanceof Uint32Array ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT };
  }
  const solid = g => vao(() => { attrib(0, g.pos, 3); attrib(1, g.nrm, 3); }, g.idx);

  // Meshes
  const meshes = {};
  const letterOpts = low ? { segments:4 } : { segments:6 };
  for (const key in SHAPES) meshes[key] = solid(extrude(SHAPES[key], letterOpts));
  meshes.ring = solid(extrude({ o:oct(6.2,6.2,2.55), i:oct(5.9,5.9,2.42) }, { depth:.5, bevel:.1, round:.25, segments:2 }));
  meshes.diamond = solid(extrude({ o:[[0,8],[-8,0],[0,-8],[8,0]], i:[[0,7.55],[-7.55,0],[0,-7.55],[7.55,0]] }, { depth:.45, bevel:.1, round:.3, segments:2 }));
  meshes.frame = solid(extrude({ o:[[3.1,5],[-3.1,5],[-3.1,-5],[3.1,-5]], i:[[2.72,4.62],[-2.72,4.62],[-2.72,-4.62],[2.72,-4.62]] }, { depth:.7, bevel:.14, round:.22, segments:3 }));
  meshes.hoop = solid(extrude({ o:circle(1,64), i:circle(.985,64) }, { depth:.02, bevel:.006, round:0, segments:2 }));
  function circle(r, n){ return Array.from({length:n}, (_,i) => [Math.cos(i/n*Math.PI*2)*r, Math.sin(i/n*Math.PI*2)*r]); }

  const quad = vao(() => attrib(0, new Float32Array([-1,-1, 1,-1, -1,1, 1,1]), 2));

  // Ocean grid
  const sea = (() => {
    const n = low ? 90 : 170, g = new Float32Array((n+1)*(n+1)*2), idx = new Uint32Array(n*n*6);
    for (let j=0;j<=n;j++) for (let i=0;i<=n;i++) g.set([i/n-.5, j/n-.5], (j*(n+1)+i)*2);
    let k = 0;
    for (let j=0;j<n;j++) for (let i=0;i<n;i++){ const a = j*(n+1)+i, b = a+1, c = a+n+1, d = c+1; idx.set([a,c,b, b,c,d], k); k += 6; }
    return vao(() => attrib(0, g, 2), idx);
  })();

  // Ribbons
  const ribbons = (() => {
    const seg = low ? 140 : 260, data = [], idx = [];
    for (let r=0;r<3;r++){
      const base = data.length/3;
      for (let i=0;i<=seg;i++) data.push(i/seg,-1,r, i/seg,1,r);
      for (let i=0;i<seg;i++){ const a = base+i*2; idx.push(a,a+1,a+2, a+2,a+1,a+3); }
    }
    return vao(() => attrib(0, new Float32Array(data), 3), new Uint16Array(idx));
  })();

  // Dust
  let seed = 7;
  const rand = () => (seed = (seed*16807) % 2147483647) / 2147483647;
  const dustCount = low ? 260 : 750;
  const dust = vao(() => attrib(0, new Float32Array(Array.from({length:dustCount*4}, rand)), 4));

  // Cubes that build the T and then the five game monoliths
  const COLS = 13, ROWS = 19, CELL = .47, COUNT = COLS*ROWS*5;
  const cubes = (() => {
    const inT = (x,y) => (y >= 5-S && Math.abs(x) <= 4.2) || Math.abs(x) <= S/2;
    let step = .5, pts = [];
    while (pts.length < COUNT && step > .3){
      pts = [];
      for (let x=-4.2+step/2; x<4.2; x+=step) for (let y=-5+step/2; y<5; y+=step) for (let z=-1.6+step/2; z<1.6; z+=step)
        if (inT(x,y)) pts.push([x,y,z]);
      if (pts.length < COUNT) step -= .004;
    }
    for (let i=pts.length-1;i>0;i--){ const j = Math.floor(rand()*(i+1)); [pts[i],pts[j]] = [pts[j],pts[i]]; }
    // Sorted left to right so cubes travel to a nearby monolith.
    pts = pts.slice(0, COUNT).sort((a,b) => (a[0]+(a[2]*.01)) - (b[0]+(b[2]*.01)));
    // Abstract relief for each monolith: rings, waves, chevrons, slash, fracture.
    const relief = [
      (u,v) => Math.sin(Math.hypot(u,v*1.45)*13)*.55,
      (u,v) => Math.sin(v*9 + Math.sin(u*3.4)*2.2)*.55,
      (u,v) => (((v*1.9 + Math.abs(u)*1.5)%.8 + .8)%.8 < .4 ? .55 : -.35),
      (u,v) => { const d = Math.abs(u - v*.8); return d < .16 ? 1.25 : d < .36 ? -.7 : Math.sin((u+v)*9)*.16; },
      (u,v) => { const edge = Math.sin(v*11)*.13 + Math.sin(v*27)*.06; return u > edge ? .55 + .2*Math.sin(v*5) : -.45; }
    ];
    const src = [], dst = [], rnd = [], meta = [];
    for (let s=0;s<5;s++){
      const own = pts.slice(s*COLS*ROWS, (s+1)*COLS*ROWS).sort((a,b) => a[1]-b[1]);
      let k = 0;
      for (let r=0;r<ROWS;r++) for (let c=0;c<COLS;c++, k++){
        const u = c/(COLS-1)*2-1, v = r/(ROWS-1)*2-1, p = own[k];
        src.push(p[0],p[1],p[2]);
        dst.push((c-(COLS-1)/2)*CELL, (r-(ROWS-1)/2)*CELL, relief[s](u,v) + (rand()-.5)*.22);
        rnd.push(rand(), rand(), rand(), Math.min(1, Math.hypot(p[0], p[1]*.8)/5)*.75 + rand()*.25);
        meta.push(s, u*.5, v*.7);
      }
    }
    const g = chamferCube();
    const v = vao(() => {
      attrib(0, g.pos, 3); attrib(1, g.nrm, 3);
      attrib(2, new Float32Array(src), 3, 1); attrib(3, new Float32Array(dst), 3, 1);
      attrib(4, new Float32Array(rnd), 4, 1); attrib(5, new Float32Array(meta), 3, 1);
    }, g.idx);
    v.size = step*.97;
    return v;
  })();

  // Community network
  const net = (() => {
    const nodes = [];
    const n = low ? 55 : 100;
    while (nodes.length < n){
      const x = rand()*2-1, y = rand()*2-1, z = rand()*2-1;
      if (x*x+y*y+z*z <= 1) nodes.push([x*30, y*17, z*16]);
    }
    const lines = [], points = [];
    nodes.forEach((a,i) => {
      points.push(...a, rand());
      nodes.map((b,j) => [Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]), j]).sort((p,q) => p[0]-q[0]).slice(1,4)
        .forEach(([,j]) => { if (j > i || rand() < .3){ const ph = rand()*2; lines.push(...a, ph, ...nodes[j], ph+1); } });
    });
    const make = data => { const o = vao(() => attrib(0, new Float32Array(data), 4)); o.n = data.length/4; return o; };
    return { lines:make(lines), points:make(points) };
  })();

  /* ---- render targets ---- */
  let W = 0, H = 0, targets = null;
  function texture(w,h){
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texStorage2D(gl.TEXTURE_2D, 1, FMT, w, h);
    for (const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])
      gl.texParameteri(gl.TEXTURE_2D, k, v);
    const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    return { t, f, w, h };
  }
  function freeTargets(){
    if (!targets) return;
    for (const x of [targets.scene, targets.bg, ...targets.mips]){ gl.deleteTexture(x.t); gl.deleteFramebuffer(x.f); }
    gl.deleteFramebuffer(targets.draw); targets.rbs.forEach(r => gl.deleteRenderbuffer(r));
    targets = null;
  }
  function buildTargets(){
    freeTargets();
    const scene = texture(W,H), bg = texture(Math.max(2,W>>2), Math.max(2,H>>2)), mips = [];
    for (let i=1;i<=(low?3:5);i++) mips.push(texture(Math.max(2,W>>i), Math.max(2,H>>i)));
    const draw = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, draw);
    const color = gl.createRenderbuffer(), depth = gl.createRenderbuffer();
    gl.bindRenderbuffer(gl.RENDERBUFFER, color);
    samples ? gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, FMT, W, H) : gl.renderbufferStorage(gl.RENDERBUFFER, FMT, W, H);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, color);
    gl.bindRenderbuffer(gl.RENDERBUFFER, depth);
    samples ? gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, gl.DEPTH_COMPONENT24, W, H) : gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, W, H);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depth);
    const ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
    targets = { scene, bg, mips, draw, rbs:[color, depth] };
    if (!ok && samples){ samples = 0; buildTargets(); }
    else if (!ok) throw new Error("Framebuffer not supported");
  }
  function resize(w, h){
    w = Math.max(2, Math.round(w)); h = Math.max(2, Math.round(h));
    if (w === W && h === H && targets) return;
    W = canvas.width = w; H = canvas.height = h;
    buildTargets();
  }

  /* ---- frame ---- */
  const view = M.create(), proj = M.create(), viewProj = M.create(), model = M.create();
  const ZERO = [0,0,0], ONE = [1,1,1];
  let cam = [0,0,50];

  function envUniforms(p, f){
    gl.uniform1f(p.u("uEnvRot"), f.envRot || 0);
    gl.uniform1f(p.u("uEnvGain"), f.envGain === undefined ? 1 : f.envGain);
  }
  function use(p, f){
    gl.useProgram(p.p);
    gl.uniformMatrix4fv(p.u("uViewProj"), false, viewProj);
    gl.uniform3fv(p.u("uCam"), cam);
    gl.uniform1f(p.u("uTime"), f.time);
    gl.uniform1f(p.u("uEnc"), ENC);
    envUniforms(p, f);
  }
  const elements = (m) => { gl.bindVertexArray(m.v); gl.drawElements(gl.TRIANGLES, m.n, m.type, 0); };

  function drawMesh(f, it){
    const p = P.chrome;
    M.compose(model, it.pos || ZERO, it.rot || ZERO, it.scale3 || (it.scale !== undefined ? [it.scale,it.scale,it.scale] : ONE));
    gl.uniformMatrix4fv(p.u("uModel"), false, model);
    gl.uniform1f(p.u("uDim"), it.dim === undefined ? 1 : it.dim);
    gl.uniform1f(p.u("uLiquid"), it.liquid === undefined ? .1 : it.liquid);
    gl.uniform1f(p.u("uCurve"), it.curve === undefined ? 1 : it.curve);
    gl.uniform1f(p.u("uFog"), it.fog === undefined ? f.fog : it.fog);
    gl.uniform1f(p.u("uEmit"), it.emit || 0);
    gl.uniform1f(p.u("uCut"), it.cut === undefined ? 10000 : it.cut);
    gl.uniform1f(p.u("uFloor"), it.floor === undefined ? -10000 : it.floor);
    elements(meshes[it.mesh]);
  }

  function frame(f){
    if (!targets) return;
    const c = f.camera;
    cam = c.pos;
    M.perspective(proj, c.fov*Math.PI/180, W/H, .2, 600);
    M.lookAt(view, c.pos, c.target, c.roll || 0);
    M.multiply(viewProj, proj, view);
    gl.disable(gl.CULL_FACE);

    // 1. background, at quarter resolution
    gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
    gl.bindFramebuffer(gl.FRAMEBUFFER, targets.bg.f);
    gl.viewport(0,0,targets.bg.w,targets.bg.h);
    let p = P.bg; gl.useProgram(p.p); gl.bindVertexArray(null);
    const b = f.bg || {};
    gl.uniform1f(p.u("uTime"), f.time); gl.uniform1f(p.u("uAspect"), W/H); gl.uniform1f(p.u("uEnc"), ENC);
    gl.uniform1f(p.u("uSmoke"), b.smoke || 0); gl.uniform1f(p.u("uRays"), b.rays || 0);
    gl.uniform4fv(p.u("uGlow"), b.glow || [.5,.5,.4,0]); gl.uniform4fv(p.u("uGlow2"), b.glow2 || [.5,.5,.4,0]);
    gl.uniform2fv(p.u("uHorizon"), b.horizon || [.5,0]); gl.uniform2fv(p.u("uShift"), b.shift || [0,0]);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    // 2. scene
    gl.bindFramebuffer(gl.FRAMEBUFFER, targets.draw);
    gl.viewport(0,0,W,H);
    gl.clearColor(0,0,0,1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    p = P.copy; gl.useProgram(p.p); gl.bindTexture(gl.TEXTURE_2D, targets.bg.t); gl.uniform1i(p.u("uTex"), 0);
    gl.depthMask(false); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.depthMask(true);
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);

    const items = f.items;
    use(P.chrome, f);
    for (const it of items) if (it.mesh) drawMesh(f, it);

    for (const it of items){
      if (it.type === "cubes"){
        p = P.cube; use(p, f);
        gl.uniform3fv(p.u("uSrcAt"), it.from); gl.uniform3fv(p.u("uDstAt"), it.to);
        gl.uniform1f(p.u("uFront"), it.front === undefined ? -100 : it.front); gl.uniform1f(p.u("uMorph"), it.morph); gl.uniform1f(p.u("uSpacing"), it.spacing);
        gl.uniform1f(p.u("uSrcSize"), cubes.size); gl.uniform1f(p.u("uDstSize"), CELL*.9);
        gl.uniform1f(p.u("uHoverSlab"), it.hover); gl.uniform1f(p.u("uHoverAmt"), it.hoverAmt);
        gl.uniform3f(p.u("uHover"), it.hoverAt[0], it.hoverAt[1], 0);
        gl.uniform1f(p.u("uDim"), it.dim); gl.uniform1f(p.u("uFog"), f.fog);
        gl.bindVertexArray(cubes.v);
        gl.drawElementsInstanced(gl.TRIANGLES, cubes.n, cubes.type, 0, COUNT);
      } else if (it.type === "sea"){
        p = P.sea; use(p, f);
        gl.uniform3fv(p.u("uAt"), it.pos); gl.uniform2fv(p.u("uSize"), it.size);
        gl.uniform1f(p.u("uDim"), it.dim); gl.uniform1f(p.u("uFog"), it.fog === undefined ? f.fog : it.fog);
        elements(sea);
      } else if (it.type === "ribbons"){
        p = P.ribbon; use(p, f);
        gl.uniform3fv(p.u("uAt"), it.pos); gl.uniform1f(p.u("uSpan"), it.span); gl.uniform1f(p.u("uAmp"), it.amp);
        gl.uniform1f(p.u("uWidth"), it.width); gl.uniform1f(p.u("uDim"), it.dim); gl.uniform1f(p.u("uFog"), it.fog === undefined ? f.fog : it.fog);
        elements(ribbons);
      } else if (it.type === "portal"){
        p = P.portal; use(p, f);
        M.compose(model, it.pos, ZERO, it.scale3);
        gl.uniformMatrix4fv(p.u("uModel"), false, model);
        gl.uniform1f(p.u("uMode"), it.mode); gl.uniform1f(p.u("uHot"), it.hot); gl.uniform1f(p.u("uDim"), it.dim);
        gl.uniform1f(p.u("uFloor"), it.floor === undefined ? -10000 : it.floor);
        gl.bindVertexArray(quad.v); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
    }

    // 3. light: added on top, tested against depth but never written to it
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false);
    for (const it of items){
      if (it.type === "glow"){
        p = P.glow; use(p, f);
        M.compose(model, it.pos, it.rot || ZERO, [it.size[0], it.size[1], 1]);
        gl.uniformMatrix4fv(p.u("uModel"), false, model);
        gl.uniform1f(p.u("uDim"), it.dim); gl.uniform1f(p.u("uRing"), it.ring || 0);
        gl.bindVertexArray(quad.v); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      } else if (it.type === "net"){
        p = P.line; use(p, f);
        M.compose(model, it.pos, it.rot || ZERO, ONE);
        gl.uniformMatrix4fv(p.u("uModel"), false, model);
        gl.uniform1f(p.u("uDim"), it.dim); gl.uniform1f(p.u("uFog"), f.fog); gl.uniform1f(p.u("uPx"), f.px);
        gl.uniform1f(p.u("uPoints"), 0); gl.bindVertexArray(net.lines.v); gl.drawArrays(gl.LINES, 0, net.lines.n);
        gl.uniform1f(p.u("uPoints"), 1); gl.bindVertexArray(net.points.v); gl.drawArrays(gl.POINTS, 0, net.points.n);
      }
    }
    if (f.dust){
      p = P.dust; use(p, f);
      gl.uniform1f(p.u("uPx"), f.px); gl.uniform1f(p.u("uDim"), f.dust);
      gl.bindVertexArray(dust.v); gl.drawArrays(gl.POINTS, 0, dustCount);
    }
    gl.depthMask(true); gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST);

    // 4. resolve, bloom, grade
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, targets.draw); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, targets.scene.f);
    gl.blitFramebuffer(0,0,W,H, 0,0,W,H, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    gl.bindVertexArray(null);
    let src = targets.scene;
    p = P.down; gl.useProgram(p.p); gl.uniform1i(p.u("uTex"), 0); gl.uniform1f(p.u("uEnc"), ENC);
    targets.mips.forEach((m,i) => {
      gl.bindFramebuffer(gl.FRAMEBUFFER, m.f); gl.viewport(0,0,m.w,m.h);
      gl.bindTexture(gl.TEXTURE_2D, src.t);
      gl.uniform2f(p.u("uTexel"), 1/src.w, 1/src.h); gl.uniform1f(p.u("uCut"), i ? 0 : .95);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      src = m;
    });
    p = P.up; gl.useProgram(p.p); gl.uniform1i(p.u("uTex"), 0);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
    for (let i=targets.mips.length-1;i>0;i--){
      const from = targets.mips[i], to = targets.mips[i-1];
      gl.bindFramebuffer(gl.FRAMEBUFFER, to.f); gl.viewport(0,0,to.w,to.h);
      gl.bindTexture(gl.TEXTURE_2D, from.t);
      gl.uniform2f(p.u("uTexel"), 1/from.w, 1/from.h); gl.uniform1f(p.u("uAmt"), .85);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    gl.disable(gl.BLEND);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0,0,W,H);
    p = P.post; gl.useProgram(p.p);
    const q = f.post || {};
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, targets.mips[0].t);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, targets.scene.t);
    gl.uniform1i(p.u("uScene"), 0); gl.uniform1i(p.u("uBloom"), 1);
    gl.uniform1f(p.u("uEnc"), ENC); gl.uniform1f(p.u("uTime"), f.time);
    gl.uniform1f(p.u("uBlur"), q.blur || 0); gl.uniform1f(p.u("uFlash"), q.flash || 0); gl.uniform1f(p.u("uFade"), q.fade || 0);
    gl.uniform1f(p.u("uBloomAmt"), q.bloom === undefined ? .3 : q.bloom);
    gl.uniform1f(p.u("uExposure"), q.exposure === undefined ? 1 : q.exposure);
    gl.uniform2fv(p.u("uCenter"), q.center || [.5,.5]);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  // Where a point in the world lands on screen, as fractions of the canvas.
  function project(x,y,z){
    const m = viewProj, w = m[3]*x + m[7]*y + m[11]*z + m[15];
    return { x:((m[0]*x + m[4]*y + m[8]*z + m[12])/w)*.5+.5, y:.5-((m[1]*x + m[5]*y + m[9]*z + m[13])/w)*.5, front:w > 0 };
  }

  return { resize, frame, project, gl, get width(){ return W; }, get height(){ return H; },
    lower(){ if (samples){ samples = 0; buildTargets(); } } };
}

window.XoticEngine = { create, SHAPES, LETTERS };
})();

/* XOTIC journey: scroll position drives the camera through X, O, T, I and C.
   Every value on screen is worked out from one number, t (screens scrolled),
   so scrolling backwards plays everything in reverse. */
(function(){
"use strict";

const E = window.XoticEngine;
const $ = (s, el=document) => el.querySelector(s);
const $$ = (s, el=document) => [...el.querySelectorAll(s)];
const clamp = (v, a=0, b=1) => Math.min(b, Math.max(a, v));
const ss = (a, b, x) => { const k = clamp((x-a)/(b-a)); return k*k*(3-2*k); };
const mix = (a, b, k) => a + (b-a)*k;
const bell = (x, c, w) => Math.exp(-Math.pow((x-c)/w, 2)*2);

/* ---------- Timeline (in screens of scrolling) ---------- */
const CH = [0.8, 3.8, 6.8, 9.8, 12.8];    // where each chapter starts
const FIN = 15.8;                          // finale
const END = 18.2;                          // publication fully covers the stage
const REST = CH.map(a => a + 2.55);         // where chapter buttons land
const SLAB_Y = -296, PORTAL_Z = -398;

const params = new URLSearchParams(location.search);
const J = window.XoticJourney = { mode:"flat", END };

let root, stage, canvas, engine = null, ui = {};
let layout = null, track = null;
let t = 0, clock = 0, last = 0, raf = 0, intro = 1, jumpFade = 0, fadeTarget = 0;
let mx = 0, my = 0, smx = 0, smy = 0;
let quality = 1, slow = 0, frames = 0, shown = true;
let hoverSlab = -1, hoverAt = [0,0], hoverAmt = 0, hotPortal = -1, hot = [0,0,0], dive = null;

/* ---------- Layout: the scene is composed differently on tall screens ---------- */
function makeLayout(aspect){
  const tall = aspect < .85;
  const tan = Math.tan(16*Math.PI/180);
  const word = tall
    ? { X:[-5.45,6.2], O:[5.45,6.2], T:[-7.5,-6.2], I:[-.2,-6.2], C:[7.3,-6.2] }
    : { X:[-18.1,0], O:[-7.2,0], T:[3.4,0], I:[10.7,0], C:[18.2,0] };
  const dist = tall
    ? Math.max(13.6/(tan*aspect), 22.4/(2*tan*.6))
    : Math.max(25.6/(tan*aspect), 29);
  return {
    tall, aspect, word, dist,
    cx:word.X[0], cy:word.X[1],                       // the corridor runs through the X
    slabGap: tall ? 7 : 7.2, slabY: tall ? 2.9 : -.6,
    portalGap: tall ? 7.6 : 9.6, portalY: tall ? 3.3 : .9,
    monoO: tall ? { x:0, y:5.2, s:.55 } : { x:8.6, y:0, s:1.12 },
    monoC: tall ? { x:0, y:6.4, s:.56 } : { x:9.4, y:.4, s:1.02 }
  };
}

/* Camera keyframes: [t, position x y z, look-at x y z, field of view] */
function makeKeys(L){
  const x = L.cx, y = L.cy, d = L.dist, k = [];
  const add = (time, px,py,pz, lx,ly,lz, fov) => k.push([time, px,py,pz, lx,ly,lz, fov]);
  add(0,      0,0,d,            0,0,0,        32);
  add(.45,    x*.06,y*.06,d*.93,  x*.07,y*.07,0, 32);
  let a = CH[0];
  add(a+.45,  x*.78,y*.78,Math.min(34,d*.5),  x*.88,y*.88,0, 34);
  add(a+.9,   x,y,12,           x,y,-5,       42);
  add(a+1.25, x,y,-1,           x,y*.7,-24,   64);
  add(a+1.6,  x,y*.3,-15,       x,0,-60,      52);
  add(a+2.2,  x,0,-27,          x,-.4,-80,    42);
  add(a+3,    x,0,-36,          x,-.4,-90,    40);
  a = CH[1];
  add(a+.6,   x,0,-93,          x,0,-140,     40);
  add(a+.9,   x,0,-107,         x,0,-155,     48);
  add(a+1.25, x,0,-135,         x,0,-180,     70);
  add(a+1.62, x,0,-158,         x,0,-200,     50);
  add(a+2.05, x-1.3,0,-170,     x-1.2,0,-200, 36);
  add(a+3,    x+1.2,0,-173,     x+.5,0,-200,  36);
  a = CH[2];
  add(a+.55,  x,0,-224,         x,0,-250,     40);
  add(a+.9,   x,0,-236,         x,0,-262,     46);
  add(a+1.32, x,0,-253,         x,0,-290,     62);
  add(a+1.95, x,0,-260,         x,0,-296,     40);
  add(a+3,    x,0,-263,         x,0,-296,     40);
  a = CH[3];
  add(a+.55,  x,0,-321,         x,0,-345,     40);
  add(a+.9,   x,0,-332,         x,0,-360,     44);
  add(a+1.3,  x,0,-348,         x,0,-390,     60);
  add(a+1.95, x,0,-362,         x,0,PORTAL_Z, 42);
  add(a+3,    x,0,-366,         x,0,PORTAL_Z, 42);
  a = CH[4];
  add(a+.55,  x,0,-419,         x,0,-445,     40);
  add(a+.9,   x,0,-433,         x,0,-465,     46);
  add(a+1.3,  x,0,-449,         x,0,-490,     62);
  add(a+1.95, x-2,1,-466,       x-.4,.3,-500, 40);
  add(a+3,    x+1.6,.8,-470,    x+.4,.2,-500, 40);
  add(FIN+.7, x,-.6,-500+d*.82, x,-.8,-500,   32);
  add(FIN+1.4,x,-1.2,-500+d,    x,-1.2,-500,  32);
  add(END,    x,-1.2,-500+d*1.03, x,-1.2,-500, 32);
  return k;
}
// Smooth curve through the keyframes that never overshoots (Fritsch-Carlson).
function makeTrack(keys){
  const n = keys.length, ch = keys[0].length - 1, tangents = [];
  for (let c=1;c<=ch;c++){
    const slope = [], m = [];
    for (let i=0;i<n-1;i++) slope.push((keys[i+1][c]-keys[i][c])/(keys[i+1][0]-keys[i][0]));
    for (let i=0;i<n;i++){
      if (i===0 || i===n-1) m.push(0);
      else if (slope[i-1]*slope[i] <= 0) m.push(0);
      else m.push(2/(1/slope[i-1] + 1/slope[i]));
    }
    tangents.push(m);
  }
  const out = new Array(ch);
  return time => {
    let i = 0;
    while (i < n-2 && time > keys[i+1][0]) i++;
    const h = keys[i+1][0]-keys[i][0], u = clamp((time-keys[i][0])/h), u2 = u*u, u3 = u2*u;
    for (let c=0;c<ch;c++)
      out[c] = (2*u3-3*u2+1)*keys[i][c+1] + (u3-2*u2+u)*h*tangents[c][i]
             + (-2*u3+3*u2)*keys[i+1][c+1] + (u3-u2)*h*tangents[c][i+1];
    return out;
  };
}

/* ---------- Background light for each part of the journey ---------- */
//               glow x,y,radius,power   second glow         smoke rays  horizon y,power  dust
const SKY = [
  [0,          [.5,.6,.5,.05],   [.12,.16,.4,.022], .75, .42, [.3,0],    .8],
  [CH[0]+2,    [.5,.5,.3,.11],   [.85,.9,.4,.02],   .6,  .2,  [.485,.2], .8],
  [CH[1]+2.2,  [.76,.56,.34,.085],[.1,.9,.4,.02],   .85, .8,  [.3,0],    .65],
  [CH[2]+2.2,  [.5,.48,.55,.06], [.5,1.05,.4,.03],  .5,  .3,  [.2,.04],  .55],
  [CH[3]+2.2,  [.5,.62,.55,.05], [.5,.2,.3,.02],    .35, .6,  [.27,.05], .5],
  [CH[4]+2.2,  [.7,.55,.45,.07], [.15,.1,.4,.02],   .9,  .25, [.3,0],    1],
  [FIN+1.4,    [.5,.58,.5,.085], [.5,0,.4,.02],     .75, .9,  [.34,.035],.85]
];
function sky(time){
  let i = 0;
  while (i < SKY.length-2 && time > SKY[i+1][0]) i++;
  const a = SKY[i], b = SKY[i+1], k = ss(a[0]+(b[0]-a[0])*.25, b[0]-(b[0]-a[0])*.15, time);
  const v = (j) => a[j].map((x,n) => mix(x, b[j][n], k));
  return { glow:v(1), glow2:v(2), smoke:mix(a[3],b[3],k), rays:mix(a[4],b[4],k), horizon:v(5), dust:mix(a[6],b[6],k) };
}

/* ---------- The scene at time t ---------- */
const ARMS = { xTL:[-1,1], xTR:[1,1], xBL:[-1,-1], xBR:[1,-1] };
function letter(items, name, pos, o={}){
  const s = o.scale === undefined ? 1 : o.scale;
  for (const mesh of E.LETTERS[name].parts)
    items.push({ mesh, pos, rot:o.rot, scale:s, dim:o.dim, fog:o.fog, liquid:o.liquid, curve:o.curve, cut:o.cut });
}

function scene(){
  const L = layout, x = L.cx, y = L.cy, items = [];
  const time = clock, tall = L.tall;
  const out = { items, hot:{} };

  /* Opening wordmark. The X splits into four blades that the camera passes between. */
  const a0 = CH[0];
  if (t < a0+1.75){
    const open = ss(a0+.72, a0+1.3, t), others = 1 - .72*ss(a0+.25, a0+.95, t), gone = 1-ss(a0+1.45, a0+1.75, t);
    Object.entries(L.word).forEach(([name, p], i) => {
      const appear = ss(i*.12, .5+i*.12, intro);
      const float = Math.sin(time*.55 + i*1.3)*.16*(1-open);
      const rot = [smy*.05 + Math.sin(time*.31+i)*.018, smx*.09 + Math.sin(time*.23+i*2)*.035, 0];
      if (name === "X"){
        if (open < .002) letter(items, "X", [p[0], p[1]+float, 0], { rot, dim:appear*gone, fog:0 });
        else for (const mesh in ARMS){
          const [ax,ay] = ARMS[mesh];
          items.push({ mesh, pos:[p[0]+ax*open*6.4, p[1]+float+ay*open*6.4, -open*(mesh==="xTL"||mesh==="xBR"?2.5:.8)],
            rot:[rot[0]+ay*open*.55, rot[1]-ax*open*.55, ax*ay*open*.12], dim:appear*gone, fog:0 });
        }
      } else letter(items, name, [p[0], p[1]+float, -(1-appear)*6], { rot, dim:appear*others*gone, fog:0 });
    });
  }

  /* 01 Explore: diamond gateways, a liquid chrome sea, ribbons and a 3D word. */
  if (t > 1.3 && t < CH[0]+2.75){
    for (let i=0;i<4;i++){
      const z = -8 - i*7.5;
      items.push({ mesh:"diamond", pos:[x, y*(1-(i+1)/4), z], rot:[0,0,i*.2 + (t-a0)*(i%2?.5:-.5) + time*.03],
        scale:1 + i*.04, dim:ss(1.3,1.75,t)*(1-ss(a0+2.3,a0+2.75,t))*(1-i*.13), curve:.3 });
    }
  }
  const seaDim = mix(.16, 1, ss(.9, 2.6, t)) * (1-ss(CH[1]+.45, CH[1]+1, t)) * ss(0,.6,intro);
  if (seaDim > .01) items.push({ type:"sea", pos:[x*ss(.5,2.4,t), tall?-12:-9.5, -70], size:[300,290], dim:seaDim*.95, fog:.0085 });
  const ribbonDim = mix(.13, .85, ss(1.4, 2.8, t)) * (1-ss(CH[1]+.3, CH[1]+.95, t)) * ss(.2,1,intro);
  if (ribbonDim > .01) items.push({ type:"ribbons", pos:[x*ss(.5,2.4,t), mix(-1, tall?3:2, ss(1,2.6,t)), mix(-48, -112, ss(1,2.2,t))],
    span:mix(130,170,ss(1,2.2,t)), amp:mix(8,11,ss(1,2.2,t)), width:mix(2,3,ss(1,2.2,t)), dim:ribbonDim, fog:.004 });

  if (t > a0+1.2 && t < CH[1]+.5){
    const glyphs = ["E","X","P","L","O","R","E"], gap = 1.5;
    const total = glyphs.reduce((s,g) => s+E.LETTERS[g].w, 0) + gap*6;
    const scale = tall ? 14.6/total : .8;
    const rise = ss(CH[1], CH[1]+.45, t), show = ss(a0+1.25, a0+1.75, t);
    let at = -total/2;
    glyphs.forEach((g, i) => {
      const w = E.LETTERS[g].w, gx = x + (at + w/2)*scale;
      at += w + gap;
      const k = ss(a0+1.25+i*.055, a0+2.05+i*.055, t);
      letter(items, g, [gx, (tall?7.4:5.4) + Math.sin(time*.5+i*.8)*.22 - (1-k)*7 + rise*24, -82 - (1-k)*16],
        { scale, rot:[(1-k)*1.3 + smy*.05, (i-3)*-.035 + smx*.07 + Math.sin(time*.27+i)*.03, 0], dim:show*k, fog:.0042 });
    });
  }

  /* 02 Origin: through the O, down a tunnel of turning rings, to the monument. */
  const a1 = CH[1];
  if (t > a1 && t < a1+1.5)
    items.push({ mesh:"O", pos:[x,0,-115], rot:[0, smx*.05, 0], scale:1.08, dim:ss(a1,a1+.35,t), fog:.006 });
  if (t > a1+.45 && t < a1+2.1){
    const show = ss(a1+.45, a1+.95, t)*(1-ss(a1+1.7, a1+2.1, t));
    for (let i=0;i<11;i++)
      items.push({ mesh:"ring", pos:[x,0,-121-i*4], rot:[0,0, i*.23 + (t-a1)*(1.5 - i*.03) + time*.04],
        dim:show*(1.25 - i*.055), fog:.011, curve:.2, liquid:.28 });
  }
  if (t > a1+1.2 && t < CH[2]+.45){
    const m = L.monoO, show = ss(a1+1.2, a1+1.8, t)*(1-ss(CH[2]+.1, CH[2]+.45, t));
    const up = ss(CH[2], CH[2]+.45, t)*16;
    const pos = [x+m.x, m.y+up, -200];
    letter(items, "O", pos, { scale:m.s, dim:show, fog:.004,
      rot:[Math.sin(time*.21)*.1 + .06, -.62 + (t-a1-1.6)*.5 + smx*.22 + Math.sin(time*.17)*.1, -.04] });
    for (let i=0;i<3;i++){
      const s = m.s*(7.4 + i*1.9);
      items.push({ mesh:"hoop", pos, scale:s, curve:0, liquid:.35, dim:show*(.85-i*.22), fog:.004,
        rot:[1.25 - i*.45 + Math.sin(time*.12+i)*.18, time*.09*(i%2?-1:1) + i*1.1 + (t-a1)*.5, i*.5] });
    }
    items.push({ type:"glow", pos:[pos[0],pos[1],-214], size:[19*m.s,19*m.s], dim:.075*show });
    items.push({ type:"glow", pos:[pos[0],pos[1],-206], size:[13*m.s,13*m.s], ring:1, dim:.22*show });
  }

  /* 03 Transform: the T shatters into cubes that rebuild as five game monoliths. */
  const a2 = CH[2];
  // A bright fracture line sweeps down the T; everything above it has already broken into cubes.
  const front = mix(6.6, -6.4, clamp((t-a2-.46)/.62));
  if (t > a2+.02 && t < a2+1.08)
    letter(items, "T", [x,0,-250], { rot:[0, smx*.05*(1-ss(a2+.2,a2+.46,t)), 0], dim:ss(a2+.02,a2+.36,t), fog:.006, curve:.55, cut:front });
  if (t > a2+.46 && t < CH[3]+.5){
    const lift = ss(CH[3], CH[3]+.42, t)*26;
    out.items.push({ type:"cubes", from:[x,0,-250], to:[x, L.slabY+lift, SLAB_Y], morph:ss(a2+.94, a2+1.98, t), front,
      spacing:L.slabGap, hover:hoverSlab, hoverAmt, hoverAt, dim:1-ss(CH[3]+.1, CH[3]+.45, t) });
    out.hot.slabs = { x, y:L.slabY+lift, gap:L.slabGap };
  }

  /* 04 Immerse: the I parts down the middle into a hall of three doorways. */
  const a3 = CH[3];
  if (t > a3+.02 && t < a3+1.55){
    const open = ss(a3+.78, a3+1.32, t), show = ss(a3+.02, a3+.36, t);
    if (open < .002) letter(items, "I", [x,0,-345], { dim:show, fog:.006 });
    else {
      items.push({ mesh:"iL", pos:[x-open*7.5,0,-345], rot:[0, open*.75, 0], dim:show, fog:.006 });
      items.push({ mesh:"iR", pos:[x+open*7.5,0,-345], rot:[0,-open*.75, 0], dim:show, fog:.006 });
    }
    const slit = ss(a3+.7, a3+1.12, t)*(1-ss(a3+1.34, a3+1.55, t));
    if (slit > .005){
      items.push({ type:"glow", pos:[x,0,-346.4], size:[.5+open*7, 9+open*6], dim:slit*2.6 });
      items.push({ type:"glow", pos:[x,0,-346.8], size:[5+open*14, 14], dim:slit*.35 });
    }
  }
  if (t > a3+1.05 && t < CH[4]+.5){
    const show = ss(a3+1.05, a3+1.5, t)*(1-ss(CH[4]+.05, CH[4]+.45, t));
    const lift = ss(CH[4], CH[4]+.45, t)*24, py = L.portalY + lift, floor = py - 5.75;
    for (let i=0;i<3;i++){
      const px = x + (i-1)*L.portalGap, h = hot[i];
      const z = PORTAL_Z + (i===1 ? -1.5 : 0) + (1-ss(a3+1.1+i*.1, a3+1.85+i*.1, t))*-22;
      for (const m of [1,-1]){
        const cy = m > 0 ? py : 2*floor - py, f = m > 0 ? undefined : floor;
        items.push({ mesh:"frame", pos:[px,cy,z], scale3:[1,m,1], dim:show*(1+h*.45), curve:.4, floor:f, fog:.004 });
        items.push({ type:"portal", pos:[px,cy,z-.1], scale3:[2.8,4.7*m,1], mode:i, hot:h, dim:show, floor:f });
      }
      items.push({ type:"glow", pos:[px,py+9,z-.5], size:[2.4,11], dim:show*(.035+h*.07) });
    }
    items.push({ type:"glow", pos:[x,floor,PORTAL_Z-2], size:[30,.35], dim:show*.14 });
    out.hot.portals = { x, y:py, gap:L.portalGap };
  }

  /* 05 Connect: through the open C into a living network. */
  const a4 = CH[4];
  if (t > a4+.02 && t < a4+1.45)
    letter(items, "C", [x,0,-445], { scale:1.3, rot:[0, smx*.05 - .12*(1-ss(a4,a4+.8,t)), -.05], dim:ss(a4+.02,a4+.36,t), fog:.006 });
  const netDim = ss(a4+.95, a4+1.6, t)*(1-ss(FIN+.25, FIN+1.1, t));
  if (netDim > .01)
    items.push({ type:"net", pos:[x,0,-496], rot:[Math.sin(time*.07)*.08 + smy*.06, time*.035 + t*.12 + smx*.12, 0], dim:netDim*.5 });
  if (t > a4+1.1 && t < FIN){
    const m = L.monoC, show = ss(a4+1.1, a4+1.8, t);
    const pos = [x+m.x, m.y, -500];
    const rot = [Math.sin(time*.2)*.07, -.5 + (t-a4-1.6)*.3 + smx*.2, 0];
    letter(items, "C", pos, { scale:m.s, rot, dim:show, fog:.004 });
    items.push({ type:"glow", pos:[pos[0],pos[1],-512], size:[18*m.s,18*m.s], dim:show*.08 });
    out.hot.mono = { pos };
  }

  /* Finale: the five letters fly home and become XOTIC again. */
  if (t >= FIN){
    const from = { X:[-34,15,-24], O:[-12,-22,14], T:[2,26,-18], I:[20,-18,18] };
    Object.entries(L.word).forEach(([name, p], i) => {
      const k = ss(FIN+i*.07, FIN+.9+i*.07, t);
      const home = [x+p[0], p[1], -500];
      let start, rot0, s0 = 1;
      if (name === "C"){ const m = L.monoC; start = [x+m.x, m.y, -500]; rot0 = [0, -.5 + (FIN-a4-1.6)*.3, 0]; s0 = m.s; }
      else { start = [home[0]+from[name][0], home[1]+from[name][1], -500+from[name][2]]; rot0 = [1.6*(i%2?-1:1), 2.4-i, .7*(i%2?1:-1)]; }
      const pos = start.map((v,n) => mix(v, home[n], k));
      pos[1] += Math.sin(time*.55+i*1.3)*.16*k;
      const rot = [mix(rot0[0],smy*.05 + Math.sin(time*.31+i)*.018,k), mix(rot0[1],smx*.09 + Math.sin(time*.23+i*2)*.035,k), mix(rot0[2],0,k)];
      const dim = name === "C" ? 1 : ss(0,.5,k);
      letter(items, name, pos, { rot, scale:mix(s0,1,k), dim, fog:0 });
    });
    items.push({ type:"glow", pos:[x,0,-520], size:[44,17], dim:.07*ss(FIN+.5,FIN+1.4,t) });
    items.push({ type:"ribbons", pos:[x,-2,-548], span:170, amp:10, width:2.4, dim:.3*ss(FIN+.3,FIN+1.2,t), fog:.003 });
  }
  return out;
}

/* ---------- One frame ---------- */
function draw(dt){
  const L = layout;
  const built = scene();
  const c = track(t);
  let px = c[0], py = c[1], pz = c[2], lx = c[3], ly = c[4], lz = c[5], fov = c[6];

  // On tall screens the camera walks along the monoliths and the doorways.
  if (L.tall){
    const a2 = CH[2], a3 = CH[3];
    const slabs = L.slabGap*2*(-ss(a2+1.35, a2+1.95, t) + 2*clamp((t-a2-2.2)/.75) - ss(a2+2.96, a2+3.4, t));
    // The doorways are visited one at a time, with a pause at each.
    const doors = L.portalGap*(-ss(a3+1.35, a3+1.95, t) + ss(a3+2.28, a3+2.44, t) + ss(a3+2.62, a3+2.78, t) - ss(a3+2.96, a3+3.4, t));
    const pan = slabs + doors;
    px += pan; lx += pan;
  }
  // Parallax: a few degrees of looking around with the mouse.
  const reach = Math.min(1.8, Math.max(.35, Math.abs(pz-lz)/40));
  px += smx*1.1*reach; py -= smy*.7*reach;

  if (dive){
    dive.k = Math.min(1, dive.k + dt/.85);
    const k = dive.k*dive.k*(3-2*dive.k);
    const gx = L.cx + (dive.i-1)*L.portalGap, gy = L.portalY;
    px = mix(px, gx, k); py = mix(py, gy, k); pz = mix(pz, PORTAL_Z+1.5, k*k);
    lx = mix(lx, gx, k); ly = mix(ly, gy, k);
  }

  const roll = Math.sin(clamp((t-CH[1]-.7)/1)*Math.PI)*.22 + Math.sin(clamp((t-CH[3]-.95)/.7)*Math.PI)*-.05;
  const blur = bell(t,CH[0]+1.22,.3)*.1 + bell(t,CH[1]+1.2,.42)*.1 + bell(t,CH[2]+1.3,.3)*.07
             + bell(t,CH[3]+1.28,.26)*.12 + bell(t,CH[4]+1.22,.32)*.12;
  const flash = bell(t, CH[3]+1.3, .1)*.72;
  const bg = sky(t);
  bg.shift = [smx*.02 + t*.012, -smy*.015];

  engine.frame({
    camera:{ pos:[px,py,pz], target:[lx,ly,lz], fov, roll },
    time:clock,
    envRot:.3*Math.sin(t*1.15) + .16*Math.sin(clock*.17) + smx*.42 - (1-intro)*2.2,
    envGain:.45 + .55*ss(0,.8,intro),
    fog:.0085,
    px:engine.height/900,
    dust:bg.dust,
    bg,
    items:built.items,
    post:{ blur, flash, fade:Math.max(jumpFade, dive ? ss(.55,1,dive.k) : 0), bloom:.3 + blur*1.2 + flash*.4 }
  });
  hotspots(built.hot);
}

/* ---------- HTML that follows 3D objects ---------- */
function place(el, a, b){
  const w = stage.clientWidth, h = stage.clientHeight;
  el.style.transform = `translate3d(${a.x*w}px,${a.y*h}px,0)`;
  el.style.width = Math.max(0,(b.x-a.x)*w) + "px";
  el.style.height = Math.max(0,(b.y-a.y)*h) + "px";
}
function hotspots(h){
  const s = h.slabs, slabsOn = !!s && t > CH[2]+1.85 && t < CH[2]+3.05;
  ui.slabs.classList.toggle("on", slabsOn);
  if (slabsOn) ui.slabEls.forEach((el, i) => {
    const cx = s.x + (i-2)*s.gap;
    const a = engine.project(cx-3, s.y+4.45, SLAB_Y), b = engine.project(cx+3, s.y-4.45, SLAB_Y);
    place(el, a, b);
    el.style.visibility = b.x > .02 && a.x < .98 ? "" : "hidden";
  });
  const p = h.portals, portalsOn = !!p && t > CH[3]+1.85 && t < CH[3]+3.05;
  // On wide screens each description stands under its own doorway.
  if (p) ui.doorEls.forEach((el, i) => {
    el.style.left = layout.tall ? "" : ((engine.project(p.x + (i-1)*p.gap, p.y, PORTAL_Z).x - .095)*100).toFixed(2) + "%";
  });
  ui.portals.classList.toggle("on", portalsOn);
  if (portalsOn) ui.portalEls.forEach((el, i) => {
    const cx = p.x + (i-1)*p.gap, z = PORTAL_Z + (i===1 ? -1.5 : 0);
    place(el, engine.project(cx-3.1, p.y+5, z), engine.project(cx+3.1, p.y-5, z));
  });
}

/* ---------- Text that appears at planned moments ---------- */
function captureText(){
  ui.groups = $$("[data-scene]", root).map(el => {
    const id = el.dataset.scene;
    const base = id === "open" ? 0 : id === "finale" ? FIN : CH[Number(id)];
    const items = $$("[data-in]", el).map(node => ({
      node, from:+node.dataset.in, to:node.dataset.out ? +node.dataset.out : (id === "open" || id === "finale" ? 99 : 2.92),
      tfrom:node.dataset.tin ? +node.dataset.tin : null, tto:node.dataset.tout ? +node.dataset.tout : null,
      chars:node.hasAttribute("data-letters") ? split(node) : null, last:-1
    }));
    return { el, base, items, on:null, open:id === "open", end:id === "finale" };
  });
}
// Wraps each letter so headlines can rise one character at a time.
function split(node){
  const words = node.textContent.trim().split(/\s+/);
  node.setAttribute("aria-label", words.join(" "));
  node.textContent = "";
  const chars = [];
  words.forEach((word, w) => {
    const holder = document.createElement("span"); holder.className = "word"; holder.setAttribute("aria-hidden","true");
    for (const ch of word){ const s = document.createElement("span"); s.textContent = ch; holder.append(s); chars.push(s); }
    node.append(holder); if (w < words.length-1) node.append(" ");
  });
  return chars;
}
function text(){
  for (const g of ui.groups){
    const u = t - g.base;
    const on = g.open ? t < .75 : g.end ? u > -.1 : u > -.15 && u < 3.3;
    if (on !== g.on){ g.on = on; g.el.classList.toggle("on", on); }
    if (!on) continue;
    for (const it of g.items){
      const tall = layout && layout.tall;
      const from = tall && it.tfrom !== null ? it.tfrom : it.from;
      const to = tall && it.tto !== null ? it.tto : it.to;
      const enter = ss(from, from+.32, u), exit = ss(to, to+.22, u);
      const a = g.open && from <= 0 ? 1-exit : enter*(1-exit);
      const key = Math.round(a*200) + Math.round(u*60)*1000;
      if (key === it.last) continue;
      it.last = key;
      const st = it.node.style;
      if (it.node.className === "shade"){ st.opacity = a.toFixed(3); continue; }
      st.opacity = it.chars ? (1-exit).toFixed(3) : a.toFixed(3);
      st.visibility = a < .004 ? "hidden" : "";
      st.transform = `translate3d(0,${((1-enter)*(from > 0 ? 34 : 0) - exit*34).toFixed(1)}px,0)`;
      if (it.chars) it.chars.forEach((c, i) => {
        const k = ss(from + i*.028, from + .34 + i*.028, u);
        c.style.transform = `translate3d(0,${((1-k)*112).toFixed(1)}%,0)`;
      });
    }
  }
}

/* ---------- Scroll, HUD and loop ---------- */
const screenH = () => stage.offsetHeight || innerHeight;
const target = () => clamp((scrollY - root.offsetTop)/screenH(), 0, END);
J.pubTop = () => root.offsetTop + root.offsetHeight - screenH();
J.covered = () => !root.offsetHeight || scrollY >= J.pubTop() - 2;

let hudState = "";
function hud(){
  let now = -1;
  CH.forEach((a, i) => { if (t >= a+.45) now = i; });
  if (t >= FIN+.2) now = 5;
  const state = [t > .45, now, t > FIN+.55].join();
  if (state !== hudState){
    hudState = state;
    root.classList.toggle("moving", t > .45);
    root.classList.toggle("finishing", t > FIN+.55);
    ui.rail.forEach((b, i) => i === now ? b.setAttribute("aria-current","step") : b.removeAttribute("aria-current"));
  }
  ui.rail.forEach((b, i) => b.style.setProperty("--p", clamp((t-CH[i])/3).toFixed(3)));
  ui.line.style.transform = `scaleX(${clamp(t/(FIN+1.4)).toFixed(4)})`;
}

function tick(now){
  raf = 0;
  if (!shown || document.hidden) return;
  if (J.covered()){ t = END; return; }
  const dt = Math.min(.05, last ? (now-last)/1000 : .016);
  // Slow devices: lower the resolution step by step until it runs smoothly.
  if (last && !params.has("q")){
    slow += Math.min(100, now-last); frames++;
    if (frames === 40){
      if (slow/frames > 27 && quality > .5){ quality = Math.max(.5, quality*.8); if (quality < .7) engine.lower(); size(); }
      slow = frames = 0;
    }
  }
  last = now; clock += dt;
  if (intro < 1) intro = Math.min(1, intro + dt/2.6);
  const goal = target();
  t += (goal - t)*(1 - Math.exp(-dt*7.5));
  if (Math.abs(goal - t) < .0004) t = goal;
  smx += (mx - smx)*(1 - Math.exp(-dt*3)); smy += (my - smy)*(1 - Math.exp(-dt*3));
  jumpFade += (fadeTarget - jumpFade)*(1 - Math.exp(-dt*14));
  hoverAmt += ((hoverSlab >= 0 ? 1 : 0) - hoverAmt)*(1 - Math.exp(-dt*6));
  for (let i=0;i<3;i++) hot[i] += ((hotPortal === i ? 1 : 0) - hot[i])*(1 - Math.exp(-dt*7));

  // The stage can change size (rotation, toolbar, window) without telling us.
  if (canvas.clientWidth !== ui.w || canvas.clientHeight !== ui.h || engine.width !== ui.bw) size();
  text(); hud(); draw(dt);
  raf = requestAnimationFrame(tick);
}
J.wake = () => { if (J.mode === "live" && !raf && shown){ last = 0; raf = requestAnimationFrame(tick); } };
// Called by the router when a reading page replaces the journey.
J.show = on => { shown = on; if (on){ t = target(); J.wake(); } else if (raf){ cancelAnimationFrame(raf); raf = 0; } };

function size(){
  const w = canvas.clientWidth, h = canvas.clientHeight;
  if (!w || !h) return;
  const small = Math.min(innerWidth, innerHeight) < 700;
  const dpr = Math.min(devicePixelRatio || 1, small ? 1.5 : 1.6)*quality;
  engine.resize(w*dpr, h*dpr);
  ui.w = w; ui.h = h; ui.bw = engine.width;
  const aspect = w/h;
  if (!layout || Math.abs(layout.aspect - aspect) > .02){ layout = makeLayout(aspect); track = makeTrack(makeKeys(layout)); }
}

/* ---------- Moving around ---------- */
let jumping = 0;
function cut(then){
  // Dip to black so long jumps never show the camera tearing through the world.
  if (J.mode !== "live") return then();
  clearTimeout(jumping);
  fadeTarget = 1;
  jumping = setTimeout(() => { then(); t = target(); fadeTarget = 0; J.wake(); }, J.covered() ? 0 : 230);
}
J.goChapter = i => {
  if (J.mode !== "live"){ $(`[data-scene="${i}"]`, root).scrollIntoView({ behavior:"auto" }); return; }
  cut(() => scrollTo({ top:root.offsetTop + (REST[i] - (layout.tall ? .4 : 0))*screenH(), behavior:"instant" }));
};
J.begin = () => { dive = null; cut(() => scrollTo({ top:0, behavior:"instant" })); };
J.jump = time => { scrollTo({ top:root.offsetTop + time*screenH(), behavior:"instant" }); t = target(); jumpFade = fadeTarget = 0; intro = 1; J.wake(); };

/* ---------- Stills: a single 3D letter drawn into a normal canvas ---------- */
J.still = (name, out, o={}) => {
  if (!engine || !out.clientWidth) return false;
  const dpr = Math.min(devicePixelRatio || 1, 1.5);
  const w = Math.round(out.clientWidth*dpr), h = Math.round(out.clientHeight*dpr);
  const items = [], whole = name === "XOTIC";
  if (whole) Object.entries(E.LETTERS).filter(([n]) => "XOTIC".includes(n)).forEach(([n]) => {
    const p = { X:[-18.1,0], O:[-7.2,0], T:[3.4,0], I:[10.7,0], C:[18.2,0] }[n];
    letter(items, n, [p[0],p[1],0], { rot:[0,.08,0] });
  }); else letter(items, name, [0,0,0], { rot:name === "I" ? [.3,-.75,-.42] : [.05, -.42, 0] });
  const aspect = w/h, tan = Math.tan(15*Math.PI/180);
  const dist = whole ? Math.max(24/(tan*aspect), 30) : Math.max(27, 6.6/(tan*aspect));
  engine.resize(w, h);
  engine.frame({ camera:{ pos:[0, whole?0:-1, dist], target:[0,0,0], fov:30 }, time:o.time || 5, envRot:o.env === undefined ? .25 : o.env,
    fog:0, px:h/900, items, envGain:1.35, bg:{ glow:[.55,.55,.42,.06], smoke:.4 }, post:{ bloom:.4 } });
  out.width = w; out.height = h;
  out.getContext("2d").drawImage(canvas, 0, 0, w, h);
  return true;
};

/* A flat chrome letter for browsers without WebGL 2. */
let gradientId = 0;
J.svgLetter = name => {
  const half = { X:4.5, O:4.5, T:4.2, I:1.2, C:4.4 };
  const gap = 1.9, names = name === "XOTIC" ? ["X","O","T","I","C"] : [name];
  const id = "chrome" + (gradientId++);
  let x = 0, paths = "";
  for (const n of names){
    const cx = x + half[n];
    const d = pts => "M" + pts.map(([a,b]) => `${(cx+a).toFixed(2)} ${(5-b).toFixed(2)}`).join("L") + "Z";
    for (const part of E.LETTERS[n].parts){
      const s = E.SHAPES[part];
      // The ring's hole is drawn with the opposite winding so it stays open.
      paths += `<path d="${d(s.o)}${s.i ? d(s.i.slice().reverse()) : ""}"/>`;
    }
    x += half[n]*2 + gap;
  }
  return `<svg viewBox="-.2 -.2 ${(x-gap+.4).toFixed(2)} 10.4" aria-hidden="true"><defs><linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="1.6" y2="10">
    <stop offset="0" stop-color="#fff"/><stop offset=".34" stop-color="#8d8d8d"/><stop offset=".49" stop-color="#f4f4f4"/>
    <stop offset=".52" stop-color="#2a2a2a"/><stop offset=".8" stop-color="#a5a5a5"/><stop offset="1" stop-color="#fff"/></linearGradient></defs>
    <g fill="url(#${id})">${paths}</g></svg>`;
};

/* ---------- Static version: reduced motion, or no WebGL ---------- */
function goStatic(why){
  J.mode = why;
  if (raf){ cancelAnimationFrame(raf); raf = 0; }
  root.classList.remove("live");
  document.body.classList.remove("cinema");
  root.classList.add("static");
  $$("[data-scene]", root).forEach(el => { el.classList.add("on"); $$("[data-in]", el).forEach(n => n.removeAttribute("style")); });
  $$("[data-figure]", root).forEach(fig => {
    const name = fig.dataset.figure;
    fig.innerHTML = "";
    if (why === "still"){
      const c = document.createElement("canvas"); c.setAttribute("aria-hidden","true"); fig.append(c);
      requestAnimationFrame(() => { if (!J.still(name, c)) fig.innerHTML = J.svgLetter(name); });
    } else fig.innerHTML = J.svgLetter(name);
  });
}

function makeEngine(el){
  try { return E && E.create(el, { low:Math.min(screen.width, screen.height) < 700 || (navigator.deviceMemory || 8) <= 3 }); }
  catch (error){ console.warn("XOTIC: 3D is unavailable, showing the flat version.", error); return null; }
}

/* ---------- Start ---------- */
J.init = ({ reduced }) => {
  root = $("#journey"); stage = $("#stage"); canvas = $("#gl");
  ui.rail = $$("[data-chapter]", root);
  ui.line = $("#jline");
  ui.slabs = $("#slabs"); ui.slabEls = $$("[data-slab]", ui.slabs);
  ui.portals = $("#portals"); ui.portalEls = $$("[data-portal]", ui.portals);
  ui.doorEls = $$("[data-door]", root);
  captureText();

  if (params.has("flat")){ goStatic("flat"); return; }
  engine = makeEngine(canvas);
  if (!engine){ goStatic("flat"); return; }
  if (reduced){ goStatic("still"); return; }

  J.mode = "live";
  root.classList.add("live");
  document.body.classList.add("cinema");
  if (params.has("q")) quality = +params.get("q") || 1;
  size();
  t = target();
  intro = t < .3 && !params.has("still") ? 0 : 1;

  canvas.addEventListener("webglcontextlost", e => { e.preventDefault(); engine = null; goStatic("flat"); });
  addEventListener("scroll", J.wake, { passive:true });
  // Keep your place in the story when the window is resized or the phone is turned.
  let stageH = screenH();
  addEventListener("resize", () => {
    const h = screenH();
    if (Math.abs(h - stageH) > 2 && shown && !document.body.classList.contains("at-publication"))
      scrollTo({ top:root.offsetTop + t*h, behavior:"instant" });
    stageH = h; size(); J.wake();
  });
  document.addEventListener("visibilitychange", J.wake);
  addEventListener("pointermove", e => {
    if (e.pointerType !== "mouse") return;
    mx = e.clientX/innerWidth*2 - 1; my = e.clientY/innerHeight*2 - 1;
  }, { passive:true });

  ui.slabEls.forEach((el, i) => {
    const track_ = e => {
      const r = el.getBoundingClientRect();
      hoverSlab = i;
      hoverAt = e && e.clientX ? [((e.clientX-r.left)/r.width - .5), -((e.clientY-r.top)/r.height - .5)*1.4] : [0,0];
    };
    el.addEventListener("pointermove", track_);
    el.addEventListener("focus", () => track_());
    el.addEventListener("pointerleave", () => { if (hoverSlab === i) hoverSlab = -1; });
    el.addEventListener("blur", () => { if (hoverSlab === i) hoverSlab = -1; });
  });
  ui.portalEls.forEach((el, i) => {
    const on = () => hotPortal = i, off = () => { if (hotPortal === i) hotPortal = -1; };
    el.addEventListener("pointerenter", on); el.addEventListener("focus", on);
    el.addEventListener("pointerleave", off); el.addEventListener("blur", off);
    el.addEventListener("click", e => {
      if (e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault();
      // Fly through the doorway, then open that part of the publication.
      dive = { i, k:0 };
      setTimeout(() => { location.hash = el.getAttribute("href"); dive = null; }, 880);
    });
  });
  J.wake();
};
})();

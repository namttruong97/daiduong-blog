// @ts-nocheck -- Pixel-art engine ported 1:1 from the UX Pilot design
// "daiduong-blog - Trang chu" (v2). The engine body is left untyped to stay a
// faithful port; createSeaScene / SeaScene below are the typed public surface.
/* =========================================================
   SEA WINDOW SCENE — 16-bit pixel engine (low-res canvas)
   Fisherman on a palm island catches boardgame boxes; a passing
   container ship leaves a wake whose swells rock the island and topple
   the stack into the sea.
   A fish school swims by; across the water a family of sea otters plays
   on a driftwood island — climbing up, diving off, swimming laps.
   ========================================================= */

export interface SeaScene {
  setPaused(paused: boolean): void;
  destroy(): void;
}

/** Where to pin the island name labels, in CSS px relative to the canvas. */
export interface IslandAnchor {
  x: number;
  y: number;
}

export function createSeaScene(
  canvas: HTMLCanvasElement,
  opts: { paused?: boolean; onLayout?: (islands: IslandAnchor[]) => void } = {},
): SeaScene {
  const host = canvas.parentElement as HTMLElement;
  const ctx = canvas.getContext('2d') as CanvasRenderingContext2D;

  const PAL = {k:'#1E1A2E',w:'#FFFFFF',c:'#FFF6E0',s:'#F2C39B',S:'#D9946A',h:'#F2D27A',H:'#C9952A',r:'#C8432F',R:'#8E2A1E',
    o:'#E07A2E',y:'#F6C445',e:'#D8D4CC',E:'#9A958C',N:'#4E2E16',n:'#7A4A2A',u:'#C9DCE8',U:'#8FA9B8',B:'#2A3F6E',g:'#5DA83A'};
  function sprite(rows){
    const w = Math.max(...rows.map(r => r.length)), h = rows.length;
    const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
    rows.forEach((r,j) => [...r].forEach((ch,i) => { if (PAL[ch]) { x.fillStyle = PAL[ch]; x.fillRect(i,j,1,1); } }));
    return c;
  }
  function flip(cv){ const c = document.createElement('canvas'); c.width = cv.width; c.height = cv.height; const x = c.getContext('2d'); x.translate(cv.width,0); x.scale(-1,1); x.drawImage(cv,0,0); return c; }
  function rng(seed){ return function(){ seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const R = Math.random, rand = (a,b) => a + R()*(b-a);

  /* ---------- sprites ---------- */
  // fisherman standing, walking to / from the house (2 frames, faces left)
  const STAND_TOP = [".....kkkkk....","....khhhhhk...","...khhhhhhhk..",".kHHHHHHHHHHk.","...ksssNNNk...","...kskssNNk...","...kssssssk...","....keeeek....","...krrrrrrk...","..krrrrrrrrk..","..srrrRrrrrs..","...kBBBBBBk...","...kBBkkBBk..."];
  const FISHER_WALK = [sprite([...STAND_TOP, "...kBBk.kBBk..","..kNNNk.kNNNk."]), sprite([...STAND_TOP, "....kBBkBBk...","....kNNkNNk..."])];
  const FISHER_WALK_R = FISHER_WALK.map(flip);
  // fisherman standing up, fists raised, shouting
  const FISHER_ANGRY = sprite([
    ".....kkkkk....","....khhhhhk...","...khhhhhhhk..",".kHHHHHHHHHHk.",
    "ss.ksssNNNk.ss","ss.kkssNNNk.ss",".r.ksksNNNk.r.",".r.kRRssNk.r..",
    ".rr.keeeek.rr.","..rkrrrrrrkr..","...krrrrrrk...","...krrRrrrk...",
    "...kBBBBBBk...","...kBBkkBBk...","...kBBk.kBBk..","..kNNNk.kNNNk."]);
  const FISHER = sprite([
    "....kkkkk...","...khhhhhk..","..khhhhhhhk.","kHHHHHHHHHHk","..ksssNNNk..","..kskssNNk..","..kssssssk..","...keeeek...",
    "..krrrrrrk..",".ssrrrrrrrk.","sskrrrrrrrk.","..krrRrrrrk.","..kBBBBBBBBk",".kBBBkkkkkk.",".kNNk......."]);
  // school fish (swim under the surface) — orange & gold variants
  const SFISH = sprite(["o..oooo.","ooooooko","o..oooo."]); const SFISH_L = flip(SFISH);
  const SFISH_G = sprite(["y..yyyy.","yyyyyyky","y..yyyy."]); const SFISH_GL = flip(SFISH_G);
  // sea otter floating on its back, holding a little die (2 paddling frames)
  const OTTER = [
    sprite(["..n.ncc.nnn.",".nnnnkcnnkSn","nnSSSSSnnSSn",".nnnnnnnnnn."]),
    sprite(["...n.cc..nnn",".nnnnkcnnkSn","nnSSSSSnnSSn",".nnnnnnnnnn."]),
  ];
  const OTTER_L = OTTER.map(flip);
  // otter swimming (head up, back just above the water)
  const OT_SWIM = sprite(["........nnn.","..nnnn.nnnkn","nnnnnnnnnSSk",".nnnnnnnnnn."]); const OT_SWIM_L = flip(OT_SWIM);
  // otter walking on the logs (2 frames)
  const OT_WALK = [
    sprite([".........nnn.","...nnnnnnnnkn","nnnnnnnnnnSSk","..nnSSSSSnnn.","...n.n...n.n."]),
    sprite([".........nnn.","...nnnnnnnnkn","nnnnnnnnnnSSk","..nnSSSSSnnn.","....nn...nn.."]),
  ];
  const OT_WALK_L = OT_WALK.map(flip);
  // otter standing upright, looking out to sea
  // otter curled up asleep on the logs
  const OT_SLEEP = sprite(["....nnnn..","..nnnnnnnn",".nnSSSnnkn","nnnnnnnnnn"]); const OT_SLEEP_L = flip(OT_SLEEP);
  const OT_SIT = sprite(["..nnn..",".nknkn.",".nSSSn.","..SkS..",".nnSnn.","nnSSSnn",".nSSSn.",".nnnnn.","nn...nn"]);
  // otter mid-dive, stretched out
  const OT_DIVE = sprite(["...........nn.","nn..nnnnnnnnkn",".nnnnnSSSSnnSk","..n........n.."]); const OT_DIVE_L = flip(OT_DIVE);
  const GULL = [sprite(["E......E..",".wE..Ew...","..wwwwwwky","...eeeee.."]), sprite(["..........","..wwwwwwky",".wE..Ew...","E......E.."])];
  const GULL_L = GULL.map(flip);
  const FISH = sprite(["u..uuuu.","uuuuuuku","u..UUUU."]); const FISH_L = flip(FISH);
  const BUOY = sprite(["..k..",".kyk.",".kkk.","krrrk","kwwwk","krrrk","kwwwk",".kkk."]);
  const BOAT = sprite(["....k....","....kw...","....kww..","....kwww.","....kwwww","....k....","nnnnnnnnn",".nnnnnnn."]);
  const BOX_COLS = [['#E07A2E','#A8521C','#FFF6E0'],['#3B83C4','#2A4F86','#F6C445'],['#C8432F','#8E2A1E','#FFF6E0'],['#3E7A2B','#2B5A1E','#F6C445'],['#F6C445','#C9952A','#C8432F'],['#6B4FA0','#45307A','#FFF6E0'],['#B5643A','#7E4220','#FFF6E0'],['#5DA83A','#3E7A2B','#FFF6E0']];
  const BOX_SIZES = [[8,5],[7,4],[9,5],[7,6],[8,4],[6,5],[9,4]];
  function makeBox(){
    const [w,h] = BOX_SIZES[R()*BOX_SIZES.length|0], [a,b,c] = BOX_COLS[R()*BOX_COLS.length|0];
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d');
    g.fillStyle = '#1E1A2E'; g.fillRect(0,0,w,h);
    g.fillStyle = a; g.fillRect(1,1,w-2,h-2);
    g.fillStyle = 'rgba(255,255,255,.4)'; g.fillRect(1,1,w-2,1);
    g.fillStyle = b; g.fillRect(1,h-2,w-2,1);
    g.fillStyle = c; g.fillRect(2, h > 4 ? 2 : 1, Math.max(2,(w-4)>>1), 1);
    if (h > 5){ g.fillStyle = c; g.fillRect(w-3,3,1,1); }
    return cv;
  }
  function makeShip(){
    const w = 46, h = 18, cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d');
    const r = (x,y,ww,hh,c) => { g.fillStyle = c; g.fillRect(x,y,ww,hh); };
    // funnel
    r(34,1,4,5,'#C8432F'); r(34,1,4,1,'#1E1A2E'); r(34,3,4,1,'#FFF6E0');
    // bridge
    r(29,4,12,1,'#1E1A2E'); r(29,5,12,5,'#FFFFFF'); r(29,5,1,5,'#1E1A2E'); r(40,5,1,5,'#1E1A2E');
    for (let x=31; x<39; x+=2) r(x,7,1,1,'#2A3F6E');
    // containers = boardgame-box colours
    const cols = ['#E07A2E','#3B83C4','#F6C445','#3E7A2B','#C8432F','#6B4FA0'];
    for (let row=0; row<2; row++) for (let c=0; c<5; c++){
      if (row === 1 && (c === 0 || c === 3)) continue;
      const x = 3 + c*5, y = 7 - row*3, col = cols[(c*2 + row*3) % cols.length];
      r(x,y,5,3,'#1E1A2E'); r(x,y,4,3,col); r(x,y,4,1,'rgba(255,255,255,.35)');
    }
    // hull (bow on the right)
    for (let y=10; y<17; y++){
      const k = y - 10, x0 = k < 2 ? 1 : 2 + Math.floor((k-2)/2), x1 = 45 - k;
      r(x0, y, x1 - x0, 1, y === 10 ? '#1E1A2E' : y < 14 ? '#2A3F6E' : y < 16 ? '#C8432F' : '#8E2A1E');
    }
    for (let x=7; x<38; x+=5) r(x,12,1,1,'#FFF6E0');
    r(0,10,1,4,'#1E1A2E');
    return cv;
  }
  let SHIP = null;

  const GLYPH = {'!':['1','1','1','0','1'], '?':['111','001','010','000','010'], '♪':['011','010','010','110','110'], '#':['01010','11111','01010','11111','01010'], '.':['0','0','0','0','1']};

  /* ---------- themes ---------- */
  const THEMES = {
    day:{ sky:['#4FA3DD','#5FAEE2','#72B9E6','#88C5EB','#A0D1EF','#B9DDF1','#D4E9EF','#F6E7C2'],
      sea:['#86CBE6','#6CBADD','#56A8D2','#4596C6','#3884B7','#2E72A6','#265F92'],
      hi:'#DDF3FB', foam:'#FFFFFF', isl:'#8DB4C2', islTop:'#79AC77', cloud:['#FFFFFF','#F4FAFD','#D4EAF6'],
      refl:'#FFF4C8', line:'rgba(255,255,255,.9)', shade:0, night:false },
    night:{ sky:['#120E26','#161230','#1B1539','#211A43','#281F4D','#2F2558','#382C63','#46386F'],
      sea:['#45549A','#3A4888','#313D78','#2A3468','#232C5A','#1D244D','#171E41'],
      hi:'#8090DA', foam:'#DCE3FF', isl:'#252A54', islTop:'#2B3A5C', cloud:['#5E5594','#514883','#423A6E'],
      refl:'#ECE8FF', line:'rgba(210,218,255,.7)', shade:.4, night:true }
  };
  let TH = THEMES.day;

  /* ---------- scene state ---------- */
  let islandShake = 0, doorX = 0, houseW = 0, houseTopY = 0, flags = [], logI = null, logCv = null, logShake = 0, logTop = [], ottersW = 0, schoolW = 0, houseX = 0, palmXs = [], chimneyX = 0, chimneyTop = 0, shipWL = 0, swells = [];
  let W, H, hz, ry, sillTop, laneY, fw = 3, th = 4, cw, rw, rh, rx0, rockTop = [], manX, manY, stackX, stackBase, bobX, bobY, sunX, sunY, lights = [], fade = null;
  let bg, frameCv, rockCv, clouds = [], cloudImgs = [], sparkles = [], school = null, otters = [], ship = null, gulls = [], stars = [], boat, buoy, fish = null, fishT = 4, shoot = null, shootT = 6;
  let falling = [], parts = [], t = 0, last = performance.now(), visible = true;
  const G = { mode:'wait', timer:2, stack:[], thresh:5, fly:null, note:0, init:false };

  function makeCloud(w,h,seed,cols){
    const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); const fill = new Set();
    [[w*.3,h*.62,h*.38],[w*.55,h*.45,h*.48],[w*.75,h*.65,h*.32],[w*.15,h*.72,h*.25],[w*.88,h*.75,h*.22]].forEach(([cx,cy,r]) => {
      for (let y=0;y<h;y++) for (let x=0;x<w;x++) if ((x-cx)**2 + (y-cy)**2 <= r*r && y < h-1) fill.add(x+','+y);
    });
    fill.forEach(p => { const [x,y] = p.split(',').map(Number); g.fillStyle = y > h*.68 ? cols[2] : (!fill.has(x+','+(y-1)) ? cols[0] : cols[1]); g.fillRect(x,y,1,1); });
    return c;
  }

  const topAt = x => rockTop[Math.max(0, Math.min(rw-1, Math.round(x - rx0)))];

  function buildBg(){
    const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); const Rs = rng(11);
    const px = (x,y,col) => { g.fillStyle = col; g.fillRect(Math.round(x),Math.round(y),1,1); };
    const rect = (x,y,w,h,col) => { g.fillStyle = col; g.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h)); };
    const disc = (cx,cy,r,col) => { g.fillStyle = col; for (let y=-r;y<=r;y++){ const hw = Math.floor(Math.sqrt(r*r-y*y)); g.fillRect(Math.round(cx-hw),Math.round(cy+y),hw*2+1,1); } };

    // sky
    const sky = TH.sky, bh = hz / sky.length;
    sky.forEach((col,i) => rect(0, Math.floor(i*bh), W, Math.ceil(bh)+1, col));
    for (let i=1;i<sky.length;i++){ const y = Math.floor(i*bh); for (let x=0;x<W;x+=2){ px(x,y-1,sky[i]); px(x+1,y,sky[i-1]); } }
    // stars
    if (TH.night){ for (let i=0;i<W*0.35;i++) px(Rs()*W, Rs()*hz*0.8, Rs() < .3 ? '#FFF6E0' : '#8E86B8'); }
    // sun / moon
    if (TH.night){
      disc(sunX,sunY,7,'#3A3070'); disc(sunX,sunY,5,'#FFF6E0');
      px(sunX-2,sunY-1,'#E2DCC6'); px(sunX+1,sunY+2,'#E2DCC6'); px(sunX+2,sunY-2,'#E2DCC6'); px(sunX-1,sunY+1,'#E2DCC6');
    } else {
      disc(sunX,sunY,9,'#FBEBB4'); disc(sunX,sunY,6,'#FFF3C4'); disc(sunX,sunY,4,'#FFFBE8');
    }
    // far islands — Trường Sa (left) and Hoàng Sa (right), each flying the Vietnamese flag
    const veg = TH.night ? '#2B3A5C' : '#5E9A62', vegHi = TH.night ? '#34466B' : '#79AC77';
    const sand = TH.night ? '#3A4070' : '#E9DDB4';
    const farPalm = (x, base, h, lean) => {
      for (let j=0;j<h;j++) px(x + (j > h*0.6 ? lean : 0), base - j, TH.night ? '#3A2C3C' : '#7A6A52');
      const tx = x + lean, ty = base - h;
      [[-2,1],[-1,0],[0,-1],[1,0],[2,1],[-3,2],[3,2]].forEach(([dx,dy]) => px(tx+dx, ty+dy, dx % 2 ? veg : vegHi));
    };
    const islandShape = (cx, hw, hgt) => {
      const tops = {};
      for (let x = Math.round(cx-hw); x <= cx+hw; x++){
        const d = (x-cx)/hw, hh = Math.round(Math.min(hgt, (hgt+2)*Math.sqrt(Math.max(0,1-d*d))) + Math.sin(x*0.7)*0.4);
        if (hh > 0){ rect(x, hz-hh, 1, hh, TH.isl); px(x, hz-hh, TH.islTop); px(x, hz-1, sand); tops[x] = hz-hh; }
      }
      return x => tops[Math.round(x)] ?? hz;
    };
    flags = []; lights = [];
    const K = '#1E1A2E', WHITE = TH.night ? '#B8B2D0' : '#FFFFFF', RED = TH.night ? '#8E2A1E' : '#C8432F';
    /* Lighthouse with the national flag flying from a short mast on its roof. */
    const lighthouse = (x, base, h, striped, big, cx) => {
      for (let i=0;i<h;i++) rect(x, base - h + i, 3, 1, striped ? (Math.floor(i/2) % 2 ? K : WHITE) : (i < 2 ? RED : WHITE));
      const ly = base - h - 2;
      rect(x-1, ly, 5, 2, K); px(x+1, ly, TH.night ? '#F6C445' : '#FFF3C4'); rect(x, ly-1, 3, 1, K);
      const ph = big ? 7 : 6;
      rect(x+1, ly-1-ph, 1, ph, TH.night ? '#9A95B0' : '#D8D4CC'); px(x+1, ly-2-ph, '#F6C445');
      lights.push({x:x+1, y:ly, reach: big ? 1 : 0.8});
      flags.push({x:x+2, y:ly-1-ph, big, cx});
    };

    // ── Trường Sa: low, flat coral island — palms, pagoda (chùa), stele, red-topped white lighthouse
    const islCx = W*0.2, islW = Math.max(22, W*0.12), tsTop = islandShape(islCx, islW, 4);
    [-0.85,-0.62,-0.05,0.12,0.55,0.8].forEach((f,i) => farPalm(Math.round(islCx + islW*f), tsTop(islCx + islW*f), 5 + (i % 3), i % 2 ? 1 : -1));
    {
      const cx = Math.round(islCx - islW*0.38), b = tsTop(cx), roof = TH.night ? '#6E2A2A' : '#B33A28', wall = TH.night ? '#8E86B8' : '#F3E2B0';
      rect(cx-4, b-3, 9, 3, wall); rect(cx-1, b-2, 3, 2, TH.night ? '#4A3A5A' : '#8E2A1E');
      rect(cx-5, b-4, 11, 1, roof); px(cx-6, b-5, roof); px(cx+6, b-5, roof);       // lower roof, upturned eaves
      rect(cx-2, b-6, 5, 2, wall); rect(cx-3, b-7, 7, 1, roof); px(cx-4, b-8, roof); px(cx+4, b-8, roof); // upper tier
      px(cx, b-8, TH.night ? '#E0B400' : '#F6C445');                                   // finial
    }
    { const sx = Math.round(islCx + islW*0.62), b = tsTop(sx); rect(sx, b-3, 2, 3, WHITE); px(sx, b-4, WHITE); } // stele
    { const lx = Math.round(islCx + islW*0.3); lighthouse(lx, tsTop(lx+1), 12, false, true, islCx); }

    // ── Hoàng Sa: hilly, forested island with rocky cliffs, offshore rocks, a shrine and a black-and-white lighthouse on the peak
    const i2 = W*0.78, w2 = Math.max(16, W*0.075);
    const forest = TH.night ? '#25334E' : '#4E8A56', forestHi = TH.night ? '#2F4060' : '#6FA86E', forestDk = TH.night ? '#1E2A42' : '#3E7448';
    const rock = TH.night ? '#3A4268' : '#8A949E', rockDk = TH.night ? '#2E355A' : '#6E7882';
    const hsTops = {}, Rh = rng(23);
    for (let x = Math.round(i2-w2); x <= i2+w2; x++){
      const d = (x-i2)/w2; if (Math.abs(d) > 1) continue;
      const shelf = 2*Math.sqrt(1-d*d), qa = (x-(i2-w2*0.25))/(w2*0.5), qb = (x-(i2+w2*0.35))/(w2*0.42);
      const hh = Math.round(Math.max(shelf, 9*Math.max(0,1-qa*qa), 6*Math.max(0,1-qb*qb)));
      if (hh <= 0) continue;
      hsTops[x] = hz - hh;
      for (let y = hz-hh; y < hz; y++){
        const fromTop = y - (hz-hh), cliff = y >= hz-3 && Math.abs(d) > 0.55;
        let c = cliff ? (Rh() < .3 ? rockDk : rock) : (fromTop === 0 ? forestHi : (Rh() < .18 ? forestDk : forest));
        px(x, y, c);
      }
      px(x, hz-1, Math.abs(d) < 0.5 ? sand : rockDk);
    }
    const hsTop = x => hsTops[Math.round(x)] ?? hz;
    // rounded tree crowns along the ridges
    for (let x = Math.round(i2-w2*0.7); x <= i2+w2*0.7; x += 3){
      if (Math.abs(x - (i2 - w2*0.25)) < 2) continue; // keep the peak clear for the lighthouse
      const tp = hsTop(x); if (tp > hz-3) continue;
      rect(x-1, tp-1, 3, 1, forest); px(x, tp-2, forestHi); px(x-1, tp-1, forestHi);
    }
    // offshore rocks with a little surf
    [[Math.round(i2-w2-5),2],[Math.round(i2-w2-2),1],[Math.round(i2+w2+3),2]].forEach(([x,h]) => { rect(x, hz-h, 3, h, rock); px(x, hz-h, rockDk); px(x-1, hz-1, TH.hi); px(x+3, hz-1, TH.hi); });
    {
      const cx = Math.round(i2 - w2*0.78), b = hsTop(cx), roof = TH.night ? '#6E2A2A' : '#B33A28';
      rect(cx-2, b-2, 5, 2, TH.night ? '#8E86B8' : '#F3E2B0'); px(cx, b-1, TH.night ? '#4A3A5A' : '#8E2A1E');
      rect(cx-3, b-3, 7, 1, roof); px(cx-4, b-4, roof); px(cx+4, b-4, roof);
    }
    farPalm(Math.round(i2 + w2*0.86), hsTop(i2 + w2*0.86), 4, 1);
    { const lx = Math.round(i2 - w2*0.25) - 1; lighthouse(lx, Math.min(hsTop(lx), hsTop(lx+1), hsTop(lx+2)), 9, true, false, i2); }
    // sea bands
    const sea = TH.sea, n = sea.length, depth = sillTop - hz;
    for (let i=0;i<n;i++){
      const y0 = hz + Math.round(depth*Math.pow(i/n,1.35)), y1 = hz + Math.round(depth*Math.pow((i+1)/n,1.35));
      rect(0,y0,W,y1-y0+1,sea[i]);
      if (i > 0) for (let x=(i%2);x<W;x+=2) px(x,y0-1,sea[i]);
    }
    rect(0,hz,W,1,TH.hi);
    return c;
  }

  /* Island profile: a plateau (grass) on top, sandy slopes & beach, rock body. */
  const plateauAt = i => { const d = (i-(rw-1)/2)/((rw-1)/2); return Math.pow(Math.max(0,1-d*d),0.45)*1.38; };

  function buildRock(){
    const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); const Rs = rng(5);
    const px = (x,y,col) => { g.fillStyle = col; g.fillRect(Math.round(x),Math.round(y),1,1); };
    const rect = (x,y,w,h,col) => { g.fillStyle = col; g.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h)); };
    rockTop = [];
    for (let i=0;i<rw;i++){
      const prof = plateauAt(i);
      let hh = Math.round(rh*Math.min(1,prof));
      if (prof < 1 && i > 2 && i < rw-3 && Rs() < .25) hh -= 1;
      rockTop.push(ry - Math.max(1,hh));
    }
    for (let i=0;i<rw;i++){
      const x = rx0+i, top = rockTop[i], flat = plateauAt(i) >= 1;
      for (let y=top;y<=ry;y++){
        const dt = y - top, db = ry - y;
        let col = i > rw*0.7 ? '#6A7280' : '#848C99';
        if (Rs() < .06) col = '#555C69';
        if (flat){ if (dt === 0) col = '#79C24E'; else if (dt === 1) col = '#5DA83A'; else if (dt === 2) col = '#3E7A2B'; }
        else { if (dt === 0) col = '#F2DFA8'; else if (dt === 1) col = '#E8CF8E'; }
        if (db <= 2) col = db === 0 ? '#C9A86A' : db === 1 ? '#E8CF8E' : '#F2DFA8';
        px(x,y,col);
      }
      if (flat && Rs() < .3) px(x, top-1, Rs() < .5 ? '#5DA83A' : '#79C24E');
    }
    // beach spills a little into the water on both sides
    for (let k=1;k<=3;k++){ rect(rx0-k, ry-Math.max(0,2-k), 1, Math.max(1,3-k), '#E8CF8E'); rect(rx0+rw-1+k, ry-Math.max(0,2-k), 1, Math.max(1,3-k), '#E8CF8E'); }
    // driftwood island where the otters play: a jumble of weathered logs
    {
      logCv = document.createElement('canvas'); logCv.width = W; logCv.height = H; const lg = logCv.getContext('2d');
      const px = (x,y,col) => { lg.fillStyle = col; lg.fillRect(Math.round(x),Math.round(y),1,1); };
      const rect = (x,y,w,h,col) => { lg.fillStyle = col; lg.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h)); };
      const L = logI, x0 = L.x0, w = L.w, y0 = L.yL, s = L.k;
      const T = Math.round(6*s), T2 = Math.round(5*s), f = v => Math.round(w*v);
      // [x, y(top), length, thickness]
      const logs = [
        [x0, y0-T+1, f(0.6), T],
        [x0 + f(0.42), y0-T+2, w - f(0.42), T],
        [x0 + f(0.12), y0-2*T+3, f(0.62), T],
        [x0 + f(0.34), y0-3*T+5, f(0.32), T2],
      ];
      const OUT = '#4A4036', BODY = '#9C8B72', HI = '#C2B296', SH = '#6E604E', CAP = '#E2D3B0', RING = '#B5A27E';
      const Rl = rng(8);
      // leaning log on the right
      const lx0 = x0 + f(0.78), lh = Math.round(13*s);
      for (let j=0;j<lh;j++){ const x = lx0 + Math.round(j*0.75), y = y0 - 2 - j; rect(x-1, y, 4, 1, OUT); rect(x, y, 2, 1, j % 4 === 0 ? SH : BODY); px(x, y, HI); }
      rect(lx0 + Math.round((lh-1)*0.75) - 1, y0 - 2 - lh, 4, 1, OUT); px(lx0 + Math.round((lh-1)*0.75), y0 - 1 - lh, CAP);
      logs.forEach(([lx,ly,lw,lh2]) => {
        rect(lx+1, ly, lw-2, lh2, OUT); rect(lx, ly+1, lw, lh2-2, OUT);
        rect(lx+1, ly+1, lw-2, lh2-2, BODY); rect(lx+2, ly+1, lw-4, 1, HI); rect(lx+1, ly+lh2-2, lw-2, 1, SH);
        // bark streaks
        for (let q=0;q<lw/4;q++){ const bx = lx + 4 + Math.floor(Rl()*(lw-8)), by = ly + 2 + Math.floor(Rl()*Math.max(1,lh2-4)); rect(bx, by, 2 + Math.floor(Rl()*3), 1, SH); }
        // round end grain on the left end
        const cr = Math.max(1, (lh2 >> 1) - 1), cy = ly + (lh2 >> 1);
        rect(lx, ly+1, 3, lh2-2, OUT); rect(lx+1, cy-cr+1 > ly ? cy-cr+1 : ly+1, 2, Math.max(1, lh2-3), CAP); px(lx+1, cy, RING); px(lx+2, cy-1, RING);
      });
      logTop = Array.from({length:w + 2}, (_,i) => {
        const x = x0 + i; const tops = logs.filter(([lx,,lw]) => x >= lx && x < lx+lw).map(l => l[1]);
        return tops.length ? Math.min(...tops) : y0;
      });
      // moss + a branch with a few leaves sprouting from the top log
      for (let i=1;i<w-1;i+=2) if (Rl() < .35) px(x0+i, logTop[i]-1, Rl() < .5 ? '#5DA83A' : '#3E7A2B');
      const bx = x0 + f(0.56), bt = logs[3][1];
      for (let j=1;j<=Math.round(10*s);j++) px(bx + Math.floor(j/3), bt - j, '#6E604E');
      for (let j=1;j<=4;j++) px(bx + 2 + j, bt - Math.round(6*s) - Math.floor(j/2), '#6E604E');
      const tipX = bx + Math.floor(Math.round(10*s)/3), tipY = bt - Math.round(10*s);
      [[0,-1,'#79C24E'],[1,-1,'#5DA83A'],[-1,0,'#3E7A2B'],[1,0,'#5DA83A'],[6,-Math.round(8*s),'#5DA83A'],[7,-Math.round(8*s)-1,'#79C24E']].forEach(([dx,dy,c]) => px(tipX+dx, tipY+dy, c));
      if (TH.shade){ lg.globalCompositeOperation = 'source-atop'; lg.fillStyle = 'rgba(18,14,36,' + TH.shade + ')'; lg.fillRect(0,0,W,H); }
    }
    // house — about twice the seated fisherman's height
    const hw = W < 200 ? 22 : 28, wh = W < 200 ? 12 : 15, rr = W < 200 ? 10 : 12;
    houseW = hw; doorX = houseX + 4 + ((W < 200 ? 3 : 4) >> 1);
    const hx = houseX, by = Math.min(...Array.from({length:hw+1}, (_,d) => topAt(hx+d)));
    const K = '#1E1A2E';
    rect(hx-1, by, hw+2, 1, '#9A958C');
    rect(hx, by-wh, hw, wh, K); rect(hx+1, by-wh+1, hw-2, wh-1, '#D9B27C');
    for (let y=by-wh+2; y<by; y+=2) rect(hx+1, y, hw-2, 1, '#C49A62');
    const chX = hx + hw - 8, chTop = by - wh - rr + 1;
    rect(chX-1, chTop-1, 5, 1, K); rect(chX, chTop, 3, rr-3, '#8E2A1E'); rect(chX, chTop, 1, rr-3, '#B33A28');
    chimneyX = chX + 1; chimneyTop = chTop - 2; houseTopY = by - wh - rr;
    for (let k=0;k<rr;k++){
      const inset = Math.round(k*(hw+4)/(2*rr)), x0 = hx-2+inset, w = hw+4-2*inset, y = by-wh-1-k;
      if (w <= 1) break;
      rect(x0, y, w, 1, k === 0 ? '#8E2A1E' : (k % 2 ? '#C8432F' : '#B33A28')); px(x0, y, K); px(x0+w-1, y, K);
      if (k === rr-1 || w <= 3) rect(x0, y-1, w, 1, K);
    }
    const dw = W < 200 ? 3 : 4, dh = Math.round(wh*0.62);
    rect(hx+3, by-dh-1, dw+2, dh+1, K); rect(hx+4, by-dh, dw, dh, '#7A4A2A'); px(hx+3+dw, by-Math.round(dh/2), '#F6C445');
    const wins = W < 200 ? [hx+hw-9] : [hx+12, hx+hw-9], wy = by - wh + 4;
    const glass = col => wins.forEach(wx => { rect(wx, wy, 5, 5, col); rect(wx+2, wy, 1, 5, K); rect(wx, wy+2, 5, 1, K); });
    wins.forEach(wx => { rect(wx-1, wy-1, 7, 7, K); rect(wx-1, wy+6, 7, 1, '#7A4A2A'); px(wx, wy+5, '#C8432F'); px(wx+2, wy+5, '#F6C445'); px(wx+4, wy+5, '#C8432F'); });
    glass(TH.night ? '#F6C445' : '#8FC4E8');
    if (TH.shade){
      g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(18,14,36,' + TH.shade + ')'; g.fillRect(0,0,W,H);
      g.globalCompositeOperation = 'source-over'; glass('#F6C445');
    }
    return c;
  }

  function buildFrame(){
    const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
    const rect = (x,y,w,h,col) => { g.fillStyle = col; g.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h)); };
    // beam & posts
    rect(0,0,W,th,'#7A4A2A'); rect(0,th-1,W,1,'#4E2E16'); rect(0,0,W,1,'#B47A4A');
    rect(0,0,fw,H,'#7A4A2A'); rect(fw-1,th,1,H,'#4E2E16'); rect(W-fw,0,fw,H,'#7A4A2A'); rect(W-fw,th,1,H,'#B47A4A');
    rect(0,th,W,1,'#2A1A0E');
    // curtains
    const tieY = Math.round(H*0.5);
    function curtain(side){
      for (let y=th+1;y<sillTop;y++){
        let w;
        if (y < tieY) w = Math.round(cw - (y-th)/(tieY-th)*cw*0.55);
        else w = Math.round(cw*0.45 + (y-tieY)/(sillTop-tieY)*cw*0.35);
        for (let i=0;i<w;i++){
          const x = side < 0 ? fw+i : W-fw-1-i;
          rect(x,y,1,1, i === w-1 ? '#B5643A' : (i % 4 === 1 ? '#EBC88C' : '#FFF6E0'));
        }
        const ex = side < 0 ? fw+w : W-fw-1-w; rect(ex,y,1,1,'#1E1A2E');
      }
      const tw = Math.round(cw*0.45)+1;
      rect(side < 0 ? fw : W-fw-tw, tieY-1, tw, 3, '#C8432F'); rect(side < 0 ? fw : W-fw-tw, tieY+1, tw, 1, '#8E2A1E');
    }
    curtain(-1); curtain(1);
    rect(0,th+1,W,1,'#3A2210');
    // sill
    rect(0,sillTop,W,H-sillTop,'#B47A4A'); rect(0,sillTop,W,1,'#E0AE74'); rect(0,sillTop+1,W,1,'#C48A52'); rect(0,sillTop-1,W,1,'#2A1A0E'); rect(0,H-2,W,2,'#7A4A2A');
    // plant (left)
    const px0 = fw+2;
    rect(px0-1,sillTop-6,8,1,'#D08550'); rect(px0,sillTop-5,6,5,'#B5643A'); rect(px0+4,sillTop-5,1,5,'#7E4220');
    [[1,-7],[2,-8],[3,-10],[4,-9],[5,-7],[0,-9],[2,-11],[4,-12],[3,-8],[1,-10],[5,-10],[6,-9]].forEach(([dx,dy],i) => rect(px0+dx, sillTop+dy, 1, 1, i%3 ? '#5DA83A' : '#3E7A2B'));
    // mug + die (right)
    const mx = W-fw-9;
    rect(mx,sillTop-5,5,5,'#FFF6E0'); rect(mx,sillTop-5,5,1,'#6B3A1E'); rect(mx+5,sillTop-4,1,1,'#FFF6E0'); rect(mx+6,sillTop-4,1,3,'#FFF6E0'); rect(mx+5,sillTop-2,1,1,'#FFF6E0'); rect(mx+1,sillTop-3,3,1,'#C8432F');
    const dx = mx-7; rect(dx,sillTop-4,4,4,'#FFF6E0'); rect(dx+3,sillTop-4,1,4,'#D8CBB0'); rect(dx+1,sillTop-3,1,1,'#1E1A2E'); rect(dx+2,sillTop-2,1,1,'#1E1A2E');
    if (TH.shade){ g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(18,14,36,' + TH.shade + ')'; g.fillRect(0,0,W,H); }
    return c;
  }

  function setup(){
    const Rs = rng(3);
    cloudImgs = [makeCloud(34,13,3,TH.cloud), makeCloud(24,10,9,TH.cloud), makeCloud(44,15,21,TH.cloud)];
    clouds = [{x:W*0.08,y:Math.max(6,hz*0.12),v:1.6,i:0},{x:W*0.46,y:Math.max(8,hz*0.3),v:1.1,i:1},{x:W*0.74,y:Math.max(5,hz*0.08),v:2,i:2}];
    sparkles = [];
    for (let i=0;i<W*0.55;i++){
      const y = hz + 2 + Math.floor(Math.pow(Rs(),1.25)*(sillTop-hz-4)), k = (y-hz)/(sillTop-hz);
      sparkles.push({x:Rs()*W, y, len:1 + Math.floor(k*4), v:(1.5 + k*7)*(Rs() < .5 ? -1 : 1), ph:Rs()*6});
    }
    stars = []; for (let i=0;i<10;i++) stars.push({x:Math.round(Rs()*W), y:Math.round(6 + Rs()*hz*0.7), ph:Rs()*6});
    if (!school || schoolW !== W){
      const n = W < 200 ? 6 : 9;
      school = {x:W*0.3, dir:1, fish:Array.from({length:n}, (_,i) => ({ox:Math.round((Rs()-0.5)*(W < 200 ? 22 : 30)), oy:Math.round((Rs()-0.5)*7), ph:Rs()*6, gold:i % 3 === 0}))};
      schoolW = W;
    }
    if (!otters.length || ottersW !== W){
    ottersW = W;
    otters = Array.from({length: W < 200 ? 3 : 4}, (_,i) => {
      const o = {x:0, y:0, dir: i % 2 ? -1 : 1, s:'swim', timer:0, p:0, ph:i*1.7, v:rand(9,13)};
      newSwimTarget(o); o.x = o.tx; o.y = o.ty;
      return o;
    });
    // one of them starts on top of the pile
    const o0 = otters[0]; o0.s = 'perch'; o0.x = logI.x0 + Math.round(logI.w*0.45); o0.y = logSurface(o0.x); o0.timer = 2;
    }
    gulls = [{x:W*0.7,y:Math.max(8,hz*0.22),v:-9,ph:0},{x:W*0.82,y:Math.max(12,hz*0.32),v:-7,ph:.15}];
    boat = boat && boat.W === W ? boat : {x:W*0.55, W};
    buoy = {x:Math.round(W*0.86), y:Math.round(hz + (ry-hz)*0.45)};
  }

  function resize(){
    const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return;
    const scale = w < 640 ? 3 : 4;
    W = Math.ceil(w/scale); H = Math.ceil(h/scale);
    canvas.width = W; canvas.height = H; canvas.style.width = (W*scale)+'px'; canvas.style.height = (H*scale)+'px';
    sillTop = H - 9; hz = Math.round(H*0.36); ry = Math.round(H*0.66); laneY = Math.round(ry + (sillTop-ry)*0.45);
    cw = Math.max(7, Math.round(W*0.05));
    rw = W < 200 ? 70 : 104; rh = W < 200 ? 14 : 18;
    rx0 = Math.round(W*0.6 - rw/2);
    houseX = rx0 + Math.round(rw*(W < 200 ? 0.5 : 0.47));
    palmXs = W < 200 ? [rx0 + Math.round(rw*0.89)] : [rx0 + Math.round(rw*0.4), rx0 + Math.round(rw*0.81)];
    shipWL = hz + Math.round((ry-hz)*0.24);
    sunX = Math.round(W*0.34); sunY = Math.round(hz*0.3);
    {
      const small = W < 200, w = small ? 36 : 54;
      logI = {x0:Math.round(W*(small ? 0.22 : 0.22) - w/2), w, yL: small ? sillTop - 24 : ry - 2, k: small ? 0.72 : 1};
    }
    rockCv = buildRock();
    manX = rx0 + Math.round(rw*0.14); manY = topAt(manX+7) - 13;
    stackX = manX + 13; stackBase = Math.min(...[0,2,4,6,8].map(d => topAt(stackX+d)));
    bobX = Math.max(fw+cw+6, manX - (W < 200 ? 20 : 30)); bobY = ry + 1;
    bg = buildBg(); frameCv = buildFrame(); setup();
    // pin each island's name label right above its flag
    opts.onLayout?.(flags.map(f => ({x: (f.x + (f.big ? 4.5 : 3.5))*scale, y: (f.y - 2)*scale})));
    if (!G.stack.length && G.mode === 'wait' && !G.init){ G.stack = [{img:makeBox(),dx:0},{img:makeBox(),dx:1}]; G.init = true; }
    draw();
  }

  function retheme(){
    const next = document.documentElement.classList.contains('night') ? THEMES.night : THEMES.day;
    if (next === TH) return;
    TH = next;
    if (W) {
      // keep a snapshot of the old look and dissolve it away over the new one
      const snap = document.createElement('canvas'); snap.width = W; snap.height = H; snap.getContext('2d').drawImage(canvas, 0, 0);
      fade = {cv:snap, t:FADE}; bg = buildBg(); rockCv = buildRock(); frameCv = buildFrame(); cloudImgs = [makeCloud(34,13,3,TH.cloud), makeCloud(24,10,9,TH.cloud), makeCloud(44,15,21,TH.cloud)]; draw();
    }
  }
  const FADE = 1.2;
  /** Overall pace of the scene: 1 = original speed, 0.6 = 60% of it (everything moves slower). */
  const SPEED = 0.6;
  /** Extra real-time pause after the stack is knocked over, before he starts fishing again (delays the next ship). */
  const SHIP_GAP = 6;
  TH = document.documentElement.classList.contains('night') ? THEMES.night : THEMES.day;

  /* ---------- helpers ---------- */
  const P = (x,y,c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x),Math.round(y),1,1); };
  const RECT = (x,y,w,h,c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h)); };
  function line(x0,y0,x1,y1,c){
    x0=Math.round(x0);y0=Math.round(y0);x1=Math.round(x1);y1=Math.round(y1);
    const dx=Math.abs(x1-x0), sx=x0<x1?1:-1, dy=-Math.abs(y1-y0), sy=y0<y1?1:-1; let err=dx+dy; ctx.fillStyle=c;
    for (let i=0;i<600;i++){ ctx.fillRect(x0,y0,1,1); if (x0===x1&&y0===y1) break; const e2=2*err; if (e2>=dy){err+=dy;x0+=sx;} if (e2<=dx){err+=dx;y0+=sy;} }
  }
  function sagLine(x0,y0,x1,y1,sag,c){
    ctx.fillStyle = c; let lx = null, ly = null;
    const n = Math.max(8, Math.ceil(Math.hypot(x1-x0,y1-y0)));
    for (let i=0;i<=n;i++){ const p = i/n, x = Math.round(x0+(x1-x0)*p), y = Math.round(y0+(y1-y0)*p + Math.sin(p*Math.PI)*sag); if (x!==lx || y!==ly) ctx.fillRect(x,y,1,1); lx=x; ly=y; }
  }
  function splash(x,y,n){ for (let i=0;i<n;i++) parts.push({x:x+rand(-2,2), y, vx:rand(-16,16), vy:-rand(25,60), life:rand(.5,.9), c:R()<.6?TH.foam:TH.hi}); }
  function bubble(x,y,str){
    const gl = [...str].map(ch => GLYPH[ch]); const gw = gl.reduce((s,g2) => s + g2[0].length, 0) + gl.length - 1;
    const w = gw + 4, h = 9;
    RECT(x-1,y-1,w+2,h+2,'#1E1A2E'); RECT(x,y,w,h,'#FFFFFF'); RECT(x+1,y+h,2,1,'#FFFFFF'); P(x+1,y+h+1,'#1E1A2E'); P(x+3,y+h,'#1E1A2E'); P(x,y+h,'#1E1A2E');
    let cx = x+2; gl.forEach(g2 => { g2.forEach((row,j) => [...row].forEach((b,i) => { if (b === '1') P(cx+i, y+2+j, str === '♪' ? '#3B83C4' : '#C8432F'); })); cx += g2[0].length + 1; });
  }
  const stackTop = () => stackBase - G.stack.reduce((s,b) => s + b.img.height, 0);
  function flyPos(f){
    const p = Math.min(1,f.p), e = p*p*(3-2*p);
    const x0 = bobX - f.img.width/2, y0 = bobY - f.img.height + 1, x1 = stackX + f.dx, y1 = stackTop() - f.img.height;
    return { x: x0 + (x1-x0)*e, y: y0 + (y1-y0)*e - Math.sin(p*Math.PI)*16 };
  }
  function crash(){
    let y = stackBase;
    G.stack.forEach((b,i) => { y -= b.img.height; falling.push({img:b.img, x:stackX+b.dx, y, vx:-rand(8,22) - i*5, vy:-rand(14,30), landY:Math.round(ry + rand(2,8)), state:'air', t:0}); });
    G.stack = [];
    G.mode = 'shock'; G.timer = 0.8; G.thresh = 4 + (R()*3|0);
  }
  /* A wake swell reaches the island: water surges up the beach and the stack starts to rock. */
  function surge(){
    for (let i=0;i<14;i++) parts.push({x:rx0 + rand(-3,rw+3), y:ry - rand(0,2), vx:rand(-8,8), vy:-rand(18,40), life:rand(.4,.8), c:R()<.65?TH.foam:TH.hi});
    G.mode = 'wobble'; G.timer = 1.1; islandShake = 1.6;
  }
  function spawnFish(){
    const lo = fw+cw+10, hi = W-fw-cw-20; let x0 = 0, tries = 0;
    do { x0 = rand(lo,hi); tries++; } while (tries < 12 && (Math.abs(x0 - (rx0+rw/2)) < rw || Math.abs(x0 - bobX) < 10));
    fish = { x0, y0: Math.round(rand(hz+6, laneY-6)), dir: R() < .5 ? 1 : -1, p:0 };
    splash(x0, fish.y0, 4);
  }

  /* ---------- otters on the driftwood island ---------- */
  const logSurface = x => { const i = Math.round(x) - logI.x0; return i >= 0 && i < logI.w ? logTop[i] : logI.yL + 1; };
  function newSwimTarget(o){
    const L = logI, reach = 22*L.k, lo = fw + cw + 6;
    const hi = Math.min(L.x0 + L.w + reach, W < 200 ? W - fw - cw - 12 : bobX - 8);
    o.tx = rand(Math.max(lo, L.x0 - reach), Math.max(lo + 4, hi)); o.ty = L.yL + 1 + Math.round(rand(0, 7*L.k));
  }
  function jumpOff(o){
    const L = logI, dir = o.x < L.x0 + L.w/2 ? -1 : 1, edge = dir < 0 ? L.x0 - 1 : L.x0 + L.w;
    o.s = 'jump'; o.p = 0; o.dir = dir; o.jx = o.x; o.jy = o.y;
    o.lx = edge + dir*rand(8, 18)*L.k; o.ly = L.yL + 1 + Math.round(rand(1, 6)*L.k);
  }
  /* A wake swell reaches the driftwood: the logs rock and the otters panic. */
  function scareOtters(){
    const L = logI;
    logShake = 1.4;
    for (let i=0;i<8;i++) parts.push({x:L.x0 + rand(-2, L.w + 2), y:L.yL - rand(0,2), vx:rand(-6,6), vy:-rand(12,26), life:rand(.3,.6), c:R()<.6?TH.foam:TH.hi});
    otters.forEach(o => {
      o.scared = 1.6;
      if (o.s === 'sleep') return; // startled awake, but stays put
      if (o.s === 'perch' || o.s === 'climb') jumpOff(o);
      else if (o.s === 'float'){ o.s = 'under'; o.timer = rand(0.5, 0.9); o.rx = o.x; o.ry = o.y; splash(o.x, o.y, 4); }
      else if (o.s === 'swim'){ o.climb = false; const away = o.x < L.x0 + L.w/2 ? -1 : 1; o.tx = Math.max(fw + cw + 6, o.x + away*rand(12, 22)); o.ty = o.y + rand(1, 4); }
    });
  }
  function updateOtters(dt){
    const L = logI;
    logShake = Math.max(0, logShake - dt);
    otters.forEach((o,idx) => {
      o.timer -= dt; o.scared = Math.max(0, (o.scared || 0) - dt);
      // night: everybody heads home to the logs and sleeps; morning: wake up and play
      const night = TH.night, sleepX = L.x0 + Math.round(L.w*(0.18 + 0.2*idx));
      if (!night && o.s === 'sleep'){ o.s = 'perch'; o.timer = rand(0.4, 1.6); }
      if (night && o.s === 'perch'){ o.s = 'sleep'; }
      if (night && o.s === 'float'){ o.s = 'swim'; o.tx = o.x; o.ty = o.y; }
      if (o.s === 'swim'){
        const dx = o.tx - o.x, dy = o.ty - o.y, d = Math.hypot(dx, dy);
        if (night && !o.climb && o.tx !== (o.x < L.x0 + L.w/2 ? L.x0 - 1 : L.x0 + L.w)){ o.climb = true; o.tx = o.x < L.x0 + L.w/2 ? L.x0 - 1 : L.x0 + L.w; o.ty = L.yL + 1; }
        if (Math.abs(dx) > 0.5) o.dir = dx > 0 ? 1 : -1;
        if (d > 1){ const st = Math.min(d, o.v*(o.scared > 0 ? 2.4 : 1)*dt); o.x += dx/d*st; o.y += dy/d*st; }
        else if (o.climb || night){ o.climb = false; o.s = 'climb'; o.p = 0; o.fx = o.x; o.px = night ? sleepX : L.x0 + rand(4, L.w - 4); }
        else {
          const r = R();
          if (r < 0.62){ o.climb = true; const left = o.x < L.x0 + L.w/2; o.tx = left ? L.x0 - 1 : L.x0 + L.w; o.ty = L.yL + 1; }
          else if (r < 0.75){ o.s = 'float'; o.timer = rand(2, 4); }
          else newSwimTarget(o);
        }
      } else if (o.s === 'climb'){
        o.p += dt/1.1; const e = Math.min(1, o.p);
        o.dir = o.px > o.fx ? 1 : -1; o.x = o.fx + (o.px - o.fx)*e; o.y = logSurface(o.x);
        if (o.p >= 1){ o.s = night ? 'sleep' : 'perch'; o.timer = rand(0.7, 1.8); }
      } else if (o.s === 'perch'){
        if (R() < dt*0.6) o.dir = -o.dir;
        if (o.timer <= 0) jumpOff(o);
      } else if (o.s === 'jump'){
        o.p += dt/0.9; const p = Math.min(1, o.p), hgt = 16*L.k;
        o.x = o.jx + (o.lx - o.jx)*p; o.y = o.jy + (o.ly - o.jy)*p - Math.sin(p*Math.PI)*hgt;
        o.ang = Math.atan2((o.ly - o.jy) - Math.cos(p*Math.PI)*Math.PI*hgt, Math.abs(o.lx - o.jx));
        if (o.p >= 1){ splash(o.lx, o.ly, 9); o.s = 'under'; o.timer = rand(0.5, 1.2); o.rx = o.lx; o.ry = o.ly; }
      } else if (o.s === 'under'){
        if (o.timer <= 0){
          o.x = Math.max(fw + cw + 6, o.rx + o.dir*rand(4, 10)); o.y = L.yL + 1 + Math.round(rand(1, 7*L.k));
          splash(o.x, o.y, 3); o.s = 'swim'; newSwimTarget(o);
        }
      } else if (o.s === 'float'){
        o.x += Math.sin(t*0.5 + o.ph)*1.5*dt;
        if (o.timer <= 0){ o.s = 'swim'; newSwimTarget(o); }
      }
    });
  }

  /* ---------- update ---------- */
  function update(dt){
    t += dt;
    clouds.forEach(c => { c.x += c.v*dt; if (c.x > W+4) c.x = -cloudImgs[c.i].width - 4; });
    gulls.forEach(gl => { gl.x += gl.v*dt; if (gl.x < -14) gl.x = W + 14; });
    boat.x += 1.5*dt; if (boat.x > W+12) boat.x = -12;
    sparkles.forEach(s => { s.x += s.v*dt*0.6; if (s.x > W+6) s.x -= W+12; if (s.x < -6) s.x += W+12; });
    const dMin = fw+cw+2, dMax = W-fw-cw-12;
    school.x += school.dir*9*dt; if (school.dir > 0 && school.x > dMax - 10) school.dir = -1; else if (school.dir < 0 && school.x < dMin + 10) school.dir = 1;
    if (ship){
      ship.x += ship.v*dt; ship.emit -= dt;
      if (ship.emit <= 0 && ship.x > -30 && ship.x < W){ ship.emit = 0.6; swells.push({x:ship.x + 6, y:shipWL + 2, age:0, hit:false, hitLog:false}); }
      if (ship.x > W + 12) ship = null;
    }
    // wake swells: each one spreads sideways while rolling in towards the viewer
    const swellV = W < 200 ? 7 : 9;
    swells = swells.filter(s => {
      s.age += dt; s.y += swellV*dt;
      const L = swellHalf(s);
      if (G.mode === 'brace' && !s.hit && s.y >= ry - 2 && s.x + L > rx0 + 6 && s.x - L < rx0 + rw - 6){ s.hit = true; surge(); }
      if (!s.hitLog && s.y >= logI.yL - 2 && s.y < logI.yL + 3 && s.x + L > logI.x0 && s.x - L < logI.x0 + logI.w){ s.hitLog = true; if (logShake <= 0) scareOtters(); }
      return s.y < sillTop && s.age < 12;
    });

    updateOtters(dt);
    fishT -= dt; if (!fish && fishT <= 0) spawnFish();
    if (fish){ fish.p += dt/0.95; if (fish.p >= 1){ splash(fish.x0 + fish.dir*16, fish.y0, 5); fish = null; fishT = rand(4,8); } }
    if (TH.night){ shootT -= dt; if (!shoot && shootT <= 0){ shoot = {x:rand(W*0.3,W*0.9), y:rand(4,hz*0.4), p:0}; } if (shoot){ shoot.p += dt/0.7; if (shoot.p >= 1){ shoot = null; shootT = rand(5,10); } } }

    G.timer -= dt; G.note -= dt; islandShake = Math.max(0, islandShake - dt);
    // night: he leaves the rod and goes inside to sleep; morning: back to fishing
    const walkV = W < 200 ? 7 : 9, homeX = doorX - 7, seatX = manX - 1;
    if (TH.night && (G.mode === 'wait' || G.mode === 'bite' || G.mode === 'leave')){ if (G.mode !== 'leave') G.wx = seatX; G.mode = 'gohome'; }
    else if (!TH.night && (G.mode === 'home' || G.mode === 'gohome')){ if (G.mode === 'home') G.wx = homeX; G.mode = 'leave'; }
    if (G.mode === 'gohome'){ G.wx = Math.min(homeX, G.wx + walkV*dt); if (G.wx >= homeX) G.mode = 'home'; }
    else if (G.mode === 'leave'){ G.wx = Math.max(seatX, G.wx - walkV*dt); if (G.wx <= seatX){ G.mode = 'wait'; G.timer = rand(1, 2); } }
    else if (G.mode === 'wait' && G.timer <= 0){ G.mode = 'bite'; G.timer = 0.9; }
    else if (G.mode === 'bite' && G.timer <= 0){ G.mode = 'reel'; G.fly = {img:makeBox(), p:0, drip:0, dx:(R()*3|0)-1}; splash(bobX, bobY, 6); }
    else if (G.mode === 'reel'){
      const f = G.fly; f.p += dt/1.15; f.drip -= dt;
      if (f.drip <= 0 && f.p < .85){ f.drip = .08; const q = flyPos(f); parts.push({x:q.x + rand(1,f.img.width-1), y:q.y + f.img.height, vx:0, vy:4, life:.5, c:TH.hi}); }
      if (f.p >= 1){
        G.stack.push({img:f.img, dx:f.dx}); G.fly = null; G.note = 1.2;
        if (G.stack.length >= G.thresh){ G.mode = 'brace'; G.timer = 30; if (!SHIP) SHIP = makeShip(); ship = {x:-SHIP.width - 2, v: W < 200 ? 24 : 34, emit:0}; }
        else { G.mode = 'wait'; G.timer = rand(1.6,3.2); }
      }
    }
    else if (G.mode === 'shock' && G.timer <= 0){ G.mode = 'angry'; G.timer = 2.6; }
    else if (G.mode === 'angry' && G.timer <= 0){ G.mode = 'settle'; G.timer = 1.3; }
    else if (G.mode === 'settle' && G.timer <= 0){ G.mode = 'wait'; G.timer = rand(1.2,2.2) + SHIP_GAP*SPEED; }
    else if (G.mode === 'wobble' && G.timer <= 0) crash();
    else if (G.mode === 'brace' && G.timer <= 0) surge(); // safety net if no swell ever lands

    falling = falling.filter(b => {
      b.t += dt;
      if (b.state === 'air'){
        b.vy += 140*dt; b.x += b.vx*dt; b.y += b.vy*dt;
        if (b.vy > 0 && b.y + b.img.height >= b.landY){ b.state = 'float'; b.t = 0; b.y = b.landY - b.img.height + 2; splash(b.x + b.img.width/2, b.landY, 7); }
      } else if (b.state === 'float'){ b.x += 3*dt; if (b.t > 1.5){ b.state = 'sink'; b.t = 0; } }
      else if (b.state === 'sink'){ b.x += 2*dt; if (b.t > .9) return false; }
      return b.x < W + 12;
    });
    parts = parts.filter(p => { p.vy += 160*dt; p.x += p.vx*dt; p.y += p.vy*dt; p.life -= dt; return p.life > 0; });
  }

  /* ---------- draw ---------- */
  const swellHalf = s => 2 + s.age*6;
  /* A thin, broken line of light that fades as it spreads — easy on the eyes. */
  function drawSwell(s){
    if (s.age > 7) return;
    const L = Math.round(swellHalf(s)), fresh = s.age < 2.5, step = s.age < 4 ? 2 : 3;
    for (let dx=-L; dx<=L; dx++){
      if ((dx + Math.floor(t*6)) % step !== 0) continue;
      const k = dx/L; if (Math.abs(k) > 0.85 && (dx & 1)) continue;
      const x = Math.round(s.x + dx); if (x < 0 || x >= W) continue;
      P(x, Math.round(s.y - (1 - k*k)), fresh && Math.abs(k) < 0.3 ? TH.foam : TH.hi);
    }
  }

  /* Vietnamese flag: red field, yellow five-pointed star, gently waving. */
  const STAR_BIG = ['.........','....Y....','..YYYYY..','...YYY...','...Y.Y...','.........'];
  const STAR_SMALL = ['.......','...Y...','.YYYYY.','..YYY..','..Y.Y..'];
  function drawFlags(){
    const red = TH.night ? '#B3201A' : '#DA251D', yel = TH.night ? '#E0B400' : '#FFCD00';
    flags.forEach(f => {
      const rows = f.big ? STAR_BIG : STAR_SMALL, w = rows[0].length;
      for (let c=0;c<w;c++){
        const dy = Math.round(Math.sin(t*4 - c*0.9)*0.55*(c/w));
        rows.forEach((row,r) => P(f.x + c, f.y + r + dy, row[c] === 'Y' ? yel : red));
      }
    });
  }
  function drawShip(){
    const sx = Math.round(ship.x), wl = shipWL, sy = wl - 15;
    // funnel smoke
    for (let k=0;k<4;k++){ const d = (t*5 + k*3) % 12; RECT(sx + 35 - d, sy - 1 - Math.floor(d/2), 2, 1, TH.night ? 'rgba(150,145,180,.6)' : 'rgba(216,212,204,.85)'); }
    ctx.drawImage(SHIP, sx, sy);
    RECT(sx + 2, wl + 1, 40, 1, TH.sea[2]);
    // bow spray + long wake trail
    P(sx + 45, wl - 1, TH.foam); P(sx + 46, wl, TH.foam); P(sx + 44, wl - 2 + (Math.floor(t*10) % 2), TH.foam);
    for (let k=1;k<44;k++){
      if ((k + Math.floor(t*12)) % 3 === 0) continue;
      P(sx - k, wl + Math.round(Math.sin(k*0.5 + t*6)*0.6), TH.foam);
      if (k % 2 === 0) P(sx - k, wl + 2 + Math.floor(k/10), TH.hi);
    }
  }
  function drawPalm(x0, i){
    const small = W < 200, base = topAt(x0), h = (small ? 26 : 36) - i*4, shaking = islandShake > 0;
    const sway = shaking ? (Math.floor(t*9 + i) % 2 ? 2 : -1) : Math.floor(t*1.3 + i*0.7) % 2;
    const trunk = TH.night ? ['#4E3A3A','#3A2C2C'] : ['#9A6A3A','#7A4A2A'];
    const leaf = TH.night ? ['#2B4A3A','#3A5E46'] : ['#3E7A2B','#5DA83A'];
    let tx = x0, ty = base;
    for (let j=0;j<h;j++){ tx = x0 + Math.round(Math.pow(j/h,2)*5); ty = base - j; const c = trunk[j % 3 === 0 ? 1 : 0]; P(tx, ty, c); P(tx+1, ty, j % 3 === 0 ? c : trunk[1]); }
    const Lm = small ? 10 : 14, Ls = small ? 6 : 9;
    [[-1,0.1],[-0.85,-0.55],[-0.25,-1],[0.55,-0.85],[1,0],[0.9,0.45],[-0.9,0.5]].forEach(([dx,dy],f) => {
      const L = f > 4 ? Ls : Lm;
      for (let k=1;k<=L;k++){
        const x = tx + 0.5 + dx*k + (sway && k > L/2 ? (shaking ? sway : (dx < 0 ? -1 : 1)) : 0), y = ty + dy*k + 0.05*k*k;
        P(x, y, leaf[k % 2]); if (k > 2 && k < L - 1) P(x + (dx < 0 ? 0 : 0), y + 1, leaf[0]);
      }
    });
    P(tx-1, ty+1, '#4E2E16'); P(tx+2, ty+1, '#4E2E16'); P(tx, ty+2, '#6B3A1E'); P(tx+1, ty+2, '#4E2E16');
  }
  /* tiny floating "z" (big = 4px, small = 3px) */
  function zz(x, y, big){
    const c = '#FFF6E0', s = big ? 3 : 2;
    RECT(x, y, s + 1, 1, c); for (let i=1;i<s;i++) P(x + s - i, y + i, c); RECT(x, y + s, s + 1, 1, c);
  }
  function drawSmoke(){
    const cx = chimneyX, top = chimneyTop;
    for (let k=0;k<4;k++){ const d = (t*3 + k*2.5) % 10; RECT(cx + Math.round(Math.sin(t*1.5 + k)*1 + d*0.3), top - d, d > 6 ? 1 : 2, 1, TH.night ? 'rgba(190,185,220,.5)' : 'rgba(255,255,255,.8)'); }
  }
  function drawSchool(){
    const s = school, right = s.dir > 0;
    ctx.globalAlpha = 0.82;
    s.fish.forEach(f => {
      const x = Math.round(s.x + f.ox + Math.sin(t*2 + f.ph)*2), y = Math.round(laneY + 3 + f.oy + Math.sin(t*3 + f.ph));
      if (x < fw + cw + 1 || x > W - fw - cw - 9) return;
      ctx.drawImage(f.gold ? (right ? SFISH_G : SFISH_GL) : (right ? SFISH : SFISH_L), x, y);
    });
    ctx.globalAlpha = 1;
    for (let k=0;k<3;k++){ const bx = Math.round(s.x + (k-1)*10), by = laneY + 2 - ((t*5 + k*2) % 6); if (bx > fw + cw && bx < W - fw - cw) P(bx, by, TH.hi); }
  }
  function drawOtter(o){
    const x = Math.round(o.x), y = Math.round(o.y), right = o.dir > 0;
    if (o.s === 'swim'){
      const bobO = Math.floor(t*2 + o.ph) % 2;
      ctx.drawImage(right ? OT_SWIM : OT_SWIM_L, x - 6, y - 3 + bobO);
      RECT(x - 7, y + 1, 14, 1, TH.hi);
      const wk = Math.floor(t*6 + o.ph) % 2, back = right ? x - 8 : x + 7;
      P(back - o.dir*wk, y + 1, TH.foam); P(back - o.dir*(2 + wk), y + 2, TH.hi);
    } else if (o.s === 'float'){
      const fr = Math.floor(t*2.5 + o.ph) % 2, bobO = Math.floor(t*1.4 + o.ph) % 2;
      ctx.drawImage((right ? OTTER : OTTER_L)[fr], x - 6, y - 3 + bobO);
      RECT(x - 7, y + 1, 14, 1, TH.hi);
    } else if (o.s === 'climb'){
      ctx.drawImage((right ? OT_WALK : OT_WALK_L)[Math.floor(t*8) % 2], x - 6, y - 5);
      if (y >= logI.yL) RECT(x - 7, logI.yL + 1, 14, 1, TH.hi);
    } else if (o.s === 'perch'){
      ctx.drawImage(OT_SIT, x - 3, y - 9);
    } else if (o.s === 'sleep'){
      ctx.drawImage(right ? OT_SLEEP : OT_SLEEP_L, x - 5, y - 4);
      const d = (t*3 + o.ph*2) % 9;
      if (d < 7) zz(x + 2 + Math.floor(d/3), y - 6 - Math.floor(d), d < 4 ? 1 : 0);
    } else if (o.s === 'jump'){
      ctx.save(); ctx.translate(x, y); ctx.rotate(right ? o.ang : -o.ang);
      ctx.drawImage(right ? OT_DIVE : OT_DIVE_L, -7, -2); ctx.restore();
    } else if (o.s === 'under'){
      const r = Math.round(Math.max(0, 1.2 - o.timer)*6);
      P(o.rx - 2 - r, o.ry + 1, TH.hi); P(o.rx + 2 + r, o.ry + 1, TH.hi);
      if (Math.floor(t*4) % 2) P(o.rx + o.dir*(r>>1), o.ry - 1, TH.foam);
    }
    // little "!" when frightened
    if (o.scared > 0 && o.s !== 'under'){
      const top = o.s === 'perch' ? y - 9 : o.s === 'jump' ? y - 4 : y - 4, bx = x - 1, by = top - 8 - (Math.floor(t*8) % 2);
      RECT(bx - 1, by - 1, 5, 8, '#1E1A2E'); RECT(bx, by, 3, 6, '#FFFFFF');
      RECT(bx + 1, by + 1, 1, 2, '#C8432F'); P(bx + 1, by + 4, '#C8432F');
    }
  }

  function draw(){
    if (!bg) return;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(bg,0,0);
    // twinkle / shooting star
    if (TH.night){
      stars.forEach(s => { if (Math.sin(t*3 + s.ph) > .3){ P(s.x,s.y,'#FFF6E0'); P(s.x-1,s.y,'#8E86B8'); P(s.x+1,s.y,'#8E86B8'); P(s.x,s.y-1,'#8E86B8'); P(s.x,s.y+1,'#8E86B8'); } });
      if (shoot){ for (let i=0;i<7;i++){ const p = shoot.p; P(shoot.x - p*30 + i, shoot.y + p*12 - i*0.4, i < 2 ? '#FFF6E0' : 'rgba(255,246,224,' + (0.6 - i*0.08) + ')'); } }
    }
    clouds.forEach(c => ctx.drawImage(cloudImgs[c.i], Math.round(c.x), Math.round(c.y)));
    if (!TH.night) gulls.forEach(gl => { const f = Math.floor(t/0.28 + gl.ph*10) % 2; ctx.drawImage((gl.v < 0 ? GULL_L : GULL)[f], Math.round(gl.x), Math.round(gl.y)); });
    // lighthouses: rotating beams sweeping across the sea at night
    lights.forEach((l, i) => {
      const on = Math.sin(t*2.2 + i*1.3) > 0;
      if (!TH.night){ if (on) P(l.x, l.y, '#FFF3A8'); return; }
      const sw = Math.sin(t*0.9 + i*2.1), dir = sw > 0 ? 1 : -1, len = Math.round(Math.abs(sw)*Math.max(40, W*0.3)*l.reach);
      for (let d=2; d<len; d++){
        const sp = Math.floor(d*0.16), a = 0.6*(1 - d/len);
        RECT(l.x + dir*d, l.y - sp, 1, sp*2+1, 'rgba(255,240,170,' + (a*0.5).toFixed(3) + ')');
        P(l.x + dir*d, l.y, 'rgba(255,250,215,' + a.toFixed(3) + ')');
      }
      RECT(l.x-3, l.y-3, 7, 7, 'rgba(255,240,170,.18)'); RECT(l.x-2, l.y-2, 5, 5, 'rgba(255,240,170,.35)');
      P(l.x, l.y, on ? '#FFFFFF' : '#FFF3A8');
    });
    drawFlags();
    // boat
    ctx.drawImage(BOAT, Math.round(boat.x), hz - 7);
    // sea sparkles
    sparkles.forEach(s => { if (Math.sin(t*2 + s.ph) > -0.25) RECT(s.x, s.y, s.len, 1, TH.hi); });
    // sun / moon reflection
    for (let y = hz+1; y < ry+8; y += 2){
      if ((Math.floor(t*5) + y) % 3 === 0) continue;
      const w = 2 + Math.floor((y-hz)*0.32), j = Math.round(Math.sin(t*3 + y*0.7)*2);
      RECT(sunX - w/2 + j, y, w, 1, TH.refl);
    }
    // buoy
    const bb = Math.floor(t*1.6) % 2;
    ctx.drawImage(BUOY, buoy.x, buoy.y - 6 + bb);
    if (TH.night && Math.sin(t*4) > 0) P(buoy.x+2, buoy.y - 5 + bb, '#FFF3A8');
    RECT(buoy.x - 1, buoy.y + 2, 7, 1, TH.hi);
    // jumping fish
    if (fish){ const p = fish.p, x = fish.x0 + fish.dir*p*16, y = fish.y0 - Math.sin(p*Math.PI)*(8 + (fish.y0-hz)*0.12); ctx.drawImage(fish.dir > 0 ? FISH : FISH_L, Math.round(x - 4), Math.round(y - 2)); }
    // bobber + ripples
    if (G.mode === 'wait' || G.mode === 'bite' || G.mode === 'brace' || G.mode === 'wobble'){
      const dip = G.mode === 'bite' ? (Math.floor(t*12) % 2 ? 2 : 0) : (Math.floor(t*1.6) % 2);
      P(bobX, bobY-3+dip, '#1E1A2E'); RECT(bobX-1, bobY-2+dip, 3, 1, '#C8432F'); RECT(bobX-1, bobY-1+dip, 3, 1, '#FFFFFF');
      const r = G.mode === 'bite' ? 2 + (t*10 % 5) : (t*3 % 6);
      P(bobX - 2 - r, bobY + 1, TH.hi); P(bobX + 2 + r, bobY + 1, TH.hi);
    }
    // container ship + wake swells behind the island
    if (ship) drawShip();
    swells.forEach(s => { if (s.y < ry) drawSwell(s); });
    // island + foam
    const ishk = islandShake > 0 ? Math.min(1, islandShake/1.2) : 0;
    const iox = Math.round(Math.sin(t*15)*ishk), ioy = Math.round(Math.sin(t*23)*0.8*ishk);
    ctx.save(); ctx.translate(iox, ioy);
    ctx.drawImage(rockCv,0,0);
    drawSmoke();
    palmXs.forEach((x,i) => drawPalm(x, i));
    ctx.restore();
    for (let x = rx0 - 4; x < rx0 + rw + 4; x++){ if ((x + Math.floor(t*4)) % 3 !== 0) P(x, ry + 1, TH.foam); }
    if (G.mode === 'home') for (let k=0;k<3;k++){ const d = (t*2.5 + k*3) % 9; zz(houseX + houseW - 6 + Math.floor(d*0.6), houseTopY + 2 - Math.floor(d*1.4), k === 0); }
    swells.forEach(s => { if (s.y >= ry) drawSwell(s); });
    // fish school under the near water
    if (!TH.night) drawSchool(); // the school heads into deep water at night
    // driftwood island (rocks when a swell passes) + waterline + otters
    const shk = logShake > 0 ? logShake/1.4 : 0;
    ctx.drawImage(logCv, Math.round(Math.sin(t*14)*shk), Math.round(Math.sin(t*22)*1.4*shk));
    for (let x = logI.x0 - 2; x < logI.x0 + logI.w + 2; x++){ if ((x + Math.floor(t*4)) % 3 !== 0) P(x, logI.yL + 1, TH.foam); }
    otters.forEach(drawOtter);
    // floating / falling boxes
    falling.forEach(b => {
      const w = b.img.width, h = b.img.height;
      if (b.state === 'air') ctx.drawImage(b.img, Math.round(b.x), Math.round(b.y));
      else {
        const bob = Math.floor(b.t*2) % 2, vis = b.state === 'float' ? h - 2 : Math.max(0, Math.round((h-2)*(1 - b.t/0.9)));
        const yy = Math.round(b.y + (h - 2 - vis) + bob);
        if (vis > 0) ctx.drawImage(b.img, 0, 0, w, vis, Math.round(b.x), yy, w, vis);
        RECT(b.x - 1, yy + vis, w + 2, 1, TH.hi);
      }
    });
    // stack + fisherman sit on the island, so they shake with it
    ctx.save(); ctx.translate(iox, ioy);
    let sy = stackBase;
    G.stack.forEach((b,i) => {
      sy -= b.img.height;
      const rock = G.mode === 'wobble' ? Math.round(Math.sin(t*26 + i*0.9)*Math.min(3, i*0.8)) : 0;
      ctx.drawImage(b.img, stackX + b.dx + rock, sy);
    });
    // fisherman
    const jump = G.mode === 'shock' ? (Math.floor(t*8) % 2) : 0, lean = G.mode === 'reel' ? 1 : 0;
    const fx = manX + lean, fy = manY - jump;
    const away = G.mode === 'gohome' || G.mode === 'home' || G.mode === 'leave';
    if (away){
      // rod left lying on the ground while he's away
      line(manX - 10, manY + 14, manX + 1, manY + 12, '#5A3820');
      if (G.mode !== 'home'){
        const x = Math.round(G.wx), fr = Math.floor(t*6) % 2, gy = topAt(x + 7) - 15;
        ctx.drawImage(G.mode === 'gohome' ? FISHER_WALK_R[fr] : FISHER_WALK[fr], x, gy);
      }
    } else if (G.mode === 'angry'){
      // rod dropped on the ground, he stands up stomping and shaking his fists
      line(manX - 10, manY + 14, manX + 1, manY + 12, '#5A3820');
      const stomp = Math.floor(t*7) % 2, shake = Math.floor(t*11) % 2;
      ctx.drawImage(FISHER_ANGRY, manX - 1 + shake, manY - 1 - stomp);
      for (let k=0;k<2;k++){ const d = (t*10 + k*5) % 8; P(manX + (k ? 11 : 0) + (k ? 1 : -1)*Math.floor(d/3), manY - 3 - d, TH.night ? 'rgba(220,215,240,.8)' : 'rgba(255,255,255,.9)'); }
    } else {
    ctx.drawImage(FISHER, fx, fy);
    const hx = fx, hy = fy + 10;
    let tip;
    if (G.mode === 'reel') tip = {x:hx-7, y:hy-14};
    else if (G.mode === 'shock') tip = {x:hx-9, y:hy-4};
    else if (G.mode === 'bite') tip = {x:hx-11, y:hy-9 + (Math.floor(t*12) % 2)};
    else tip = {x:hx-11, y:hy-10};
    line(hx, hy, tip.x, tip.y, '#5A3820'); P(tip.x, tip.y, '#2A1A0E');
    if (G.mode === 'reel' && G.fly){ const q = flyPos(G.fly); line(tip.x, tip.y, q.x + G.fly.img.width/2, q.y, TH.line); }
    else if (G.mode !== 'shock' && G.mode !== 'settle'){ const dip = G.mode === 'bite' ? (Math.floor(t*12) % 2 ? 2 : 0) : (Math.floor(t*1.6) % 2); sagLine(tip.x, tip.y, bobX, bobY - 3 + dip, G.mode === 'bite' ? 0 : 3, TH.line); }
    if (G.fly){ const q = flyPos(G.fly); ctx.drawImage(G.fly.img, Math.round(q.x), Math.round(q.y)); }
    }
    ctx.restore();
    // particles
    parts.forEach(p => P(p.x, p.y, p.c));
    // speech bubbles
    const bx = manX + 4, by = manY - 14;
    if (G.mode === 'bite') bubble(bx, by, '!');
    else if (G.mode === 'shock') bubble(bx, by - jump, '!!');
    else if (G.mode === 'angry') bubble(bx - 1, by - 3 - (Math.floor(t*7) % 2), '#!');
    else if (G.mode === 'settle') bubble(bx, by, '...');
    else if (G.mode === 'wobble') bubble(bx, by, '!!');
    else if (G.mode === 'brace' && swells.some(s => !s.hit && s.y > ry - 16 && s.x + swellHalf(s) > rx0 && s.x - swellHalf(s) < rx0 + rw)) bubble(bx, by, '!');
    else if (G.note > 0 && G.mode === 'wait') bubble(bx, by, '♪');
    // window frame on top
    ctx.drawImage(frameCv,0,0);
    if (fade){ const p = fade.t/FADE; ctx.globalAlpha = p*p*(3-2*p); ctx.drawImage(fade.cv,0,0); ctx.globalAlpha = 1; }
  }

  let paused = opts.paused ?? false, raf = 0;
  function loop(now){
    const dt = Math.max(0, Math.min(0.05, (now-last)/1000)); last = now;
    if (fade){ fade.t -= dt; if (fade.t <= 0) fade = null; }
    if (visible && (!paused || fade)){ if (!paused) update(dt*SPEED); draw(); }
    raf = requestAnimationFrame(loop);
  }
  const ro = new ResizeObserver(resize); ro.observe(host);
  const io = new IntersectionObserver(es => es.forEach(e => visible = e.isIntersecting)); io.observe(host);
  const mo = new MutationObserver(retheme); mo.observe(document.documentElement, {attributes:true, attributeFilter:['class']});
  resize(); raf = requestAnimationFrame(loop);

  return {
    setPaused(p){ paused = p; },
    destroy(){ cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); mo.disconnect(); },
  };
}

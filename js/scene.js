/* 움직이는 초대장
 * 위에서 내려다본 탁자. 봉투를 누르면 덮개가 열리고, 카드가 봉투에서 빠져나와 봉투 위에 내려앉는다.
 * 은화 두 닢은 카드에 얹혀 같이 밀려 나오고, 카드가 봉투 위로 내려앉을 때 펼친 덮개 위에 남는다. 카드를 누르면 앞뒤가 뒤집히고,
 * 뒷면 QR을 누르면 게임 페이지로 간다. 같은 장면 목록으로 GIF도 만든다. */
'use strict';
const SW = 340, SH = 384, EOX = Math.round((SW - EW) / 2), EOY = SH - EH - 22;
const CX = Math.round((SW - CARD_W) / 2);                 // 카드 x(고정)
const CARD_IN = EOY + 8;                                  // 봉투 안에 있을 때 카드 위쪽
const CARD_OUT = EOY - CARD_H - 4;                        // 봉투에서 완전히 빠져나온 자리
const CARD_REST = EOY + Math.round((EH - CARD_H) / 2);    // 봉투를 덮고 내려앉은 자리
const TEXT_BOX = { x: CARD_W / 2 - 100, y: 46, w: 200, h: 64 }; // 카드 앞면 글자 영역(카드 안 좌표)

function wallpaper(W, H) {
  const b = new Buf(W, H), DM = ['..#..', '.#.#.', '#...#', '.#.#.', '..#..'];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) b.px(x, y, 'BG');
  for (let gy = -1; gy < H / 16 + 1; gy++) for (let gx = -1; gx < W / 16 + 1; gx++) { const ox = gx * 16 + (gy % 2 ? 8 : 0) + 5, oy = gy * 16 + 5; DM.forEach((r, j) => [...r].forEach((ch, i) => { if (ch === '#') b.px(ox + i, oy + j, 'BG2'); })); }
  return b;
}
// 그림자: 밑에 있는 색을 한 단 어둡게
const DARK = { [C.R1]: 'R3', [C.R2]: 'R4', [C.R2b]: 'R4', [C.R2d]: 'R4', [C.R3]: 'R5', [C.R4]: 'R5', [C.R5]: 'K', [C.I]: 'K', [C.P1]: 'P3', [C.P2]: 'P4', [C.P3]: 'P4', [C.P4]: 'N4', [C.G1]: 'G3', [C.G2]: 'G4', [C.G3]: 'G4', [C.G4]: 'G5', [C.M]: 'R5', [C.K]: 'K' };
function shade(b, x, y) { const c = b.get(x, y); if (c === undefined) return; b.px(x, y, DARK[c] || 'K'); }
function shadeRect(b, x, y, w, h) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) shade(b, x + i, y + j); }
function shadeDisc(b, cx, cy, r) { for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y <= r * r) shade(b, Math.round(cx + x), Math.round(cy + y)); }
// 그림을 크기 sx×sy 배로 늘이거나 줄여 그린다(가운데 기준, 가장 가까운 칸)
function blitScaled(b, src, cx, cy, sx, sy) {
  const w = Math.max(1, Math.round(src.w * sx)), h = Math.max(1, Math.round(src.h * sy)), x0 = Math.round(cx - w / 2), y0 = Math.round(cy - h / 2);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const c = src.d[Math.min(src.h - 1, Math.floor(j * src.h / h)) * src.w + Math.min(src.w - 1, Math.floor(i * src.w / w))]; if (c) b.px(x0 + i, y0 + j, c); }
}
const easeOut = p => 1 - Math.pow(1 - p, 3), easeIn = p => p * p, easeIO = p => p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
// 시드가 있는 난수(같은 시드면 같은 자리)
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
// 은화 자리: 장면 안, 카드 글자 영역과 겹치지 않게, 두 닢끼리도 떨어지게
function coinSpots(seed) {
  const r = rng(seed), R = 24, tb = { x: CX + TEXT_BOX.x - 3, y: CARD_REST + TEXT_BOX.y - 3, w: TEXT_BOX.w + 6, h: TEXT_BOX.h + 6 };
  const hitText = (x, y) => x + R > tb.x && x - R < tb.x + tb.w && y + R > tb.y && y - R < tb.y + tb.h;
  const cxE = EOX + EW / 2;
  const onFlap = (x, y) => y >= EOY - FLAP + 14 && y < EOY && Math.abs(x - cxE) <= (y - (EOY - FLAP)) / FLAP * (EW / 2) - 8; // 펼친 덮개 위
  // 카드를 뒤집어도 겹치지 않게 펼친 덮개(삼각형) 위에만 놓는다. 은화 전체가 삼각형 안에 들어가고 카드 위쪽 끝에 닿지 않게
  const onStack = (x, y) => y >= EOY - FLAP + 30 && y <= EOY - 26 && Math.abs(x - cxE) <= (y - (EOY - FLAP)) / FLAP * (EW / 2) - 18;
  const out = [];
  for (let k = 0; k < 4000 && out.length < 2; k++) {
    const x = R + 4 + r() * (SW - 2 * R - 8), y = R + 4 + r() * (SH - 2 * R - 8);
    if (hitText(x, y) || !onStack(x, y)) continue;
    if (out.some(o => Math.hypot(o.x - x, o.y - y) < 54)) continue;
    out.push({ x: Math.round(x), y: Math.round(y) });
  }
  const face = r() < 0.5;
  return out.map((o, i) => ({ ...o, face: (i === 0) === face ? 'front' : 'back' }));
}

/* ---------- 장면 하나 그리기 ----------
 * st = { t: 덮개(1 닫힘 ~ -1 열림), card: { y, layer: 'in'|'top', face, sx(뒤집기 폭), lift }, coins: [{ x, y, face, s(높이 배율), show }], glint } */
function renderScene(st, K) {
  const b = wallpaper(SW, SH);
  shadeRect(b, EOX + 3, EOY + 4, EW, EH);                  // 봉투 그림자
  envBack(b, EOX, EOY, st.t);
  const c = st.card;
  const drawCard = () => {
    const src = c.face === 'back' ? K.back : K.front, w = Math.max(1, Math.round(CARD_W * c.sx));
    const lift = c.lift || 0;
    if (c.layer === 'top' || c.y < EOY) { // 그림자: 떠 있을수록 멀리
      const sx = Math.round(CX + (CARD_W - w) / 2) + 3 + lift, sy = c.y + 3 + lift;
      for (let y = 0; y < CARD_H; y++) for (let x = 0; x < w; x++) { if (c.layer !== 'top' && sy + y >= EOY) continue; shade(b, sx + x, sy + y); }
    }
    blitScaled(b, src, CX + CARD_W / 2, c.y + CARD_H / 2, c.sx, 1);
  };
  const drawCoin = o => {
    const off = 2 + (o.s - 1) * 22, rr = Math.round(22 + (o.s - 1) * 4);
    shadeDisc(b, o.x + off, o.y + off, rr);
    blitScaled(b, o.face === 'back' ? K.coinB : K.coinF, o.x, o.y, o.s, o.s);
  };
  if (c.layer === 'in') drawCard();
  for (const o of st.coins || []) if (o.show && o.layer === 'in') drawCoin(o);
  envFront(b, EOX, EOY, K.opt, st.t);
  if (st.t > 0.55 && st.glint) { // 실링 반짝임
    const gx = EOX + EW / 2 - 12, gy = EOY + st.t * FLAP - 17, g = st.glint;
    b.px(gx, gy, 'G1'); if (g > 1) { b.px(gx - 1, gy, 'G1'); b.px(gx + 1, gy, 'G1'); b.px(gx, gy - 1, 'G1'); b.px(gx, gy + 1, 'G1'); }
    if (g > 2) { b.px(gx - 2, gy, 'G2'); b.px(gx + 2, gy, 'G2'); b.px(gx, gy - 2, 'G2'); b.px(gx, gy + 2, 'G2'); }
  }
  if (c.layer === 'top') drawCard();
  for (const o of st.coins || []) if (o.show && o.layer !== 'in') drawCoin(o);
  return b;
}
function sceneKit(opt) { return { opt, front: cardFront(), back: cardBack(opt.url), coinF: coin('silver', 'front'), coinB: coin('silver', 'back'), qr: qrRect(opt.url) }; }

/* ---------- 장면 순서 ---------- */
const FPS_MS = 60;
function closedState(glint = 0) { return { t: 1, card: { y: CARD_IN, layer: 'in', face: 'front', sx: 1, lift: 0 }, coins: [], glint }; }
// 여는 순서: 덮개 → 카드가 은화 두 닢을 얹은 채 위로 빠져나옴 → 카드만 봉투 위로 내려앉고 은화는 펼친 덮개 위에 남음
function openSeq(spots) {
  const F = [];
  const card = (y, layer, lift = 0) => ({ y: Math.round(y), layer, face: 'front', sx: 1, lift });
  // 은화는 카드에 얹혀 같이 움직이다가(카드가 다 나온 자리에서 덮개 위 제자리와 맞는다), 카드가 빠져 내려가면 그 자리에 남는다
  const riding = (cy, layer, s = 1, dx = [0, 0], dy = [0, 0]) => spots.map((o, i) => ({ ...o, x: o.x + dx[i], y: Math.round(o.y + (cy - CARD_OUT) + dy[i]), s, show: true, layer }));
  for (let k = 1; k <= 8; k++) F.push({ t: 1 - 2 * easeIO(k / 8), card: card(CARD_IN, 'in'), coins: [], d: k === 8 ? 260 : FPS_MS });
  // 올라올 때: 카드가 멈추는 순간 은화가 관성으로 살짝 더 올라갔다가 내려앉는다
  const lift = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -1, -2];
  for (let k = 1; k <= 12; k++) { const y = CARD_IN + (CARD_OUT - CARD_IN) * easeIO(k / 12); F.push({ t: -1, card: card(y, 'in'), coins: riding(y, 'in', 1, [0, 0], [lift[k - 1], lift[Math.max(0, k - 2)]]), d: k === 12 ? 120 : FPS_MS }); }
  F.push({ t: -1, card: card(CARD_OUT, 'in'), coins: riding(CARD_OUT, 'in', 1, [0, 0], [-1, -1]), d: 80 });
  // 내려갈 때: 밑에서 빠져나가는 카드에 끌려 은화가 아래로 조금 밀리고 좌우로 흔들리다 멈춘다(두 닢이 조금 어긋나게)
  const DRAG = 3, wob = [1, -1];
  for (let k = 1; k <= 12; k++) {
    const p = easeIO(k / 12), y = CARD_OUT + (CARD_REST - CARD_OUT) * p, fade = 1 - k / 12;
    const dy = [0, 1].map(i => Math.round(DRAG * easeOut(Math.min(1, (k - i) / 10)) + 1.2 * Math.sin(Math.PI * (k - i) / 4) * fade));
    const dx = [0, 1].map(i => Math.round(wob[i] * 1.4 * Math.sin(Math.PI * (k + i) / 3) * fade));
    F.push({ t: -1, card: card(y, 'top', Math.round(4 * Math.sin(Math.PI * p))), coins: riding(CARD_OUT, 'top', 1, dx, dy), d: FPS_MS });
  }
  const fin = card(CARD_REST, 'top');
  F.push({ t: -1, card: fin, coins: riding(CARD_OUT, 'top', 1, [0, 0], [DRAG, DRAG]), d: 200 });
  return F;
}
// 카드 뒤집기: 폭이 줄었다가 반대 면으로 다시 늘어난다. 가운데쯤 살짝 들린다
function flipSeq(base, toFace) {
  const F = [];
  for (let k = 1; k <= 8; k++) { const a = Math.PI * k / 8, sx = Math.max(0.04, Math.abs(Math.cos(a))); F.push({ ...base, card: { ...base.card, sx, face: k < 4 ? base.card.face : toFace, lift: Math.round(3 * Math.sin(a)) }, d: 45 }); }
  F[F.length - 1].card.sx = 1; F[F.length - 1].card.lift = 0;
  return F;
}

/* ---------- 화면에서 움직이기 ---------- */
function mountInvite(canvas, opt, seed) {
  const K = sceneKit(opt), spots = coinSpots(seed);
  const off = document.createElement('canvas'); off.width = SW; off.height = SH;
  const octx = off.getContext('2d'), img = octx.createImageData(SW, SH), ctx = canvas.getContext('2d');
  canvas.width = SW; canvas.height = SH;
  const rgbOf = {}; const rgb = h => rgbOf[h] || (rgbOf[h] = [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]);
  const show = st => { const b = renderScene(st, K), d = img.data; for (let i = 0; i < b.d.length; i++) { const v = b.d[i] || C.BG, [r, g, bl] = rgb(v); d[i * 4] = r; d[i * 4 + 1] = g; d[i * 4 + 2] = bl; d[i * 4 + 3] = 255; } octx.putImageData(img, 0, 0); ctx.imageSmoothingEnabled = false; ctx.drawImage(off, 0, 0); };
  let phase = 'closed', cur = closedState(), timer = null, tick = 0, alive = true;
  const play = (frames, done) => { let i = 0; const step = () => { if (!alive) return; if (i >= frames.length) { done && done(); return; } cur = frames[i++]; show(cur); timer = setTimeout(step, cur.d); }; step(); };
  // 닫혀 있는 동안 실링이 가끔 반짝인다(눌러 보라는 표시)
  const idle = () => { if (!alive || phase !== 'closed') return; tick++; const g = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 2, 3, 2, 1][tick % 23]; show(closedState(g)); timer = setTimeout(idle, 90); };
  idle();
  const toScene = e => { const r = canvas.getBoundingClientRect(); return [(e.clientX - r.left) * SW / r.width, (e.clientY - r.top) * SH / r.height]; };
  const inCard = (x, y) => x >= CX && x < CX + CARD_W && y >= CARD_REST && y < CARD_REST + CARD_H;
  const inEnv = (x, y) => x >= EOX && x < EOX + EW && y >= EOY - 4 && y < EOY + EH;
  canvas.addEventListener('pointermove', e => { const [x, y] = toScene(e); canvas.style.cursor = (phase === 'closed' && inEnv(x, y)) || (phase === 'open' && inCard(x, y)) ? 'pointer' : 'default'; });
  canvas.addEventListener('click', e => {
    const [x, y] = toScene(e);
    if (phase === 'closed' && inEnv(x, y)) { clearTimeout(timer); phase = 'busy'; play(openSeq(spots), () => { phase = 'open'; }); return; }
    if (phase !== 'open' || !inCard(x, y)) return;
    const q = K.qr, lx = x - CX, ly = y - CARD_REST;
    if (cur.card.face === 'back' && q && lx >= q.x && lx < q.x + q.w && ly >= q.y && ly < q.y + q.h && /^https?:\/\//.test(opt.url)) { goTo(opt.url); return; }
    phase = 'busy'; play(flipSeq(cur, cur.card.face === 'front' ? 'back' : 'front'), () => { phase = 'open'; });
  });
  return { stop() { alive = false; clearTimeout(timer); } };
}
function goTo(url) { try { if (window.top !== window.self) { window.open(url, '_blank', 'noopener'); return; } } catch (e) { window.open(url, '_blank', 'noopener'); return; } location.href = url; }

/* ---------- GIF: 닫힘 → 열림 → 은화 → 뒷면(QR) → 앞면 ---------- */
function gifFrames(opt, seed) {
  const K = sceneKit(opt), F = [];
  F.push({ ...closedState(0), d: 900 });
  [1, 2, 3, 2, 1].forEach(g => F.push({ ...closedState(g), d: 70 }));
  F.push({ ...closedState(0), d: 400 });
  const open = openSeq(coinSpots(seed)); F.push(...open);
  const rest = { ...open[open.length - 1] }; rest.d = 1800; F.push(rest);
  const toBack = flipSeq(rest, 'back'); toBack[toBack.length - 1].d = 3200; F.push(...toBack);
  const backRest = toBack[toBack.length - 1];
  const toFront = flipSeq(backRest, 'front'); toFront[toFront.length - 1].d = 1500; F.push(...toFront);
  return F.map(st => ({ buf: renderScene(st, K), d: st.d }));
}
function toGIF(frames, s) {
  const { GIFEncoder } = window.gifenc, gif = GIFEncoder(), pal = [], idx = new Map();
  const rgb = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  for (const f of frames) for (const c of f.buf.d) if (c && !idx.has(c)) { idx.set(c, pal.length); pal.push(rgb(c)); }
  while (pal.length < 2) pal.push([0, 0, 0]);
  frames.forEach((f, n) => {
    const b = f.buf, W = b.w * s, H = b.h * s, out = new Uint8Array(W * H);
    for (let y = 0; y < b.h; y++) for (let x = 0; x < b.w; x++) { const v = idx.get(b.d[y * b.w + x]) || 0; for (let j = 0; j < s; j++) out.fill(v, (y * s + j) * W + x * s, (y * s + j) * W + x * s + s); }
    gif.writeFrame(out, W, H, { palette: n === 0 ? pal : undefined, delay: f.d, repeat: 0 });
  });
  gif.finish(); return new Blob([gif.bytes()], { type: 'image/gif' });
}
function lastScene(opt, seed) { const K = sceneKit(opt), o = openSeq(coinSpots(seed)); return renderScene(o[o.length - 1], K); }

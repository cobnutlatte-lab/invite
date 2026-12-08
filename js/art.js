/* 초대장 · 주화 도트 그림
 * 모든 그림은 작은 픽셀 버퍼(Buf)에 그린 뒤, 화면·PNG는 정수배로 키우고 SVG는 픽셀을 사각형으로 내보낸다. */
'use strict';
const C = {
  K: '#0c0a0c', I: '#2a1216', // 잉크 · 소인 잉크
  P1: '#f6efe0', P2: '#ebe0c9', P3: '#d6c6a6', P4: '#b3a281', // 종이
  G1: '#fff3c4', G2: '#efcd72', G3: '#c49a45', G4: '#8a6a28', G5: '#4f3a14', // 금
  R1: '#cf3f4c', R2: '#a92434', R2b: '#b22c3c', R2d: '#9a1f30', R3: '#8a1a2a', R4: '#64101e', R5: '#3e0812', // 봉투 빨강
  M: '#7a1a26', M2: '#a83a46', // 카드 글씨 · 자수
  S1: '#ffffff', S2: '#dcdce4', S3: '#a9a9b5', S4: '#6e6e7a', S5: '#3a3a44', S6: '#1e1e26', // 은
  B1: '#cfe6ff', B2: '#86b8ec', B3: '#4d8fd6', B4: '#2a5a9a', B5: '#15305a', // 파랑
  N1: '#ecd0a8', N2: '#c99f6e', N3: '#9a7650', N4: '#5f4630', N5: '#33251a', // 청동
  BG: '#0c0a0c', BG2: '#16121a',
};

class Buf {
  constructor(w, h, bg = null) { this.w = w; this.h = h; this.d = new Array(w * h).fill(bg); }
  get(x, y) { return x < 0 || y < 0 || x >= this.w || y >= this.h ? undefined : this.d[y * this.w + x]; }
  px(x, y, c) { x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x >= this.w || y >= this.h || c == null) return; this.d[y * this.w + x] = C[c] || c; }
  rect(x, y, w, h, c) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.px(x + i, y + j, c); }
  hline(x0, x1, y, c) { for (let x = x0; x <= x1; x++) this.px(x, y, c); }
  vline(x, y0, y1, c) { for (let y = y0; y <= y1; y++) this.px(x, y, c); }
  line(x0, y0, x1, y1, c) { let dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1, e = dx + dy; for (;;) { this.px(x0, y0, c); if (x0 === x1 && y0 === y1) break; const e2 = 2 * e; if (e2 >= dy) { e += dy; x0 += sx; } if (e2 <= dx) { e += dx; y0 += sy; } } }
  // 스프라이트: 문자열 배열, map으로 글자 → 색 키
  spr(rows, x, y, map, flip = false) { rows.forEach((r, j) => [...r].forEach((ch, i) => { const c = map[ch]; if (c) this.px(x + (flip ? r.length - 1 - i : i), y + j, c); })); }
  blit(b, x, y) { for (let j = 0; j < b.h; j++) for (let i = 0; i < b.w; i++) { const c = b.d[j * b.w + i]; if (c != null) this.px(x + i, y + j, c); } }
}
// 원·타원 안쪽 판정(픽셀 중심 기준)
const inEl = (x, y, cx, cy, rx, ry) => ((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 <= 1;
// 결정적 잡음(같은 그림은 늘 같은 모양)
const hash = (x, y, s = 0) => { let h = (x * 374761393 + y * 668265263 + s * 2147483647) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

/* ---------- 글자: 갈무리 글꼴을 작은 캔버스에 그리고 문턱값으로 픽셀만 남긴다 ---------- */
const FONT = { g11: { f: '12px Galmuri11', h: 12, base: 10 }, g9: { f: '10px Galmuri9', h: 10, base: 8 }, g7: { f: '8px Galmuri7', h: 8, base: 7 } };
function textMask(str, font) {
  const F = FONT[font], cv = document.createElement('canvas'), x = cv.getContext('2d');
  x.font = F.f; const w = Math.ceil(x.measureText(str).width) + 2;
  cv.width = w; cv.height = F.h + 4; const c = cv.getContext('2d');
  c.font = F.f; c.textBaseline = 'alphabetic'; c.fillStyle = '#000'; c.fillText(str, 0, F.base + 1);
  const d = c.getImageData(0, 0, cv.width, cv.height).data, m = [];
  let minX = w, maxX = -1;
  for (let y = 0; y < cv.height; y++) for (let i = 0; i < w; i++) if (d[(y * w + i) * 4 + 3] > 110) { m.push([i, y]); minX = Math.min(minX, i); maxX = Math.max(maxX, i); }
  return { pts: m.map(([i, y]) => [i - minX, y]), w: maxX < 0 ? 0 : maxX - minX + 1 };
}
function text(b, str, x, y, font, c, align = 'left', shadow = null) {
  const t = textMask(str, font); const ox = align === 'center' ? Math.round(x - t.w / 2) : align === 'right' ? x - t.w : x;
  if (shadow) for (const [i, j] of t.pts) b.px(ox + i + 1, y + j + 1, shadow);
  for (const [i, j] of t.pts) b.px(ox + i, y + j, c);
  return t.w;
}

/* ---------- 도형으로 마스크 만들기(도트 모티프를 매끈하게) ---------- */
// shapes: ['e', cx, cy, rx, ry, tag] 타원 · ['t', x1,y1,x2,y2,x3,y3, tag] 삼각형 · ['p', [[x,y]...], tag] 다각형 · ['c', [[x,y]...], r, tag] 굵은 선. tag '-'는 지우기
function shapeMask(W, H, shapes) {
  const rows = [];
  const inTri = (px, py, a) => { const [x1, y1, x2, y2, x3, y3] = a, d = (x, y, ax, ay, bx, by) => (x - bx) * (ay - by) - (ax - bx) * (y - by); const d1 = d(px, py, x1, y1, x2, y2), d2 = d(px, py, x2, y2, x3, y3), d3 = d(px, py, x3, y3, x1, y1); return !((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0)); };
  const inPoly = (x, y, P) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [xi, yi] = P[i], [xj, yj] = P[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; };
  const nearPath = (x, y, P, r) => { for (let i = 0; i < P.length - 1; i++) { const [ax, ay] = P[i], [bx, by] = P[i + 1], dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1))); if (Math.hypot(x - ax - t * dx, y - ay - t * dy) <= r) return true; } return false; };
  for (let j = 0; j < H; j++) { let r = ''; for (let i = 0; i < W; i++) { const x = i + 0.5, y = j + 0.5; let ch = '.';
    for (const s of shapes) { const tag = s[s.length - 1];
      const hit = s[0] === 'e' ? ((x - s[1]) / s[3]) ** 2 + ((y - s[2]) / s[4]) ** 2 <= 1 : s[0] === 't' ? inTri(x, y, s.slice(1, 7)) : s[0] === 'p' ? inPoly(x, y, s[1]) : nearPath(x, y, s[1], s[2]);
      if (hit) ch = tag === '-' ? '.' : tag; }
    r += ch; } rows.push(r); }
  return rows;
}

/* ---------- 모티프 ---------- */
// 고양이 얼굴(실링 왁스 양각)
const CAT_FACE = [
  '.#.............#.',
  '.##...........##.',
  '.###.........###.',
  '.####.......####.',
  '.###############.',
  '#################',
  '#################',
  '####..#####..####',
  '####..#####..####',
  '#################',
  '########.########',
  '.######...######.',
  '..#############..',
  '...###########...',
  '.....#######.....',
];
// 앉은 고양이(옆모습, 십자수용 칸, 오른쪽을 본다). o = 금실 눈
const CAT_SIT = [
  '...........#...#',
  '...........##.##',
  '...........#####',
  '..........######',
  '..........###o##',
  '..........######',
  '...........####.',
  '...........###..',
  '..........####..',
  '.........#####..',
  '........######..',
  '.......#######..',
  '......########..',
  '......########..',
  '.....#########..',
  '.....######.##..',
  '.....######.##..',
  '.#...######.##..',
  '.#....#####.##..',
  '..#############.',
  '...############.',
];
// 은화 앞면: 검은 고양이 옆얼굴(오른쪽을 본다). o = 금색 눈, i = 귓속, p = 동공
const CAT_PROFILE = shapeMask(26, 26, [
  ['p', [[4, 15], [15, 17], [17.5, 26], [2.5, 26]], '#'],
  ['e', 11.4, 11.8, 8.6, 7.6, '#'],
  ['p', [[13, 6.4], [17.6, 8], [20.2, 10.8], [21.8, 12.6], [21.6, 14.4], [20, 15.4], [19.4, 17], [16.4, 18.4], [12, 18]], '#'],
  ['e', 14, 15.8, 6, 3.4, '#'],
  ['t', 3.6, 8.6, 4.4, 0.8, 9.6, 5.2, '#'], ['t', 8.6, 6.4, 12.4, -0.6, 16.2, 6.8, '#'],
  ['t', 10.6, 5.8, 12.4, 1.8, 14.4, 6.2, 'i'], ['t', 5, 7, 5.4, 2.8, 8, 5.2, 'i'],
  ['e', 17.2, 10.6, 1.9, 1.15, 'o'], ['e', 17.4, 10.6, 0.45, 1.05, 'p'],
]);
// 파랑새: 물까치 모양(가는 몸, 검은 머리 덮개, 아주 긴 꼬리). k = 머리 덮개, e = 눈, b = 부리, w = 날개·꼬리, t = 꼬리 끝
const BIRD_SHAPES = [
  ['p', [[12, 15], [14.6, 17.4], [4.4, 28.8], [1.4, 27.2]], 'w'],
  ['p', [[1.4, 27.2], [3.4, 25.6], [5, 27.2], [4.4, 28.8], [2.6, 29.6]], 't'],
  ['e', 18, 13.6, 7.2, 4.8, '#'], ['e', 21.2, 14.4, 4.6, 4.4, '#'], ['e', 23.6, 8.8, 3.9, 3.7, '#'],
  ['t', 26.8, 7.6, 30.8, 8.8, 26.8, 10.2, 'b'],
  ['e', 23.6, 7.4, 4.1, 2.8, 'k'], ['p', [[19.6, 8.2], [27.2, 7.6], [27.2, 9.4], [20, 10.4]], 'k'],
  ['e', 16.2, 12.4, 5.4, 2.8, 'w'], ['p', [[11, 12.6], [16, 11.4], [12.6, 15.4]], 'w'],
  ['c', [[18.6, 18], [18.4, 20.6]], 0.55, '#'], ['c', [[21, 18], [21.4, 20.6]], 0.55, '#'], ['c', [[17.2, 20.8], [22.8, 20.8]], 0.5, '#'],
  ['e', 24.8, 8.4, 0.75, 0.75, 'e'],
];
const BIRD = shapeMask(32, 30, BIRD_SHAPES);
// 깃털(파랑새 뒷면): 대롱을 따라 폭이 변하는 깃, 중간중간 갈라진 틈. | = 깃대
const FEATHER = (() => { const W = 28, H = 28, rows = []; const A = [4, 25], B = [25, 3];
  for (let j = 0; j < H; j++) { let r = ''; for (let i = 0; i < W; i++) { const x = i + 0.5, y = j + 0.5, dx = B[0] - A[0], dy = B[1] - A[1], L = Math.hypot(dx, dy);
    const t = ((x - A[0]) * dx + (y - A[1]) * dy) / (L * L), side = ((x - A[0]) * dy - (y - A[1]) * dx) / L, d = Math.abs(side);
    let ch = '.';
    if (t >= 0 && t <= 1) { const wv = t < 0.12 ? 0 : 5.4 * Math.pow(Math.sin(Math.PI * (t - 0.12) / 0.88), 0.75) * (side > 0 ? 1 : 0.85);
      const gap = (side > 0 && Math.abs(t - 0.55) < 0.025 && d > 1.5) || (side < 0 && Math.abs(t - 0.42) < 0.025 && d > 1.5);
      if (d <= wv && !gap) ch = '#'; if (d < 0.6) ch = '|'; }
    r += ch; } rows.push(r); } return rows; })();
// 쥐: 토끼처럼 뒷발로 서서 앞발을 든 자세(오른쪽을 본다). e = 눈, n = 코, i = 귓속, t = 꼬리, a = 앞발
const RAT = shapeMask(26, 33, [
  ['c', [[7, 28.5], [3, 31], [0.9, 28.4], [1, 24.2], [2.4, 21.6]], 0.95, 't'],
  ['e', 11.6, 21, 6.4, 8.6, '#'], ['e', 10, 26.6, 6, 4.8, '#'], ['e', 14, 31.2, 4.6, 1.3, '#'],
  ['e', 15.4, 11, 5.2, 4.6, '#'], ['t', 18, 7.6, 24.6, 11.6, 18, 14.4, '#'],
  ['e', 12.4, 6, 3.4, 3.4, '#'], ['e', 12.6, 6.2, 1.8, 1.9, 'i'],
  ['c', [[15.4, 16.4], [18.4, 17.2], [19.6, 15.6]], 0.85, 'a'], ['c', [[15, 18.6], [18.2, 19.6], [19.6, 18.4]], 0.8, 'a'],
  ['e', 18.6, 9.6, 0.75, 0.75, 'e'], ['e', 23.6, 11.4, 0.85, 0.85, 'n'],
]);
// 꺼진 K(은화 뒷면): o = 꺼진 전구
const K_BULBS = [
  'o.....o',
  'o....o.',
  'o...o..',
  'o..o...',
  'oo.....',
  'o..o...',
  'o...o..',
  'o....o.',
  'o.....o',
];
// 구석 덩굴 장식(왼쪽 위 기준, 나머지는 뒤집어서)
const CORNER = [
  '##########.',
  '#.........#',
  '#.###.....#',
  '#.#..#.....',
  '#.#.##.....',
  '#..#.......',
  '#..........',
  '#..........',
  '#..........',
  '.#.........',
];

/* ---------- 양각(엠보스): 마스크 바깥 이웃을 보고 위·왼쪽은 밝게, 아래·오른쪽은 어둡게 ---------- */
function emboss(b, mask, ox, oy, tone) {
  const H = mask.length, W = mask[0].length, on = (i, j) => j >= 0 && j < H && i >= 0 && i < W && mask[j][i] === '#';
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    if (!on(i, j)) continue;
    const tl = !on(i - 1, j) || !on(i, j - 1), br = !on(i + 1, j) || !on(i, j + 1);
    b.px(ox + i, oy + j, tl && !br ? tone.hi : br && !tl ? tone.lo : tone.mid);
  }
  // 그림자: 오른쪽 아래 바깥
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) if (on(i, j) && !on(i + 1, j + 1)) b.px(ox + i + 1, oy + j + 1, tone.sh);
}

/* ---------- 주화 ---------- */
const METAL = {
  silver: { a: 'S1', b: 'S2', c: 'S3', d: 'S4', e: 'S5', o: 'S6' },
  blue: { a: 'B1', b: 'B2', c: 'B3', d: 'B4', e: 'B5', o: 'K' },
  bronze: { a: 'N1', b: 'N2', c: 'N3', d: 'N4', e: 'N5', o: 'K' },
};
function coinBase(m) {
  const S = 48, b = new Buf(S, S), cx = 24, cy = 24, R = 23;
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    if (!inEl(x, y, cx, cy, R, R)) continue;
    const dx = x + 0.5 - cx, dy = y + 0.5 - cy, r = Math.hypot(dx, dy), lit = (-dx - dy) / (r || 1); // 왼쪽 위가 밝다
    let c;
    if (r > R - 1) c = m.o;                                  // 외곽선
    else if (r > R - 4) c = lit > 0.35 ? m.a : lit > -0.2 ? m.b : lit > -0.7 ? m.c : m.d; // 테두리(볼록)
    else if (r > R - 5) c = lit > 0 ? m.d : m.b;              // 테두리 안쪽 홈(오목)
    else c = (hash(x, y, 7) < 0.02 ? (lit > 0 ? m.b : m.d) : m.c); // 바탕(살짝 거친 결)
    b.px(x, y, c);
  }
  // 바탕 그러데이션: 왼쪽 위는 한 톤 밝게
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const dx = x + 0.5 - cx, dy = y + 0.5 - cy; if (Math.hypot(dx, dy) < R - 6 && dx + dy < -14 && b.get(x, y) === C[m.c]) b.px(x, y, m.b); }
  // 구슬 띠
  const n = 28; for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2, rr = R - 7, x = Math.round(cx - 0.5 + Math.cos(a) * rr), y = Math.round(cy - 0.5 + Math.sin(a) * rr); const lit = -Math.cos(a) - Math.sin(a); b.px(x, y, lit > 0 ? m.a : m.d); }
  return b;
}
// 마스크(문자열 배열)를 좌우로 뒤집기
// 문자열 그림을 정수배가 아닌 크기로 늘리기(가장 가까운 칸)
const scaleRows = (rows, W, H) => [...Array(H)].map((_, j) => [...Array(W)].map((_, i) => rows[Math.floor(j * rows.length / H)][Math.floor(i * rows[0].length / W)]).join(''));
const flipRows = rows => rows.map(r => [...r].reverse().join(''));
// 바탕보다 한 단 솟은 양각 + 글자별 덧칠
function relief(b, rows, ox, oy, tone, paint = {}) {
  const sh = rows.map(r => r.replace(/[^.]/g, '#'));
  emboss(b, sh, ox, oy, tone);
  b.spr(rows, ox, oy, paint);
}
function coin(kind, side) {
  if (kind === 'silver') {
    const m = METAL.silver, b = coinBase(m);
    if (side === 'front') {
      // 검은 칠보 고양이(카드 앞면과 같은 앉은 고양이) + 금색 눈. 둘레는 은 한 줄(왼쪽 위 밝게)
      const R = scaleRows(CAT_SIT, 19, 25), ox = 14, oy = 11, H = R.length, W = R[0].length, on = (i, j) => j >= 0 && j < H && i >= 0 && i < W && R[j][i] !== '.';
      for (let j = -1; j <= H; j++) for (let i = -1; i <= W; i++) if (!on(i, j) && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, c]) => on(i + a, j + c))) b.px(ox + i, oy + j, i + j < (W + H) / 2 ? 'S1' : 'S4');
      b.spr(R, ox, oy, { '#': 'S6', o: 'G2' });
    } else {
      // 꺼진 K: 전구 소켓(검정 테) + 회색 유리 + 작은 반사
      const K = shapeMask(22, 26, [['p', [[2, 1], [7.5, 1], [7.5, 25], [2, 25]], '#'], ['p', [[7, 11], [15, 1], [21, 1], [10, 13.5]], '#'], ['p', [[10, 11.5], [21, 25], [15, 25], [7, 15]], '#']]);
      relief(b, K, 13, 11, { hi: 'S1', mid: 'S2', lo: 'S4', sh: 'S5' });
      const bulbs = [[4, 3], [4, 8], [4, 13], [4, 18], [4, 23], [17, 3], [13, 7.5], [9.5, 12], [13, 17], [17, 22]];
      for (const [i, j] of bulbs) { const x = 13 + Math.round(i) - 1, y = 11 + Math.round(j) - 1; b.px(x, y, 'S5'); b.px(x + 1, y, 'S5'); b.px(x, y + 1, 'S5'); b.px(x + 1, y + 1, 'S6'); b.px(x, y, 'S3'); }
    }
    return b;
  }
  if (kind === 'blue') {
    const m = METAL.blue, b = coinBase(m), tone = { hi: 'B1', mid: 'B2', lo: 'B4', sh: 'B5' };
    if (side === 'front') relief(b, BIRD, 8, 9, { hi: 'S1', mid: 'B1', lo: 'B2', sh: 'B5' }, { w: 'B4', k: 'B5', e: 'B1', b: 'B5', t: 'S2' });
    else relief(b, FEATHER, 10, 10, tone, { '|': 'B1' });
    return b;
  }
  // 서생원 주화: 앞뒤 모두 쥐, 서로 반대쪽을 본다
  const m = METAL.bronze, b = coinBase(m), tone = { hi: 'N1', mid: 'N2', lo: 'N4', sh: 'N5' };
  const rows = side === 'back' ? flipRows(RAT) : RAT;
  relief(b, rows, 11, 7, tone, { e: 'N5', n: 'N5', i: 'N4', t: 'N4', a: 'N1' });
  return b;
}

/* ---------- 실링 왁스(금색, 고양이 얼굴) ---------- */
function waxSeal(b, cx, cy) {
  const R = 21;
  // 녹아 퍼진 가장자리: 반지름을 각도에 따라 흔든다
  for (let y = cy - R - 4; y <= cy + R + 4; y++) for (let x = cx - R - 4; x <= cx + R + 4; x++) {
    const dx = x + 0.5 - cx, dy = y + 0.5 - cy, a = Math.atan2(dy, dx), r = Math.hypot(dx, dy);
    const edge = R + 1.1 * Math.sin(a * 5 + 0.7) + 0.7 * Math.sin(a * 8 + 2.1) + 0.6 * Math.sin(a * 3 + 1.3) + (dy > 0 ? 0.6 : 0);
    if (r > edge + 1) continue;
    const lit = (-dx - dy) / (r || 1);
    let c = r > edge ? 'G5' : r > edge - 1.5 ? (lit > 0.3 ? 'G1' : lit > -0.4 ? 'G2' : 'G4') : (lit > 0.5 ? 'G2' : 'G3');
    if (r > edge - 1.5 && r <= edge && lit > 0.75) c = 'G1';
    b.px(x, y, c);
  }
  // 도장 찍힌 원형 홈
  const r2 = 15;
  for (let y = cy - 17; y <= cy + 17; y++) for (let x = cx - 17; x <= cx + 17; x++) {
    const dx = x + 0.5 - cx, dy = y + 0.5 - cy, r = Math.hypot(dx, dy); if (r > r2 + 0.5) continue;
    const a = (-dx - dy) / (r || 1);
    if (r > r2 - 1) b.px(x, y, a > 0 ? 'G4' : 'G1'); // 홈 테두리: 위는 그림자, 아래는 빛
    else b.px(x, y, 'G3');
  }
  // 작은 점 띠
  for (let k = 0; k < 24; k++) { const a = k / 24 * Math.PI * 2; b.px(Math.round(cx - 0.5 + Math.cos(a) * (r2 - 2.6)), Math.round(cy - 0.5 + Math.sin(a) * (r2 - 2.6)), 'G4'); }
  emboss(b, CAT_FACE, cx - 8, cy - 8, { hi: 'G1', mid: 'G2', lo: 'G4', sh: 'G5' });
  // 고양이 눈은 움푹
  [[4,7],[5,7],[4,8],[5,8],[11,7],[12,7],[11,8],[12,8]].forEach(([i, j]) => b.px(cx - 8 + i, cy - 8 + j, j === 7 ? 'G4' : 'G3'));
  // 하이라이트 한 점
  b.px(cx - 14, cy - 14, 'G1'); b.px(cx - 13, cy - 15, 'G1');
}

/* ---------- 봉투(뒷면) ----------
 * 몸통 EW×EH. 덮개는 t로 연다: t=1 닫힘(아래로 접힘) → 0 납작 → -1 활짝(위로 펼침).
 * 안쪽(envBack) → 카드·주화 → 주머니(envFront) 순서로 그리면 카드가 봉투 안에서 나오는 것처럼 보인다. */
const EW = 264, EH = 176, FLAP = Math.round(EH * 0.62), VY = Math.round(EH * 0.42);
function envBack(b, ox, oy, t) {
  for (let y = oy; y < oy + EH; y++) for (let x = ox; x < ox + EW; x++) b.px(x, y, hash(x, y, 13) < 0.03 ? 'R5' : 'R4');
  if (t < 0) { // 위로 펼친 덮개(안쪽 면)
    const ay = oy + t * FLAP, cx = ox + EW / 2;
    for (let y = Math.floor(ay); y < oy; y++) { const half = (y - ay) / (oy - ay) * (EW / 2); for (let x = Math.ceil(cx - half); x <= Math.floor(cx + half - 1); x++) b.px(x, y, hash(x, y, 17) < 0.03 ? 'R2' : 'R3'); }
    b.line(ox, oy - 1, Math.round(cx) - 1, Math.round(ay), 'R2'); b.line(ox + EW - 1, oy - 1, Math.round(cx), Math.round(ay), 'R4');
    b.hline(ox, ox + EW - 1, oy - 1, 'R5');
  }
}
function envFront(b, ox, oy, opt, t) {
  const cx = ox + EW / 2, x1 = ox + EW - 1, y1 = oy + EH - 1;
  const PY = oy + Math.round(EH * 0.46), BY = oy + Math.round(EH * 0.5); // 양옆 날개가 만나는 점 · 아래 날개 꼭짓점
  const side = (x, y) => { const d = Math.abs(x + 0.5 - cx) / (EW / 2); return y + 0.5 >= oy + (PY - oy) * (1 - d); }; // V자 입구 아래
  const bottom = (x, y) => { const d = Math.abs(x + 0.5 - cx) / (EW / 2); return y + 0.5 >= BY + (y1 - BY) * d; };
  for (let y = oy; y <= y1; y++) for (let x = ox; x <= x1; x++) {
    if (!side(x, y)) continue; const n = hash(x, y, 3);
    if (bottom(x, y)) b.px(x, y, n < 0.035 ? 'R2b' : n > 0.975 ? 'R3' : 'R2');           // 아래 날개(중간 톤)
    else if (x + 0.5 < cx) b.px(x, y, n < 0.035 ? 'R1' : n > 0.975 ? 'R2' : 'R2b');     // 왼쪽 날개(빛 받는 쪽)
    else b.px(x, y, n < 0.035 ? 'R2' : n > 0.975 ? 'R3' : 'R2d');                       // 오른쪽 날개(그늘)
  }
  // V자 입구 테두리(양옆 날개 윗변)
  b.line(ox, oy, Math.round(cx) - 1, PY, 'R1'); b.line(x1, oy, Math.round(cx), PY, 'R2');
  // 아래 날개 윗변: 가장자리 빛 + 옆 날개에 지는 그림자
  b.line(ox, y1, Math.round(cx) - 1, BY, 'R1'); b.line(x1, y1, Math.round(cx), BY, 'R1');
  b.line(ox, y1 - 1, Math.round(cx) - 1, BY - 1, 'R3'); b.line(x1, y1 - 1, Math.round(cx), BY - 1, 'R4');
  b.line(x1, y1 - 2, Math.round(cx) + 1, BY - 1, 'R3');
  // 테두리
  b.vline(ox, oy, y1, 'R1'); b.vline(x1, oy, y1, 'R5'); b.hline(ox, x1, y1, 'R5'); b.hline(ox + 1, x1 - 1, y1 - 1, 'R4');
  // 소인(오른쪽) · 받는 분(왼쪽 아래)
  stampPost(b, x1 - 50, oy + 118, opt.date);
  stampTo(b, ox + 14, y1 - 32, opt.to);
  if (t > 0) { // 닫힌 덮개
    const ay = oy + t * FLAP;
    for (let y = oy; y <= ay; y++) { const half = (ay - y) / (ay - oy || 1) * (EW / 2); for (let x = Math.ceil(cx - half); x <= Math.floor(cx + half - 1); x++) { const n = hash(x, y, 5); b.px(x, y, n < 0.03 ? 'R2' : n > 0.98 ? 'R4' : 'R3'); } }
    b.hline(ox, x1, oy, 'R1');
    b.line(ox, oy, Math.round(cx) - 1, Math.round(ay), 'R1'); b.line(x1, oy, Math.round(cx), Math.round(ay), 'R1');
    b.line(ox, oy + 1, Math.round(cx) - 1, Math.round(ay) + 1, 'R5'); b.line(x1, oy + 1, Math.round(cx), Math.round(ay) + 1, 'R5');
    b.line(ox + 1, oy + 2, Math.round(cx) - 1, Math.round(ay) + 2, 'R4'); b.line(x1 - 1, oy + 2, Math.round(cx), Math.round(ay) + 2, 'R4');
    if (t > 0.55) waxSeal(b, Math.round(cx), Math.round(ay) - 2);
  }
}
function envelope(opt) {
  const b = new Buf(EW + 16, EH + 20), ox = 8, oy = 10;
  b.rect(ox + 3, oy + 4, EW, EH, 'BG2');
  envBack(b, ox, oy, 1); envFront(b, ox, oy, opt, 1);
  return b;
}
// 낡은 도장 잉크: 군데군데 빠진다
const ink = (b, x, y, s = 1) => { if (hash(x, y, 11 + s) > 0.14) b.px(x, y, 'I'); };
function stampPost(b, cx, cy, date) {
  const R = 25;
  for (let y = cy - R - 1; y <= cy + R + 1; y++) for (let x = cx - R - 1; x <= cx + R + 1; x++) {
    const r = Math.hypot(x + 0.5 - cx, y + 0.5 - cy);
    if ((r <= R && r > R - 1.6) || (r <= R - 4 && r > R - 5.3)) ink(b, x, y);
  }
  // 두 고리 사이 별 장식
  for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2 + 0.2; ink(b, Math.round(cx - 0.5 + Math.cos(a) * (R - 2.7)), Math.round(cy - 0.5 + Math.sin(a) * (R - 2.7)), 2); }
  // 날짜: 연도 / 월.일 두 줄
  const [yy, md] = splitDate(date);
  const tmp = new Buf(b.w, b.h);
  text(tmp, yy, cx, cy - 11, 'g9', 'I', 'center');
  tmp.hline(cx - 13, cx + 12, cy - 1, 'I');
  text(tmp, md, cx, cy + 2, 'g9', 'I', 'center');
  for (let y = 0; y < b.h; y++) for (let x = 0; x < b.w; x++) if (tmp.get(x, y) && hash(x, y, 43) > 0.05) b.px(x, y, 'I');
  // 물결 소인선(원 왼쪽으로)
  for (let k = 0; k < 4; k++) { const yb = cy - 9 + k * 6; for (let x = cx - R - 28; x < cx - R - 3; x++) { const y = Math.round(yb + 1.6 * Math.sin((x - cx) / 3.2)); ink(b, x, y, 4 + k); } }
}
function splitDate(s) { const m = String(s || '').match(/^(\d{4})[.\-/ ]?(\d{1,2})[.\-/ ]?(\d{1,2})$/); return m ? [m[1], `${m[2].padStart(2, '0')}.${m[3].padStart(2, '0')}`] : [String(s || ''), '']; }
function stampTo(b, x, y, to) {
  const tmp = new Buf(b.w, b.h), txt = new Buf(b.w, b.h);
  const label = '받는 분', name = (to || '').trim();
  const wl = textMask(label, 'g9').w, wn = Math.max(40, name ? textMask(name, 'g11').w : 0);
  const W = wl + wn + 30, H = 24;
  const box = (x0, y0, w, h) => { tmp.hline(x0, x0 + w - 1, y0, 'I'); tmp.hline(x0, x0 + w - 1, y0 + h - 1, 'I'); tmp.vline(x0, y0, y0 + h - 1, 'I'); tmp.vline(x0 + w - 1, y0, y0 + h - 1, 'I'); };
  box(x, y, W, H); box(x + 2, y + 2, W - 4, H - 4);
  text(txt, label, x + 7, y + 8, 'g9', 'I');
  const sx = x + wl + 14; tmp.vline(sx, y + 5, y + H - 6, 'I'); tmp.vline(sx + 2, y + 5, y + H - 6, 'I');
  if (name) text(txt, name, sx + 7, y + 6, 'g11', 'I');
  else tmp.hline(sx + 7, x + W - 8, y + H - 8, 'I');
  for (let j = 0; j < b.h; j++) for (let i = 0; i < b.w; i++) { if (tmp.get(i, j)) ink(b, i, j, 9); if (txt.get(i, j) && hash(i, j, 41) > 0.05) b.px(i, j, 'I'); }
}
/* ---------- 카드(앞: 문구 · 뒤: QR) ---------- */
function cardFrame(W, H) {
  const b = new Buf(W, H);
  // 종이 + 가장자리 바램
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const e = Math.min(x, y, W - 1 - x, H - 1 - y), n = hash(x, y, 21); b.px(x, y, e < 2 ? 'P3' : e < 4 && n < 0.4 ? 'P2' : n < 0.05 ? 'P2' : 'P1'); }
  b.hline(0, W - 1, 0, 'P4'); b.hline(0, W - 1, H - 1, 'P4'); b.vline(0, 0, H - 1, 'P4'); b.vline(W - 1, 0, H - 1, 'P4');
  // 금박 이중 테두리
  const m = 7;
  b.hline(m, W - 1 - m, m, 'G3'); b.hline(m, W - 1 - m, H - 1 - m, 'G4'); b.vline(m, m, H - 1 - m, 'G3'); b.vline(W - 1 - m, m, H - 1 - m, 'G4');
  b.hline(m + 1, W - 2 - m, m + 1, 'G2'); b.vline(m + 1, m + 1, H - 2 - m, 'G2');
  const m2 = m + 4;
  b.hline(m2, W - 1 - m2, m2, 'M'); b.hline(m2, W - 1 - m2, H - 1 - m2, 'M'); b.vline(m2, m2, H - 1 - m2, 'M'); b.vline(W - 1 - m2, m2, H - 1 - m2, 'M');
  // 점선(두 테두리 사이)
  for (let x = m + 4; x < W - m - 3; x += 3) { b.px(x, m + 2, 'G3'); b.px(x, H - 3 - m, 'G3'); }
  // 구석 덩굴
  const cm = { '#': 'G3' }, put = (fx, fy) => CORNER.forEach((r, j) => [...r].forEach((ch, i) => { if (ch !== '#') return; const x = fx ? W - 1 - (m2 + 2 + i) : m2 + 2 + i, y = fy ? H - 1 - (m2 + 2 + j) : m2 + 2 + j; b.px(x, y, (i + j) % 5 === 0 ? 'G2' : 'G3'); }));
  put(0, 0); put(1, 0); put(0, 1); put(1, 1);
  // 테두리 모서리 보석
  [[m, m], [W - 1 - m, m], [m, H - 1 - m], [W - 1 - m, H - 1 - m]].forEach(([x, y]) => { b.rect(x - 1, y - 1, 3, 3, 'G2'); b.px(x, y, 'M'); b.px(x - 1, y - 1, 'G1'); });
  return b;
}
// 위·아래 가운데 장식(왕관 모양 덩굴)
const CREST = [
  '.......#.......',
  '......###......',
  '.#...#####...#.',
  '#.#.#..#..#.#.#',
  '#..#...#...#..#',
  '.##....#....##.',
];
const CARD_LINES = ['귀하를 특별한 손님으로 모십니다.', '동반인 없이 홀로 와 주십시오.', '머무시는 동안 규칙을 지켜 주십시오.'];
const CARD_W = 248, CARD_H = 164;
function divider(b, cx, y) { b.hline(cx - 40, cx - 6, y, 'G3'); b.hline(cx + 5, cx + 39, y, 'G3'); b.rect(cx - 2, y - 2, 3, 3, 'G2'); b.px(cx - 1, y - 1, 'M'); b.px(cx - 42, y, 'G2'); b.px(cx + 41, y, 'G2'); }
function cardFront() {
  const W = CARD_W, H = CARD_H, b = cardFrame(W, H), cx = W / 2;
  b.spr(CREST, cx - 7, 17, { '#': 'G3' }); b.px(cx, 17, 'G1');
  divider(b, cx, 33);
  CARD_LINES.forEach((t, k) => text(b, t, cx, 53 + k * 22, 'g9', 'M', 'center'));
  divider(b, cx, 128);
  b.spr(CREST.slice().reverse(), cx - 7, H - 23, { '#': 'G3' });
  return b;
}
function makeQR(url) { try { const qr = qrcode(0, 'M'); qr.addData(url || ' '); qr.make(); return qr; } catch (e) { return null; } }
// 카드 안에서 QR이 차지하는 칸(여백 포함). 클릭 판정에 쓴다
function qrRect(url) { const qr = makeQR(url); if (!qr) return null; const n = qr.getModuleCount(), s = n <= 33 ? 3 : 2, size = n * s, q = s * 3, x0 = Math.round(CARD_W / 2 - size / 2), y0 = Math.round(CARD_H / 2 - size / 2); return { x: x0 - q, y: y0 - q, w: size + q * 2, h: size + q * 2, x0, y0, s, n }; }
function cardBack(url) {
  const W = CARD_W, H = CARD_H, b = cardFrame(W, H), cx = W / 2;
  const qr = makeQR(url);
  if (qr) {
    const n = qr.getModuleCount(), s = n <= 33 ? 3 : 2, size = n * s, q = s * 3, x0 = Math.round(cx - size / 2), y0 = Math.round(H / 2 - size / 2);
    b.rect(x0 - q, y0 - q, size + q * 2, size + q * 2, 'P1');
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) if (qr.isDark(j, i)) b.rect(x0 + i * s, y0 + j * s, s, s, 'K');
    const L = 10, X0 = x0 - q - 3, Y0 = y0 - q - 3, X1 = x0 + size + q + 2, Y1 = y0 + size + q + 2;
    [[X0, Y0, 1, 1], [X1, Y0, -1, 1], [X0, Y1, 1, -1], [X1, Y1, -1, -1]].forEach(([x, y, sx, sy]) => { for (let k = 0; k < L; k++) { b.px(x + k * sx, y, 'G3'); b.px(x, y + k * sy, 'G3'); } b.px(x + sx, y + sy, 'G2'); });
  }
  // 오른쪽 아래 작은 고양이 얼굴
  const fx = W - 42, fy = H - 38; b.spr(CAT_FACE, fx, fy, { '#': 'M' });
  [[4, 7], [5, 7], [4, 8], [5, 8], [11, 7], [12, 7], [11, 8], [12, 8]].forEach(([i, j]) => b.px(fx + i, fy + j, 'P1'));
  return b;
}

/* ---------- 내보내기 ---------- */
function toCanvas(b, s) { const cv = document.createElement('canvas'); cv.width = b.w * s; cv.height = b.h * s; const c = cv.getContext('2d'); for (let y = 0; y < b.h; y++) for (let x = 0; x < b.w; x++) { const v = b.d[y * b.w + x]; if (v) { c.fillStyle = v; c.fillRect(x * s, y * s, s, s); } } return cv; }
// SVG: 같은 색이 가로로 이어진 칸은 사각형 하나로 묶는다. 색마다 <g>로 모아 피그마에서 색을 한 번에 바꾸기 쉽다
function toSVG(b, s = 1) {
  const by = {};
  for (let y = 0; y < b.h; y++) { let x = 0; while (x < b.w) { const v = b.d[y * b.w + x]; if (!v) { x++; continue; } let e = x; while (e + 1 < b.w && b.d[y * b.w + e + 1] === v) e++; (by[v] = by[v] || []).push(`<rect x="${x * s}" y="${y * s}" width="${(e - x + 1) * s}" height="${s}"/>`); x = e + 1; } }
  const name = Object.fromEntries(Object.entries(C).map(([k, v]) => [v, k]));
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${b.w * s}" height="${b.h * s}" viewBox="0 0 ${b.w * s} ${b.h * s}" shape-rendering="crispEdges">\n` +
    Object.entries(by).map(([c, rs]) => `<g id="${name[c] || c.slice(1)}" fill="${c}">${rs.join('')}</g>`).join('\n') + '\n</svg>';
}

/* ---------- 게임 소지품 아이콘(24×24)과 큰 그림(48×48) ---------- */
// 도형 목록을 k배로(작은 아이콘용)
const scaleShapes = (S, k) => S.map(s => s[0] === 'e' ? ['e', s[1] * k, s[2] * k, s[3] * k, s[4] * k, s[5]] : s[0] === 't' ? ['t', ...s.slice(1, 7).map(v => v * k), s[7]] : s[0] === 'p' ? ['p', s[1].map(([x, y]) => [x * k, y * k]), s[2]] : ['c', s[1].map(([x, y]) => [x * k, y * k]), Math.max(0.5, s[2] * k), s[3]]);
// 24도트 주화: 테두리 두 줄 + 바탕 + 줄인 양각 모티프
function coinIcon(kind) {
  const m = METAL[kind], b = new Buf(24, 24), c = 12, R = 11.6;
  for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) {
    if (!inEl(x, y, c, c, R, R)) continue;
    const dx = x + 0.5 - c, dy = y + 0.5 - c, r = Math.hypot(dx, dy), lit = (-dx - dy) / (r || 1);
    b.px(x, y, r > R - 1 ? m.o : r > R - 2.6 ? (lit > 0.3 ? m.a : lit > -0.4 ? m.b : m.d) : r > R - 3.4 ? (lit > 0 ? m.d : m.b) : m.c);
  }
  const tone = kind === 'blue' ? { hi: 'S1', mid: 'B1', lo: 'B2', sh: 'B5' } : { hi: 'N1', mid: 'N2', lo: 'N4', sh: 'N5' };
  if (kind === 'blue') { const r = shapeMask(18, 17, scaleShapes(BIRD_SHAPES, 0.56).filter(x => x[x.length - 1] !== 'e' && !(x[0] === 'c' && x[1][0][1] > 9))); relief(b, r, 4, 3, tone, { w: 'B4', k: 'B5', b: 'B5', t: 'S2' }); b.px(18, 7, 'B1'); }
  else { const r = scaleRows(RAT, 11, 14); relief(b, r, 6, 4, tone, { e: 'N5', n: 'N5', i: 'N4', t: 'N4', a: 'N1' }); }
  return b;
}
// 깃털만 따로(바탕 없이). size 24 또는 48
function featherArt(size) {
  const b = new Buf(size, size), n = size === 24 ? 20 : 40, rows = n === FEATHER.length ? FEATHER : scaleRows(FEATHER, n, n), o = Math.round((size - n) / 2);
  const H = rows.length, W = rows[0].length, on = (i, j) => j >= 0 && j < H && i >= 0 && i < W && rows[j][i] !== '.';
  for (let j = -1; j <= H; j++) for (let i = -1; i <= W; i++) if (!on(i, j) && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, d]) => on(i + a, j + d))) b.px(o + i, o + j, 'B5');
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    if (!on(i, j)) continue;
    const ch = rows[j][i], tl = !on(i - 1, j) || !on(i, j - 1), br = !on(i + 1, j) || !on(i, j + 1);
    b.px(o + i, o + j, ch === '|' ? 'B1' : tl && !br ? 'B2' : br && !tl ? 'B4' : 'B3');
  }
  return b;
}

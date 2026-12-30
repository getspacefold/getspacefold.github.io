(() => { "use strict";
const C = { night: "#14151a", slab: "#1f2128", white: "#ffffff", light: "#ffd23f", no: "#ff7a6b", desk: "#dfe3ea", deskS: "#8b92a0" };
const RC = ["#437899", "#5a49a0", "#2c7a40", "#b8702f", "#8a4070", "#797568"], RT = ["#9dd6fc", "#9e99f7", "#5bbe71", "#eba747", "#db94c6", "#a4a092"];
const H = 90, HC = 118, GAP = 640, MARK = [[0, 0], [10, 0], [16, 6], [16, 16], [6, 16], [6, 10], [0, 10]];
const cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, mx = (a, b, u) => a + (b - a) * u, rad = (d) => d * Math.PI / 180;
const E = { io: (u) => u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2, out: (u) => 1 - Math.pow(1 - u, 4), lin: (u) => u, soft: (u) => u * u * (3 - 2 * u) };
const $ = (s) => document.querySelector(s), cv = $("#floor"), g = cv.getContext("2d", { alpha: false }), hero = $(".hero"), f = (n) => n.toLocaleString("en-US");
const CALM = matchMedia("(prefers-reduced-motion: reduce)").matches;
let now = performance.now(), dirty = 1, LOW = 0, LINE = 1.2;
const pairs = (L) => { const o = []; for (let i = 0; i < L.length; i += 2) o.push([L[i], L[i + 1]]); return o; };
const poly = (P, L) => { L.forEach((p, i) => i ? P.lineTo(p[0], p[1]) : P.moveTo(p[0], p[1])); P.closePath(); return P; };
const boxes = (L, grow = 0) => { const P = new Path2D(); L.forEach(([x, y, a, b, t]) => { a += grow; b += grow; if (t === "round") { P.moveTo(x + a, y); P.arc(x, y, a, 0, 7); P.closePath(); return; } const r = rad(t), c = Math.cos(r), s = Math.sin(r); poly(P, [[-a, -b], [a, -b], [a, b], [-a, b]].map(([i, j]) => [x + i * c - j * s, y + i * s + j * c])); }); return P; };
const inside = (L, x, y) => { let c = false; for (let i = 0, j = L.length - 1; i < L.length; j = i++) if ((L[i][1] > y) !== (L[j][1] > y) && x < (L[j][0] - L[i][0]) * (y - L[i][1]) / (L[j][1] - L[i][1]) + L[i][0]) c = !c; return c; };
function hull(L) {
const P = L.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]), c = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
const h = (Q) => { const r = []; Q.forEach((p) => { while (r.length > 1 && c(r[r.length - 2], r[r.length - 1], p) <= 0) r.pop(); r.push(p); }); r.pop(); return r; }; return h(P).concat(h(P.slice().reverse()));
}
function ready(d) {
if (d.R) return d;
d.O = pairs(d.out); d.OUT = poly(new Path2D(), d.O); d.hull = hull(d.O); d.hull = d.hull.filter((p, i, L) => { const a = L[(i + L.length - 1) % L.length], b = L[(i + 1) % L.length], t = Math.abs(Math.atan2(b[1] - p[1], b[0] - p[0]) - Math.atan2(p[1] - a[1], p[0] - a[0])); return Math.min(t, 2 * Math.PI - t) > .35; });
d.C = d.core.map(([k, q]) => { const p = pairs(q); return { k, p, m: [(p[0][0] + p[2][0]) / 2, (p[0][1] + p[2][1]) / 2] }; }); d.CS = d.C; d.CP = new Path2D(); d.C.forEach((c) => poly(d.CP, c.p));
d.R = d.rooms.map(([k, n, sf, q]) => ({ k, n, sf, p: pairs(q) })); d.R.forEach((r) => { const u = r.p.map((p) => p[0]), v = r.p.map((p) => p[1]); r.m = [(Math.min(...u) + Math.max(...u)) / 2, (Math.min(...v) + Math.max(...v)) / 2]; }); d.RP = RC.map(() => new Path2D()); d.R.forEach((r) => poly(d.RP[r.k], r.p)); d.EDGE = new Path2D(); d.R.forEach((r) => { if (r.n !== "Desks") poly(d.EDGE, r.p); });
d.DK = boxes(d.desk.concat(d.tab)); d.ST = boxes(d.seat, -1.5); d.TL = boxes(d.tall);
d.far = Math.max(...d.O.map((p) => Math.hypot(p[0] - d.lob[0], p[1] - d.lob[1])));
d.P = d.ppl.map(([x, y]) => ({ x, y, l: Math.hypot(x - d.lob[0], y - d.lob[1]), q: 0, on: 0, hid: 0, t0: 0 })).sort((a, b) => a.l - b.l);
d.W = d.walls.map((w) => ({ a: [w[0], w[1]], b: [w[2], w[3]], k: w[4], l: Math.hypot((w[0] + w[2]) / 2 - d.lob[0], (w[1] + w[3]) / 2 - d.lob[1]), hid: 0 }));
d.steps = creases(d); return d;
}
function crowd(d) {
const S = [], step = 46, r = rad(d.rot), t = rad(d.tilt || TILT), U = (x, y) => x * Math.cos(r) - y * Math.sin(r), Q = (x, y) => (x * Math.sin(r) + y * Math.cos(r)) * Math.cos(t), low = Math.max(...d.O.map((p) => Q(p[0], p[1])));
for (let x = -d.w / 2 - 420; x < d.w / 2 + 420; x += step) for (let y = -d.h / 2 - 420; y < d.h / 2 + 420; y += step) {
const u = U(x, y) + d.at[0], v = Q(x, y); if (inside(d.O, x, y) || Math.abs(u) * d.fit > BOX.w / 2 || (v + d.at[1]) * d.fit > BOX.h / 2 + 14) continue; let m = 1e9;
d.O.forEach((p, i) => { const q = d.O[(i + 1) % d.O.length], dx = q[0] - p[0], dy = q[1] - p[1], k = cl(((x - p[0]) * dx + (y - p[1]) * dy) / (dx * dx + dy * dy || 1)); m = Math.min(m, Math.hypot(x - p[0] - k * dx, y - p[1] - k * dy)); });
if (m > 60 && m < 480) S.push([x, y, Math.hypot(u * .8, (v - low) * 1.7) + m * .7]);
}
const was = (d.X || []).filter((p) => p.on > .5).length; d.X = S.sort((a, b) => a[2] - b[2]).slice(0, 220).map(([x, y], i) => ({ x, y, on: i < was ? 1 : 0 }));
}
const BIG = 9000, sheet = () => [{ s: [[-BIG, -BIG], [BIG, -BIG], [BIG, BIG], [-BIG, BIG]], M: [1, 0, 0, 1, 0, 0], up: 1 }];
const ap = (M, p) => [M[0] * p[0] + M[2] * p[1] + M[4], M[1] * p[0] + M[3] * p[1] + M[5]];
const mul = (A, B) => [A[0] * B[0] + A[2] * B[1], A[1] * B[0] + A[3] * B[1], A[0] * B[2] + A[2] * B[3], A[1] * B[2] + A[3] * B[3], A[0] * B[4] + A[2] * B[5] + A[4], A[1] * B[4] + A[3] * B[5] + A[5]];
const turn = (c, n, k) => { const a = n[0], b = n[1], q = c[0] * a + c[1] * b, r = 1 - k; return [1 - r * a * a, -r * a * b, -r * a * b, 1 - r * b * b, r * a * q, r * b * q]; };
function cut(F, c, n) {
const stay = [], go = [];
F.forEach((t) => {
const a = [], b = [], N = t.s.length;
for (let i = 0; i < N; i++) {
const p = t.s[i], q = t.s[(i + 1) % N], P = ap(t.M, p), Q = ap(t.M, q), u = (P[0] - c[0]) * n[0] + (P[1] - c[1]) * n[1], v = (Q[0] - c[0]) * n[0] + (Q[1] - c[1]) * n[1];
(u > 0 ? b : a).push(p); if ((u > 0) !== (v > 0)) { const k = u / (u - v), x = [mx(p[0], q[0], k), mx(p[1], q[1], k)]; a.push(x); b.push(x); }
}
if (a.length > 2) stay.push({ s: a, M: t.M, up: t.up }); if (b.length > 2) go.push({ s: b, M: t.M, up: t.up });
});
return [stay, go.reverse()];
}
const folded = (F, st) => { const [a, b] = cut(F, st.c, st.n), m = turn(st.c, st.n, -1); return a.concat(b.map((t) => ({ s: t.s, M: mul(m, t.M), up: -t.up }))); };
function clipped(L, s) {
let o = L; const area = s.reduce((z, p, i) => { const q = s[(i + 1) % s.length]; return z + p[0] * q[1] - q[0] * p[1]; }, 0) > 0 ? 1 : -1;
for (let i = 0; i < s.length && o.length; i++) {
const a = s[i], b = s[(i + 1) % s.length], d = (p) => ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])) * area, r = [];
o.forEach((p, j) => { const q = o[(j + 1) % o.length], u = d(p), v = d(q); if (u >= 0) r.push(p); if ((u >= 0) !== (v >= 0)) { const t = u / (u - v); r.push([mx(p[0], q[0], t), mx(p[1], q[1], t)]); } }); o = r;
}
return o;
}
function extent(d, F) { let a = 1e9, b = 1e9, c = -1e9, e = -1e9; F.forEach((t) => clipped(d.O, t.s).forEach((p) => { const q = ap(t.M, p); a = Math.min(a, q[0]); b = Math.min(b, q[1]); c = Math.max(c, q[0]); e = Math.max(e, q[1]); })); return { m: [(a + c) / 2, (b + e) / 2], w: c - a, h: e - b }; }
function creases(d, first) {
const S = first ? [first] : [], M = [[0, 0]]; let F = sheet(); if (first) { F = folded(F, first); M.push(extent(d, F).m); }
while (S.length < 3) { const e = extent(d, F), t = S.length % 2 ? -.09 : .09, st = { c: e.m, n: e.w > e.h ? [Math.cos(t), Math.sin(t)] : [-Math.sin(t), Math.cos(t)] }; S.push(st); F = folded(F, st); M.push(extent(d, F).m); }
S.mid = M; S.end = extent(d, F); return S;
}
const V = { fold: 4, rot: 0, tilt: 0, wave: 0, high: 0, zoom: 1, stack: 0, one: 1, down: 0, glow: 1, day: 0, sway: 0, px: 0, py: 0 }, TW = {};
const to = (k, v, ms = 600, e = "io", wait = 0) => new Promise((ok) => { if (TW[k]) TW[k].ok(false); delete TW[k]; if (CALM || !ms) { V[k] = v; dirty = 1; return ok(true); } TW[k] = { a: V[k], b: v, t: now + wait, ms, e: E[e], ok, first: 1 }; });
let D = PLANS[0], W = 0, HH = 0, dpr = 1, S0 = 1, BOX = { x: 0, y: 0, w: 1, h: 1 }, TILT = 52, MK = 200;
let want = 0, LIM = 0, TEX = null, pull = null, STEPS = null, flying = 0, hov = null, phase = "mark", token = 0, stacked = false, corner = null, used = 0, vis = true;
let CX = 0, CY = 0, cR = 1, sR = 0, cT = 1, sT = 0, S = 1;
function camera() { const k = cl(V.tilt / 40), r = rad(V.rot + V.px * 6 * k + V.sway), t = rad(V.tilt + V.py * 4 * k); cR = Math.cos(r); sR = Math.sin(r); cT = Math.cos(t); sT = Math.sin(t); const u = Math.pow(cl(V.tilt / (D.tilt || TILT)), 3); let l = 1e9, o = 1e9, q = -1e9, e = -1e9; if (u < 1) D.O.forEach(([x, y]) => { const a = x * cR - y * sR, b = (x * sR + y * cR) * cT; l = Math.min(l, a); q = Math.max(q, a); o = Math.min(o, b); e = Math.max(e, b); }); else l = o = q = e = 0;
const flat = u < 1 ? Math.min(1.1, .97 * BOX.w / (q - l) / D.fit, .97 * BOX.h / (e - o) / D.fit) : 1; S = S0 * V.zoom * mx(flat, 1, u); CX = BOX.x + BOX.w * (.5 - (W < 700 ? .13 : .05) * V.down / .2) + mx(-(l + q) / 2, D.at[0], u) * S; CY = BOX.y + BOX.h / 2 + mx(-(o + e) / 2, D.at[1], u) * S + V.down * BOX.h; if (EYE) { S = EYE.S; CX = EYE.px + EYE.ax * S; CY = EYE.py + EYE.ay * S; } }
let EYE = null, AIR = null, PIC = null;
const X = (x, y) => CX + (x * cR - y * sR) * S, Y = (x, y, z) => CY + ((x * sR + y * cR) * cT - z * sT) * S;
const plane = (z) => g.setTransform(cR * S * dpr, sR * cT * S * dpr, -sR * S * dpr, cR * cT * S * dpr, CX * dpr, (CY - z * sT * S) * dpr), screen = () => g.setTransform(dpr, 0, 0, dpr, 0, 0);
const back = (x, y) => { const a = (x - CX) / S, b = (y - CY) / S / cT; return [a * cR + b * sR, -a * sR + b * cR]; };
function fit(d) {
if (d.rot0 === undefined) { d.rot0 = d.rot; d.tilt0 = d.tilt || TILT; } d.rot = d.rot0; d.tilt = d.tilt0;
if (W < 700) { let best = 0; const t = rad(d.tilt = d.tilt0 - 6); for (let a = d.rot0 - 45; a <= d.rot0 + 45; a += 3) { if (Math.abs(Math.round(a / 90) * 90 - a) < 14) continue; const c = Math.cos(rad(a)), s = Math.sin(rad(a)); let l = 1e9, o = 1e9, q = -1e9, e = -1e9; d.O.forEach(([x, y]) => { const u = x * c - y * s, v = (x * s + y * c) * Math.cos(t); l = Math.min(l, u); q = Math.max(q, u); o = Math.min(o, v); e = Math.max(e, v); }); const k = Math.min(BOX.w / (q - l), BOX.h / (e - o + HC * Math.sin(t))) - Math.abs(a - d.rot0) * .0004; if (k > best) { best = k; d.rot = a; } } }
const r = rad(d.rot), t = rad(d.tilt || TILT); let a = 1e9, b = 1e9, c = -1e9, e = -1e9;
d.O.forEach(([x, y]) => { const u = x * Math.cos(r) - y * Math.sin(r), v = (x * Math.sin(r) + y * Math.cos(r)) * Math.cos(t); a = Math.min(a, u); c = Math.max(c, u); b = Math.min(b, v); e = Math.max(e, v); });
d.fit = Math.min(BOX.w / (c - a), BOX.h / (e - b + HC * Math.sin(t))); d.at = [-(a + c) / 2, -(b + e) / 2 + HC * Math.sin(t) / 2];
}
function size() {
const r = hero.getBoundingClientRect(), s = $(".stage").getBoundingClientRect(); W = Math.round(r.width); HH = Math.round(r.height); dpr = Math.min(devicePixelRatio || 1, LOW ? 1 : 2); cv.width = W * dpr; cv.height = HH * dpr;
BOX = { x: s.left - r.left, y: s.top - r.top, w: s.width, h: s.height }; MK = Math.min(BOX.w, BOX.h) * .36; PLANS.concat(FLOORS).forEach((d) => { ready(d); fit(d); crowd(d); }); S0 = D.fit; corner = null; hid = 1e9; dirty = 1; bar();
}
let hid = 1e9;
function hide() {
const r = Math.round(Math.atan2(sR, cR) * 57); if (r === hid) return; hid = r; const k = HC * sT / Math.max(.3, cT);
[D].concat(FLOORS).forEach((d) => {
const t = (x, y, z) => { for (let i = 1; i < 6; i++) { const u = (k - z) * i / 5, a = x + sR * u, b = y + cR * u; for (const c of d.C) if (inside(c.p, a, b)) return true; } return false; };
d.P.forEach((p) => { p.hid = t(p.x, p.y, 40); }); d.W.forEach((w) => { w.hid = t((w.a[0] + w.b[0]) / 2, (w.a[1] + w.b[1]) / 2, 0); }); d.CS = d.C.slice().sort((a, b) => (a.m[0] * sR + a.m[1] * cR) - (b.m[0] * sR + b.m[1] * cR));
});
}
const glow = (() => { const c = document.createElement("canvas"); c.width = c.height = 64; const q = c.getContext("2d"), r = q.createRadialGradient(32, 32, 2, 32, 32, 32); r.addColorStop(0, "rgba(255,210,63,.6)"); r.addColorStop(.35, "rgba(255,210,63,.2)"); r.addColorStop(1, "rgba(255,210,63,0)"); q.fillStyle = r; q.fillRect(0, 0, 64, 64); return c; })();
const hx = (s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16)), mix = (a, b, u) => { const p = hx(a), q = hx(b); return `rgb(${p.map((v, i) => Math.round(mx(v, q[i], u))).join()})`; };
function walls(d, z, R, behind, h) {
const G = RT.map(() => new Path2D()), T = new Path2D(); let any = false;
d.W.forEach((w) => {
if (w.hid !== behind) return; const u = E.out(cl((R - w.l) / 260)) * h; if (u <= .01) return; any = true;
const x0 = X(w.a[0], w.a[1]), y0 = Y(w.a[0], w.a[1], z), x1 = X(w.b[0], w.b[1]), y1 = Y(w.b[0], w.b[1], z), k = H * u * sT * S, P = G[w.k];
P.moveTo(x0, y0); P.lineTo(x1, y1); P.lineTo(x1, y1 - k); P.lineTo(x0, y0 - k); P.closePath(); T.moveTo(x0, y0 - k); T.lineTo(x1, y1 - k);
});
if (!any) return; g.globalAlpha = .34; G.forEach((P, i) => { g.fillStyle = RT[i]; g.fill(P, "nonzero"); }); g.globalAlpha = .95; g.strokeStyle = C.white; g.lineWidth = LINE; g.stroke(T); g.globalAlpha = 1;
}
function core(d, z, u, air) {
if (u <= 0 && !air) return; let k = HC * u * sT * S;
d.CS.forEach((c) => {
if (air) { const l = Math.hypot(c.m[0] - d.lob[0], c.m[1] - d.lob[1]); if (l > air[0]) return; k = HC * E.out(cl((air[1] - l) / 260)) * sT * S; }
const P = c.p, n = P.length;
for (let i = 0; i < n; i++) {
const a = P[i], b = P[(i + 1) % n], ax = X(a[0], a[1]), bx = X(b[0], b[1]), ay = Y(a[0], a[1], z), by = Y(b[0], b[1], z), mxx = (ax + bx) / 2, my = (ay + by) / 2, cx = X(c.m[0], c.m[1]), cy = Y(c.m[0], c.m[1], z), nx = by - ay, ny = ax - bx, s = nx * (mxx - cx) + ny * (my - cy) > 0 ? 1 : -1; if (ny * s <= .01) continue;
g.fillStyle = nx * s > 0 ? "#5b6170" : "#7a8190"; g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by); g.lineTo(bx, by - k); g.lineTo(ax, ay - k); g.fill();
}
g.beginPath(); P.forEach((p, i) => g[i ? "lineTo" : "moveTo"](X(p[0], p[1]), Y(p[0], p[1], z) - k)); g.closePath(); g.fillStyle = c.k === "s" ? "#8b92a0" : c.k === "e" ? "#ffffff" : "#c6cad3"; g.fill(); g.strokeStyle = C.night; g.lineWidth = LINE; g.stroke();
});
}
function dots(L, z, q, top, side, h) {
const k = h * sT * S, c = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [(i * cR - j * sR) * S * q, (i * sR + j * cR) * cT * S * q]), lo = c.reduce((a, p, i) => (p[1] > c[a][1] ? i : a), 0), l = c[(lo + 1) % 4], m = c[lo], r = c[(lo + 3) % 4], P = new Path2D(), T = new Path2D();
L.forEach(([x, y, a]) => { const u = X(x, y), v = Y(x, y, z), e = k * a; if (k > 1) { P.moveTo(u + l[0] * a, v + l[1] * a); P.lineTo(u + m[0] * a, v + m[1] * a); P.lineTo(u + r[0] * a, v + r[1] * a); P.lineTo(u + r[0] * a, v + r[1] * a - e); P.lineTo(u + m[0] * a, v + m[1] * a - e); P.lineTo(u + l[0] * a, v + l[1] * a - e); P.closePath(); } c.forEach((p, i) => T[i ? "lineTo" : "moveTo"](u + p[0] * a, v + p[1] * a - e)); T.closePath(); });
g.fillStyle = side; g.fill(P); g.fillStyle = top; g.fill(T);
}
function people(d, z, behind, all) {
const L = [];
d.P.forEach((p) => {
const a = all ? 1 : p.on; if (a <= .01) return; const walks = !all && p.q < 1; if (walks ? behind : p.hid !== behind) return; let x = p.x, y = p.y;
if (walks) { const u = E.io(p.q), l = d.lob, v = 1 - u, c = Math.abs(p.x - l[0]) > Math.abs(p.y - l[1]) ? [p.x, l[1]] : [l[0], p.y]; x = v * v * l[0] + 2 * v * u * c[0] + u * u * p.x; y = v * v * l[1] + 2 * v * u * c[1] + u * u * p.y; }
L.push([x, y, a]);
});
if (!L.length) return;
if (!LOW && V.stack <= 0) { const w = 150 * S, h = w * mx(1, cT, .8); g.globalCompositeOperation = "lighter"; L.forEach(([x, y, a]) => { g.globalAlpha = a * V.glow; g.drawImage(glow, X(x, y) - w / 2, Y(x, y, z) - h / 2, w, h); }); g.globalCompositeOperation = "source-over"; g.globalAlpha = 1; }
dots(L, z, 10, C.light, "#dba51f", 36);
}
function floor(d, z, o) {
const R = o.wave * (d.far + 300), RW = AIR ? o.rise * (d.far + 300) : R, h = AIR ? cl(o.rise * 3) : o.high, hit = (r) => Math.hypot(r.m[0] - d.lob[0], r.m[1] - d.lob[1]) < R; g.lineJoin = "miter"; g.miterLimit = 3;
if (sT > .05) for (let i = 4; i > 0; i--) { plane(z - i * 5); g.fillStyle = i === 4 ? "#2b2e38" : "#454a57"; g.fill(d.OUT); }
plane(z); g.fillStyle = o.day > 0 ? mix(C.slab, "#f3f4f6", o.day) : C.slab; g.fill(d.OUT);
if (AIR) { g.strokeStyle = "rgba(255,255,255,.2)"; g.lineWidth = LINE / S; g.stroke(d.EDGE); g.stroke(d.CP); }
if (R > 0) {
g.save(); if (o.wave < 1) { g.beginPath(); g.arc(d.lob[0], d.lob[1], R, 0, 7); if (AIR) for (const r of d.R) if (r.n !== "Desks" && hit(r)) { const A = r.p.reduce((z, p, i) => { const q = r.p[(i + 1) % r.p.length]; return z + p[0] * q[1] - q[0] * p[1]; }, 0), L = A < 0 ? r.p.slice().reverse() : r.p; L.forEach((p, i) => g[i ? "lineTo" : "moveTo"](p[0], p[1])); g.closePath(); } g.clip(); }
g.fillStyle = "#343946"; g.fill(d.OUT); d.RP.forEach((P, i) => { g.fillStyle = RC[i]; g.fill(P); }); g.strokeStyle = "rgba(20,21,26,.55)"; g.lineWidth = 3; g.stroke(d.EDGE); g.fillStyle = "rgba(10,12,18,.34)"; g.fill(d.DK); g.fill(d.TL); g.fillStyle = `rgba(255,255,255,${AIR ? o.seat : .26})`; g.fill(d.ST);
if (h > .05 && sT > .05 && !o.lean) { plane(z + 12 * h); g.fillStyle = C.deskS; g.fill(d.DK); } plane(z + 25 * h); g.fillStyle = C.desk; g.fill(d.DK); plane(z + 45 * h); g.fillStyle = "#aab0bc"; g.fill(d.TL); if (AIR && o.wave < 1) { plane(z); for (const r of d.R) if (r.n !== "Desks" && !hit(r)) { g.fillStyle = C.slab; const P = poly(new Path2D(), r.p); g.fill(P); g.strokeStyle = "rgba(255,255,255,.2)"; g.lineWidth = LINE / S; g.stroke(P); } } g.restore();
}
if (hov && hov.d === d) { plane(z); g.fillStyle = "rgba(255,255,255,.3)"; g.fill(poly(new Path2D(), hov.r.p)); }
const ink = o.bad > 0 ? mix(C.white, C.no, o.bad) : C.white; plane(z); g.strokeStyle = ink; g.lineWidth = LINE * 1.7 / S; g.stroke(d.OUT); screen();
people(d, z, true, o.all); if (h > 0) walls(d, z, RW, true, h); core(d, z, E.out(cl(o.wave * 5)) * h, AIR && [R, RW]); if (h > 0) walls(d, z, RW, false, h); people(d, z, false, o.all);
if (AIR && o.rim > 0) { plane(z); g.globalAlpha = o.rim; g.strokeStyle = C.light; g.lineWidth = 3.5 / S; g.stroke(poly(new Path2D(), d.R.find((r) => r.m[0] === d.lob[0] && r.m[1] === d.lob[1]).p)); g.globalAlpha = 1; screen(); }
const u = h * E.out(cl(((AIR ? o.rise : o.wave) - .55) / .45)); if (u <= .01) return; const k = H * u * sT * S, P = new Path2D(), T = new Path2D();
d.O.forEach((p, i) => { const b = d.O[(i + 1) % d.O.length], x0 = X(p[0], p[1]), y0 = Y(p[0], p[1], z), x1 = X(b[0], b[1]), y1 = Y(b[0], b[1], z); P.moveTo(x0, y0); P.lineTo(x1, y1); P.lineTo(x1, y1 - k); P.lineTo(x0, y0 - k); P.closePath(); T.moveTo(x0, y0 - k); T.lineTo(x1, y1 - k); if (d.O.length < 20) { T.moveTo(x0, y0); T.lineTo(x0, y0 - k); } });
g.fillStyle = "rgba(157,214,252,.09)"; g.fill(P); g.strokeStyle = ink; g.globalAlpha = .8; g.lineWidth = LINE; g.stroke(T); g.globalAlpha = 1;
}
function print(d, full) {
const k = Math.min(1.35, 1500 / Math.max(d.w, d.h)) * (LOW ? .6 : 1), c = document.createElement("canvas"); c.width = d.w * k + 20; c.height = d.h * k + 20; const q = c.getContext("2d"); q.setTransform(k, 0, 0, k, c.width / 2, c.height / 2); q.fillStyle = full ? "#343946" : "#f3f4f6"; q.fill(d.OUT);
if (full) { d.RP.forEach((P, i) => { q.fillStyle = RC[i]; q.fill(P); }); q.strokeStyle = "rgba(20,21,26,.55)"; q.lineWidth = 3; q.stroke(d.EDGE); q.fillStyle = "#c6cad3"; q.fill(d.CP); q.strokeStyle = C.night; q.stroke(d.CP); q.fillStyle = "rgba(255,255,255,.26)"; q.fill(d.ST); q.fillStyle = C.desk; q.fill(d.DK); q.fill(d.TL); q.fillStyle = C.light; d.P.forEach((p) => { if (p.on > .5) q.fillRect(p.x - 10, p.y - 10, 20, 20); }); }
q.strokeStyle = full ? C.white : "#c6cad3"; q.lineWidth = LINE * 1.7 / S0; q.stroke(d.OUT); return { c, k, full };
}
let SQ = 1, SQX = 0;
function facet(d, t, th, st) {
let M = t.M, z = null; if (st) { const a = st.n[0], b = st.n[1], q = st.c[0] * a + st.c[1] * b, s = Math.sin(th); M = mul(turn(st.c, st.n, Math.cos(th)), t.M); z = [s * (a * t.M[0] + b * t.M[1]), s * (a * t.M[2] + b * t.M[3]), s * (a * t.M[4] + b * t.M[5] - q)]; }
const A = cR * S, B = sR * cT * S, G = -sR * S, J = cR * cT * S, Z = sT * S, m = [A * M[0] + G * M[1], B * M[0] + J * M[1], A * M[2] + G * M[3], B * M[2] + J * M[3], A * M[4] + G * M[5] + CX, B * M[4] + J * M[5] + CY]; if (z) { m[1] -= Z * z[0]; m[3] -= Z * z[1]; m[5] -= Z * z[2]; }
const face = m[0] * m[3] - m[1] * m[2] > 0, set = (dx = 0, dy = 0) => { g.setTransform(dpr * SQ, 0, 0, dpr, dpr * (SQX * (1 - SQ) + dx), dpr * dy); g.transform(m[0], m[1], m[2], m[3], m[4], m[5]); }, piece = () => { g.beginPath(); t.s.forEach((p, i) => g[i ? "lineTo" : "moveTo"](p[0], p[1])); g.closePath(); };
if (!face && SQ === 1) { g.save(); set(7, 11); piece(); g.clip(); g.fillStyle = "rgba(0,0,0,.34)"; g.fill(d.OUT); g.restore(); }
g.save(); set(); piece(); g.clip(); const lit = (st ? .5 + .5 * Math.abs(Math.cos(th)) : 1) * (.5 + .5 * SQ);
if (face) { g.drawImage(TEX.c, -TEX.c.width / 2 / TEX.k, -TEX.c.height / 2 / TEX.k, TEX.c.width / TEX.k, TEX.c.height / TEX.k); if (lit < 1 || !st && !TEX.full) { g.globalAlpha = 1 - lit; g.fillStyle = C.night; g.fill(d.OUT); } }
else { const v = Math.round((TEX.full ? 255 : 222) * lit); g.fillStyle = `rgb(${v},${v},${v + 4})`; g.fill(d.OUT); g.strokeStyle = "rgba(20,21,26,.3)"; g.lineWidth = 3 / S; g.stroke(d.OUT); }
g.restore(); g.save(); set(); g.clip(d.OUT); piece(); g.strokeStyle = face && TEX.full ? "rgba(255,255,255,.55)" : "rgba(20,21,26,.3)"; g.lineWidth = 2.4 / S; g.stroke(); g.restore();
}
function markAt(x, y, s, w, one) { const k = s / 16, v = Math.round(255 * (.5 + .5 * w)), q = 5 * one; screen(); g.save(); g.translate(x, y); g.scale(k * w, k); g.translate(-8, -8); g.fillStyle = `rgb(${v},${v},${v})`; g.beginPath(); MARK.forEach((p, i) => g[i ? "lineTo" : "moveTo"](p[0], p[1])); g.fill(); g.fillStyle = C.light; g.fillRect(9.5 - q / 2, 6.5 - q / 2, q, q); g.restore(); }
function fold(d, p, ST) {
const n = ST.length, k = Math.min(n - 1, Math.floor(p)), u = cl(p - k), M = ST.mid, e = E.soft(u), cx = mx(M[k][0], M[k + 1][0], e), cy = mx(M[k][1], M[k + 1][1], e), was = [CX, CY, S], mid = [BOX.x + BOX.w / 2, BOX.y + BOX.h / 2], go = ST.user ? cl(p - 1) : cl(p);
let F = sheet(); for (let i = 0; i < k; i++) F = folded(F, ST[i]);
const centre = () => { CX = mx(CX, mid[0] - (cx * cR - cy * sR) * S, go); CY = mx(CY, mid[1] - (cx * sR + cy * cR) * cT * S, go); };
if (p <= n) { centre(); if (u >= 1) folded(F, ST[k]).forEach((t) => facet(d, t)); else { const [a, b] = cut(F, ST[k].c, ST[k].n); a.forEach((t) => facet(d, t)); b.forEach((t) => facet(d, t, u * Math.PI, ST[k])); } }
else { const t = p - n, w = Math.cos(t * Math.PI); if (t < .5) { S *= mx(1, MK / (Math.max(ST.end.w, ST.end.h) * S), E.soft(t * 2)); centre(); SQ = Math.max(.004, w); SQX = mid[0]; folded(F, ST[k]).forEach((q) => facet(d, q)); SQ = 1; } else markAt(mid[0], mid[1], MK, Math.max(.004, -w), cl((t - .55) / .4)); }
[CX, CY, S] = was; screen();
}
function settle(on) {
if (!CALM) { PIC = PIC || document.createElement("canvas"); PIC.width = cv.width; PIC.height = cv.height; PIC.getContext("2d").drawImage(cv, 0, 0); PIC.t = now; }
stacked = on; hero.classList.toggle("three", on); choose(on ? "three" : cur); shown = ""; say(on ? D.n + FLOORS.reduce((a, b) => a + b.n, 0) : D.n); dirty = 1;
}
function draw() {
if (V.stack > 0 !== stacked) settle(V.stack > 0); M_.drawn = V.stack > 0 ? 3 : 1;
camera(); screen(); g.fillStyle = C.night; g.fillRect(0, 0, W, HH); hide();
if (pull || V.fold > 0) {
fold(D, pull ? pull.p : V.fold, STEPS || D.steps);
if (flying && V.one < 1 && V.fold <= 3) { const u = E.io(V.one), a = [BOX.x + BOX.w / 2 + 1.5 / 16 * MK, BOX.y + BOX.h / 2 - 1.5 / 16 * MK], s = mx(5 / 16 * MK, 26 * S, u); g.fillStyle = C.light; g.fillRect(mx(a[0], X(D.lob[0], D.lob[1]), u) - s / 2, mx(a[1], Y(D.lob[0], D.lob[1], 0), u) - s / 2, s, s); }
} else {
const st = V.stack; floor(D, 0, { wave: V.wave, high: V.high, day: V.day, bad: cl((LIM - D.n) / 6), lean: LOW || st > 0, ...AIR });
const L = D.X.filter((p) => p.on > .01); if (L.length) dots(L.map((p) => [p.x, p.y, p.on]), 0, 10.5, C.no, "#c4594c", 36);
if (st > 0) FLOORS.forEach((d, i) => { floor(d, GAP * (i + 1) * (1.12 - .12 * st), { wave: 1, high: 1, all: true, lean: true }); });
}
if (PIC && PIC.t) { const u = .4 + (now - PIC.t) / 160; if (u < 1) { screen(); g.globalAlpha = 1 - u; g.drawImage(PIC, 0, 0, W, HH); g.globalAlpha = 1; dirty = 1; } else PIC.t = 0; }
tags();
}
const TP = $("#pull"), TR = $("#room"), HD = $("#corner"), FT = [...document.querySelectorAll(".fl")], move = (e, x, y) => { e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; };
function offer() { let b = D.hull[0], m = -1e9; D.hull.forEach((p) => { const x = X(p[0], p[1]), y = Y(p[0], p[1], 0), v = -y - Math.abs(x - (BOX.x + BOX.w * .62)) * .35; if (v > m) { m = v; b = p; } }); return b; }
const free = () => phase === "rest" && !pull && V.fold <= 0 && V.stack <= 0 && !TW.zoom && !AIR && V.wave >= 1;
function tags() {
const open = free(); HD.hidden = !(open || pull); if (!HD.hidden) { if (!corner) corner = offer(); pull ? move(HD, pull.x, pull.y) : move(HD, X(corner[0], corner[1]), Y(corner[0], corner[1], 0)); TP.hidden = used > 0 && !pull; HD.classList.toggle("left", (pull ? pull.x : X(corner[0], corner[1])) > W - 190); }
TR.hidden = !(hov && open); if (!TR.hidden) move(TR, hov.x, hov.y);
FT.forEach((e, i) => { e.hidden = V.stack <= 0; if (!e.hidden) { const p = D.O.reduce((a, b) => (X(b[0], b[1]) > X(a[0], a[1]) ? b : a)); move(e, Math.min(X(p[0], p[1]) + (W < 700 ? 8 : 14), W - e.offsetWidth - 8), Y(p[0], p[1], GAP * i * (1.12 - .12 * V.stack))); } });
}
const M_ = window.HERO = { n: 0, ms: 0, worst: 0, gaps: [], low: 0 }; let last = now, lt = 0, slow = 0, time = 0;
function tick(t) {
requestAnimationFrame(tick); const dt = Math.min(60, t - last); last = now = t; if (!vis || document.hidden) return; let go = dirty; dirty = 0; follow(); if (dirty) { go = 1; dirty = 0; }
for (const k in TW) { const w = TW[k]; go = 1; if (t < w.t) continue; if (w.first) { w.a = V[k]; w.first = 0; w.t = t - 8; } const u = cl((t - w.t) / w.ms); V[k] = mx(w.a, w.b, w.e(u)); if (u >= 1) { delete TW[k]; w.ok(true); } }
if (!CALM && !AIR) { if (!paused && !pull) { time += dt; const s = Math.sin(time / 3600) * 3.2; V.sway += (s - V.sway) * .05; if (V.fold <= 0) go = 1; } V.px += (PX - V.px) * .06; V.py += (PY - V.py) * .06; if (Math.abs(PX - V.px) + Math.abs(PY - V.py) > .002) go = 1; }
let n = 0; if (V.fold <= 0 && !pull && !AIR) {
D.P.forEach((p, i) => { if (i < want && t > p.t0) { if (p.q < 1) { p.q = CALM ? 1 : Math.min(1, p.q + dt / (620 + p.l * .35)); go = 1; } if (p.on < 1) { p.on = CALM ? 1 : Math.min(1, p.on + dt / 160); go = 1; } } else if (i >= want && p.on > 0) { p.on = CALM ? 0 : Math.max(0, p.on - dt / 200); if (!p.on) p.q = 0; go = 1; } if (p.on > .5 && p.q >= 1) n++; });
D.X.forEach((p, i) => { const on = LIM - D.n > i ? 1 : 0; if (p.on !== on) { p.on = CALM ? on : cl(p.on + (on ? dt : -dt) / 180); go = 1; } });
}
if (phase === "people" && !AIR) say(n); if (!go) { lt = 0; return; } const a = performance.now(); draw(); const ms = performance.now() - a; M_.n++; M_.ms += ms; M_.worst = Math.max(M_.worst, ms); if (lt) M_.gaps.push(t - lt); lt = t; if (M_.gaps.length > 4000) M_.gaps.splice(0, 2000); slow = slow * .95 + ms * .05; if (!LOW && slow > 24) { LOW = M_.low = 1; size(); }
}
const NUM = $("#num"), SAY = $("#say"), SUB = $("#sub"), SRC = $("#src"), RG = $("#people"), SH = [...document.querySelectorAll("[data-shape]")]; let shown = "";
function say(n) {
const over = n - D.n, key = [n, D.id, stacked, phase].join(); if (key === shown) return; shown = key; let a = "people have a place.", b = n < D.n && phase !== "rest" ? "\u00a0" : `${f(D.desks)} desks, ${D.off} offices, ${f(D.sf)} sq ft.`, bad = false;
if (!n) a = b = "\u00a0"; else if (stacked) { a = "people on three floors."; b = `About ${f(Math.round(D.sf * 3 / 100) * 100)} sq ft. Every floor has its own plan.`; } else if (phase === "rest" && over < 0) b = `${f(-over)} desks stay free.`; else if (over > 0) { bad = true; a = D.no && n >= D.no ? "people? No." : "people?"; b = D.no && n >= D.no ? `${f(over)} stand outside. With meeting rooms and a kitchen ${D.id === "f2" ? "they need two floors like this one." : "they do not fit."}` : `This plan has ${f(D.n)} places. ${f(over)} still stand outside.`; }
NUM.textContent = n ? f(n) : "\u00a0"; SAY.textContent = a; SUB.textContent = b; hero.classList.toggle("bad", bad); if (phase !== "rest" || !stacked) RG.value = stacked ? D.n : n; bar();
}
function bar() { const k = (v) => cl((v - RG.min) / (RG.max - RG.min || 1)); RG.style.setProperty("--u", k(+RG.value)); RG.style.setProperty("--c", k(D.n)); RG.setAttribute("aria-valuetext", NUM.textContent.trim() ? `${NUM.textContent} ${SAY.textContent} ${SUB.textContent}` : "Nobody is on the floor yet"); }
function choose(k) { SH.forEach((b) => { const on = b.dataset.shape === String(k), p = b.parentNode; b.setAttribute("aria-checked", on); b.tabIndex = on ? 0 : -1; if (on && p.scrollWidth > p.clientWidth + 4) p.scrollTo({ left: b.offsetLeft - p.clientWidth / 2 + b.offsetWidth / 2, behavior: CALM ? "auto" : "smooth" }); }); }
let auto = !CALM, paused = false, cur = 0; const wait = (ms) => new Promise((ok) => setTimeout(ok, CALM ? 0 : ms));
async function open(i, my) {
D = PLANS[i]; cur = i; corner = hov = STEPS = null; phase = "open"; flying = 1; stacked = false; S0 = D.fit; hid = 1e9; want = LIM = 0; Object.assign(V, { wave: 0, high: 0, stack: 0, one: 0, zoom: 1, down: 0, glow: 1, day: 1, sway: 0 }); time = 0; SRC.textContent = D.src === "map" ? "Outline of a real building, \u00a9 OpenStreetMap contributors." : "Outline: one of our own."; choose(i); hero.classList.remove("three");
D.P.forEach((p) => { p.q = p.on = 0; p.t0 = 1e15; }); D.X.forEach((p) => { p.on = 0; }); TEX = print(D, false); RG.min = Math.round(D.n * .3); RG.max = D.id === "f2" ? 330 : Math.min(Math.round(D.n * 1.75), D.n + D.X.length); say(0); draw();
to("one", 1, 720, "lin", 480); to("tilt", D.tilt || TILT, 1900, "io", 350); to("rot", D.rot, 1900, "io", 350); await to("fold", 0, 1300, "io"); if (my !== token) return false;
phase = "people"; flying = 0; to("day", 0, 620, "soft"); want = D.n; D.P.forEach((p, k) => { p.t0 = CALM ? 0 : now + 60 + 1100 * Math.pow(k / D.n, .8); }); to("high", 1, 700, "io", 500); to("wave", 1, 1900, "soft", 900); to("glow", .3, 1500, "soft", 1500); await wait(3000); if (my !== token) return false;
D.P.forEach((p) => { p.q = p.on = 1; }); to("high", 1, 0); to("wave", 1, 0); LIM = D.n; phase = "rest"; say(D.n); draw(); dirty = 1; return true;
}
async function shut(my, from) {
phase = "fold"; hov = null; if (V.stack > 0 || V.zoom < 1 || TW.zoom) { to("stack", 0, 0); if (stacked) settle(false); to("down", 0, 700); await to("zoom", 1, 700); if (my !== token) return false; }
if (!from) { to("high", 0, 320); await to("tilt", 24, 380, "soft"); if (my !== token) return false; D.P.forEach((p, i) => { p.on = i < want ? 1 : 0; }); TEX = print(D, true); }
say(0); STEPS = from || null; V.fold = from ? 1 : .0001; to("tilt", 0, 900, "soft"); to("rot", 0, 950, "soft"); to("sway", 0, 600); return to("fold", 4, from ? 950 : 1200, "io");
}
async function show(i, from) {
const my = ++token; if (from || (V.fold <= 0 && V.wave > 0)) { if (!await shut(my, from) || my !== token) return false; } else if (V.fold < 4) { phase = "fold"; await to("fold", 4, 300 * (4 - V.fold)); if (my !== token) return false; }
V.fold = 4; phase = "fold"; V.rot = V.tilt = 0; say(0); dirty = 1; await wait(260); return my === token && open(i, my);
}
async function three(on) { hov = null; if (on) { to("down", .2, 900); if (!await to("zoom", .66, 900)) return false; V.stack = .0001; dirty = 1; return to("stack", 1, 900, "out"); } to("stack", 0, 0); if (stacked) settle(false); to("down", 0, 900); return to("zoom", 1, 900); }
async function hold(ms, my) { while (ms > 0 && auto && my === token) { await wait(100); if (!paused && vis && !document.hidden && !hov) ms -= 100; } return auto && my === token; }
async function play() { if (!auto || AIR) return; for (let i = 0; ; i = (i + 1) % PLANS.length) { if (!await show(i)) return; const my = token; if (!await hold(2000, my)) return; if (i === 0 && FLOORS.length) { if (!await three(true) || !await hold(2600, my) || !await three(false)) return; } else if (!await hold(1400, my)) return; } }
function aim(d, x, y) { d.lob = [x, y]; const l = (a, b) => Math.hypot(a - x, b - y); d.far = Math.max(...d.O.map((p) => l(p[0], p[1]))); d.P.forEach((p) => { const r = HOME && d.R.find((q) => q.n !== "Desks" && inside(q.p, p.x, p.y)); p.l = r ? l(r.m[0], r.m[1]) : l(p.x, p.y); }); d.P.sort((a, b) => a.l - b.l); d.W.forEach((w) => { w.l = l((w.a[0] + w.b[0]) / 2, (w.a[1] + w.b[1]) / 2); }); }
let HOME = null; function flight(t) {
const d = D = PLANS[0]; if (!HOME) { token++; auto = false; for (const k in TW) { TW[k].ok(false); delete TW[k]; } HOME = d.lob.slice(); const r = d.R.find((q) => /^Conference/.test(q.n) && inside(q.p, 764, 378)); aim(d, r.m[0], r.m[1]); Object.assign(V, { fold: 0, one: 1, stack: 0, zoom: 1, down: 0, day: 0, glow: .3, sway: 0, px: 0, py: 0, rot: d.rot }); PX = PY = 0; phase = "people"; want = LIM = d.n; }
const a = E.io(cl((t - .8) / 1.8)), c = E.io(cl((t - 3.9) / .9)), T = d.tilt || TILT, r = rad(d.rot), th = rad(T * a), x = 777, y = 380; let q = [1e9, 1e9, -1e9, -1e9]; d.O.forEach((p) => { const u = p[0] * Math.cos(r) - p[1] * Math.sin(r), v = (p[0] * Math.sin(r) + p[1] * Math.cos(r)) * Math.cos(rad(T)); q = [Math.min(q[0], u), Math.min(q[1], v), Math.max(q[2], u), Math.max(q[3], v)]; });
const A = 2.447 * W / 1440, B = Math.min(.95 * W / (q[2] - q[0]), .84 * HH / (q[3] - q[1] + HC * Math.sin(rad(T)))), s1 = A * Math.pow(B / A, a), w = (1 / s1 - 1 / A) / (1 / B - 1 / A), s = s1 * Math.pow(d.fit / B, c);
V.tilt = T * a; EYE = { S: s, ax: mx(-(x * Math.cos(r) - y * Math.sin(r)), d.at[0], w), ay: mx(-(x * Math.sin(r) + y * Math.cos(r)) * Math.cos(th), d.at[1], w), px: mx(W / 2, BOX.x + BOX.w / 2, c), py: mx(HH / 2, BOX.y + BOX.h / 2, c) };
V.wave = mx(.001, 1, E.soft(cl((t - .8) / 2))); V.high = 1; AIR = { rise: E.soft(cl((t - 2.7) / 1.2)), seat: mx(.75, .26, a), rim: cl(t / .3) * (1 - cl((t - 3.5) / .4)) }; const R = V.wave * (d.far + 300); let n = 0; d.P.forEach((p) => { p.q = 1; p.on = cl((R - p.l) / 30); if (p.on > .5) n++; }); say(n); time = 0;
if (t >= 4.8) { EYE = AIR = null; V.wave = V.high = 1; aim(d, HOME[0], HOME[1]); HOME = null; phase = "rest"; say(d.n); } draw(); return n;
}
M_.flight = flight;
const take = () => { auto = false; if (!used++) TP.hidden = true; PB.hidden = true; };
let PX = 0, PY = 0, down = null; const pt = (e) => { const r = hero.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }, reach = () => Math.max(D.w, D.h) * 1.15, ENOUGH = .36;
function grab(e, c) { if (!free()) return false; take(); token++; const [x, y] = pt(e); down = { id: e.pointerId, a: c || corner, sx: x, sy: y }; corner = down.a; hov = TEX = null; at_ = null; to("high", 0, 150, "soft"); hero.classList.add("pulling"); dirty = 1; return true; }
function crease(q) { const a = down ? down.a : corner, dx = q[0] - a[0], dy = q[1] - a[1], l = Math.hypot(dx, dy); if (l < 8) { STEPS = null; pull = { p: 0, x: X(a[0], a[1]), y: Y(a[0], a[1], 0), l: 0, q: a }; STEPS = D.steps; return; } STEPS = [{ c: [(a[0] + q[0]) / 2, (a[1] + q[1]) / 2], n: [-dx / l, -dy / l] }]; STEPS.mid = [[0, 0], [0, 0]]; STEPS.user = true; pull = { p: 1, x: X(q[0], q[1]), y: Y(q[0], q[1], 0), l, q }; }
let at_ = null; const drag = (e) => { at_ = pt(e); }; function follow() {
if (!down || !at_ || V.high > .02) return; const [x, y] = at_; at_ = null; if (!pull && Math.hypot(x - down.sx, y - down.sy) < 4) return; if (!TEX) { D.P.forEach((p, i) => { p.on = i < want ? 1 : 0; p.q = 1; }); TEX = print(D, true); LIM = Math.min(LIM, D.n); say(want); }
camera(); const q = back(x, y), a = down.a, dx = q[0] - a[0], dy = q[1] - a[1], k = Math.min(1, reach() / (Math.hypot(dx, dy) || 1)); crease([a[0] + dx * k, a[1] + dy * k]); const far = pull.l > reach() * ENOUGH; hero.classList.toggle("far", far); TP.textContent = far ? "Let go" : "Further"; dirty = 1;
}
async function drop() {
const p = pull, a = down.a; down = null; hero.classList.remove("pulling", "far"); if (!p) { to("high", 1, 300, "out"); return; }
if (p.l > reach() * ENOUGH) { const s = creases(D, STEPS[0]); s.user = true; pull = null; return show((cur + 1) % PLANS.length, s); }
const my = ++token, q = p.q, t0 = now; const go = () => { const u = CALM ? 1 : E.out(cl((now - t0) / 280)); if (my !== token) { pull = null; return; } if (u < 1) { camera(); crease([mx(q[0], a[0], u), mx(q[1], a[1], u)]); dirty = 1; return requestAnimationFrame(go); } pull = STEPS = null; say(D.n); to("high", 1, 420, "out"); dirty = 1; }; go();
}
hero.addEventListener("pointermove", (e) => {
if (down && e.pointerId === down.id) { e.preventDefault(); return drag(e); } if (e.pointerType !== "mouse") return; const [x, y] = pt(e); PX = cl((x / W - .5) * 2, -1, 1); PY = cl((y / HH - .5) * 2, -1, 1);
if (!free() || e.target.closest("button,a,input,.panel")) { if (hov) { hov = null; dirty = 1; } cv.style.cursor = ""; return; }
camera(); const near = D.hull.some((p) => Math.hypot(X(p[0], p[1]) - x, Y(p[0], p[1], 0) - y) < 44); cv.style.cursor = near ? "grab" : ""; const w = back(x, y), r = inside(D.O, w[0], w[1]) && D.R.find((q) => inside(q.p, w[0], w[1]));
if (r) { if (!hov || hov.r !== r) { const b = document.createElement("b"); b.textContent = r.n === "Desks" ? `${f(D.desks)} desks` : r.n; TR.replaceChildren(b, r.n === "Desks" ? " open office" : ` ${f(r.sf)} sq ft`); } hov = { d: D, r, x: x + 18, y: y - 16 }; dirty = 1; } else if (hov) { hov = null; dirty = 1; }
});
hero.addEventListener("pointerleave", () => { PX = PY = 0; if (hov) { hov = null; dirty = 1; } });
HD.addEventListener("pointerdown", (e) => { if (!e.button && grab(e, null)) { HD.setPointerCapture(e.pointerId); e.preventDefault(); } });
cv.addEventListener("pointerdown", (e) => { if (e.button || e.pointerType !== "mouse" || !free()) return; const [x, y] = pt(e); camera(); let b = null, m = 44; D.hull.forEach((p) => { const l = Math.hypot(X(p[0], p[1]) - x, Y(p[0], p[1], 0) - y); if (l < m) { m = l; b = p; } }); if (b && grab(e, b)) { cv.setPointerCapture(e.pointerId); e.preventDefault(); } });
addEventListener("pointerup", (e) => { if (down && e.pointerId === down.id) drop(); }); addEventListener("pointercancel", (e) => { if (down && e.pointerId === down.id) { if (pull) pull.l = 0; drop(); } });
HD.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); take(); show((cur + 1) % PLANS.length); } });
async function pick(k) {
take(); if (k === "three") { if (stacked || (TW.zoom && TW.zoom.b < 1)) return; if (cur !== 0 || phase !== "rest") { if (!await show(0)) return; } LIM = want = D.n; D.P.forEach((p) => { p.q = p.on = 1; }); say(D.n); dirty = 1; return three(true); }
if (+k === cur && phase === "rest") { choose(k); if (stacked || TW.zoom) await three(false); return; } return show(+k);
}
SH.forEach((b, i) => { b.addEventListener("click", () => pick(b.dataset.shape)); b.addEventListener("keydown", (e) => { const s = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (s) { e.preventDefault(); const n = SH[(i + s + SH.length) % SH.length]; n.focus(); pick(n.dataset.shape); } }); });
RG.addEventListener("input", async () => { const n = +RG.value; take(); if (stacked || TW.zoom) three(false); if (phase !== "rest" && phase !== "people") { RG.value = D.n; return; } if (phase === "people") token++; phase = "rest"; D.P.forEach((p) => { p.t0 = 0; }); want = Math.min(n, D.n); LIM = n; say(n); dirty = 1; });
const PB = $("#pause"); PB.addEventListener("click", () => { paused = !paused; PB.setAttribute("aria-pressed", paused); PB.setAttribute("aria-label", paused ? "Go on moving" : "Stop moving"); }); if (CALM) PB.hidden = true;
new IntersectionObserver((L) => { vis = L[0].isIntersecting; dirty = 1; }, { threshold: .05 }).observe(hero); let rz = 0; addEventListener("resize", () => { clearTimeout(rz); rz = setTimeout(size, 120); });
Object.assign(M_, { V, pick, kit: { cl, mx, rad, E, pairs, poly, inside, ready, mix, RC, RT, C, f, CALM, $ }, state: () => ({ phase, cur, auto, want, LIM, stacked, corner: corner && [X(corner[0], corner[1]), Y(corner[0], corner[1], 0)] }) });
size(); say(0); draw(); requestAnimationFrame(tick); if (CALM) { auto = false; open(0, ++token); } else new IntersectionObserver((L, o) => { if (L[L.length - 1].intersectionRatio >= .5) { o.disconnect(); setTimeout(play, 250); } }, { threshold: [.5, .75] }).observe(hero);
})();
(() => { "use strict";
const K = HERO.kit, { cl, mx, rad, E, poly, inside, ready, mix, C, f, CALM, $ } = K, NIGHT = K.RC, DAY = ["#9dd6fc", "#9e99f7", "#5bbe71", "#eba747", "#db94c6", "#a4a092"], INK = "#14151a", SANS = "Archivo, Arial, sans-serif";
const $$ = (s, r = document) => [...r.querySelectorAll(s)], put = (e, t) => { if (e && e.textContent !== t) e.textContent = t; }, BY = (id) => ready(PLANS.concat(FLOORS).find((d) => d.id === id) || MORE[id]);
const ftin = (v) => { let i = Math.round(v * 1.2), a = Math.floor(i / 12); i -= a * 12; return a ? `${a} ft${i ? ` ${i} in` : ""}` : `${i} in`; };
const areaOf = (P) => Math.abs(P.reduce((z, p, i) => { const q = P[(i + 1) % P.length]; return z + p[0] * q[1] - q[0] * p[1]; }, 0)) / 200;
const live = new Set(); let ticking = false; const go = () => { if (!ticking) { ticking = true; requestAnimationFrame(tick); } };
function tick(t) { ticking = false; const L = [...live]; live.clear(); L.forEach((s) => s.step(t)); if (live.size) go(); }
class Scene {
constructor(sec, cv, start, draw, at = .4) {
Object.assign(this, { sec, cv, start, drawing: draw, V: {}, T: {}, my: 0, begun: false, W: 0, H: 0 }); this.g = cv.getContext("2d");
new ResizeObserver(() => this.size()).observe(cv);
new IntersectionObserver((L) => { const e = L[L.length - 1]; this.seen = e.isIntersecting; if (this.seen) this.dirty(); if (!this.begun && (e.intersectionRatio >= at || e.intersectionRect.height > innerHeight * .45)) { this.begun = true; this.play(); } }, { threshold: [0, at, .8] }).observe(cv);
}
play() { const my = ++this.my; return this.start(() => my === this.my); }
size() { const w = this.cv.clientWidth, h = this.cv.clientHeight; if (!w || (w === this.W && h === this.H)) return; const p = Math.min(devicePixelRatio || 1, 2); this.W = w; this.H = h; this.p = p; this.cv.width = Math.round(w * p); this.cv.height = Math.round(h * p); this.fresh = true; this.paint(); }
dirty() { live.add(this); go(); }
set(o) { for (const k in o) { if (this.T[k]) { this.T[k].ok(false); delete this.T[k]; } this.V[k] = o[k]; } this.dirty(); }
to(k, v, ms = 600, e = "io", wait = 0) { if (this.T[k]) this.T[k].ok(false); delete this.T[k]; if (CALM || !ms) { this.V[k] = v; this.dirty(); return Promise.resolve(true); } return new Promise((ok) => { this.T[k] = { a: this.V[k] || 0, b: v, ms, e: E[e], wait, ok, t: 0 }; this.dirty(); }); }
wait(ms) { this.V._ = 0; return this.to("_", 1, ms, "lin"); }
step(t) { let more = false; for (const k in this.T) { const w = this.T[k]; if (!w.t) w.t = t + w.wait; if (t >= w.t) { const u = cl((t - w.t) / w.ms); this.V[k] = mx(w.a, w.b, w.e(u)); if (u >= 1) { delete this.T[k]; w.ok(true); } } if (this.T[k]) more = true; } if (this.seen !== false) this.paint(); if (more) live.add(this); }
paint() { if (!this.W) return; const g = this.g; g.setTransform(this.p, 0, 0, this.p, 0, 0); g.clearRect(0, 0, this.W, this.H); g.lineJoin = "miter"; g.miterLimit = 3; g.globalAlpha = 1; this.drawing(g, this.V, this.W, this.H); this.fresh = false; }
plan(v) { this.g.setTransform(v.k * this.p, 0, 0, v.k * this.p, v.x * this.p, v.y * this.p); }
lean(v, z) { this.g.setTransform(v.cR * v.k * this.p, v.sR * v.cT * v.k * this.p, -v.sR * v.k * this.p, v.cR * v.cT * v.k * this.p, v.x * this.p, (v.y - z * v.sT * v.k) * this.p); }
flat() { this.g.setTransform(this.p, 0, 0, this.p, 0, 0); }
hand(e) { const r = this.cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
}
const fit = (x0, y0, x1, y1, W, H, pad = 8) => { const k = Math.min((W - 2 * pad) / (x1 - x0), (H - 2 * pad) / (y1 - y0)); return { k, x: W / 2 - (x0 + x1) / 2 * k, y: H / 2 - (y0 + y1) / 2 * k }; };
function angle(d, W, H, rot, tilt, top, pad = 8) {
const r = rad(rot), t = rad(tilt), v = { cR: Math.cos(r), sR: Math.sin(r), cT: Math.cos(t), sT: Math.sin(t) }; let a = 1e9, b = 1e9, c = -1e9, e = -1e9; d.O.forEach(([x, y]) => { const u = x * v.cR - y * v.sR, w = (x * v.sR + y * v.cR) * v.cT; a = Math.min(a, u); c = Math.max(c, u); b = Math.min(b, w); e = Math.max(e, w); });
v.k = Math.min((W - 2 * pad) / (c - a), (H - 2 * pad) / (e - b + top * v.sT)); v.x = W / 2 - (a + c) / 2 * v.k; v.y = H / 2 - (b + e - top * v.sT) / 2 * v.k; v.right = c; return v;
}
const lines = (d) => { if (!d.WL) { d.WL = new Path2D(); d.walls.forEach((w) => { d.WL.moveTo(w[0], w[1]); d.WL.lineTo(w[2], w[3]); }); } return d.WL; };
const posts = (L, r = 11) => { const P = new Path2D(); L.forEach((p) => P.rect(p.x - r, p.y - r, 2 * r, 2 * r)); return P; };
function floor(g, d, k, o) {
const n = o.night, R = o.wave === undefined ? 1e9 : o.wave * (d.far + 200), pal = n ? NIGHT : DAY; g.fillStyle = n ? "#343946" : "#ffffff"; g.fill(d.OUT);
if (R > 0) {
g.save(); if (R < d.far + 200) { g.beginPath(); g.arc(d.lob[0], d.lob[1], R, 0, 7); g.clip(); }
if (o.rooms !== false) { d.RP.forEach((P, i) => { g.fillStyle = pal[i]; g.fill(P); }); g.strokeStyle = n ? "rgba(20,21,26,.55)" : "rgba(20,21,26,.6)"; g.lineWidth = 3; g.stroke(d.EDGE); }
if (o.furn !== false) { g.fillStyle = "rgba(255,255,255,.45)"; g.fill(d.ST); g.fillStyle = "#ffffff"; g.strokeStyle = "rgba(20,21,26,.45)"; g.lineWidth = 2; for (const P of [d.DK, d.TL]) { g.fill(P); g.stroke(P); } }
g.strokeStyle = n ? "#ffffff" : INK; g.lineWidth = 5; g.stroke(lines(d)); g.fillStyle = n ? "#8b92a0" : "#c6cad3"; g.fill(d.CP); g.strokeStyle = INK; g.lineWidth = 3; g.stroke(d.CP); g.restore();
if (o.people !== false) { g.fillStyle = n ? C.light : INK; g.fill(posts(R < 1e8 ? d.P.filter((p) => p.l < R) : d.P)); }
}
g.strokeStyle = o.ink || (n ? "#ffffff" : INK); g.lineWidth = Math.max(2 / k, 8); g.stroke(d.OUT);
}
function up(s, v, p, z0, z1, side, side2, top) {
const g = s.g, X = (q) => v.x + (q[0] * v.cR - q[1] * v.sR) * v.k, Y = (q, z) => v.y + ((q[0] * v.sR + q[1] * v.cR) * v.cT - z * v.sT) * v.k, m = [p.reduce((a, q) => a + q[0], 0) / p.length, p.reduce((a, q) => a + q[1], 0) / p.length], cx = X(m), cy = Y(m, 0); s.flat();
p.forEach((a, i) => { const b = p[(i + 1) % p.length], ax = X(a), bx = X(b), ay = Y(a, 0), by = Y(b, 0), nx = by - ay, ny = ax - bx, w = nx * ((ax + bx) / 2 - cx) + ny * ((ay + by) / 2 - cy) > 0 ? 1 : -1; if (ny * w <= .001) return; g.fillStyle = nx * w > 0 ? side : side2; g.beginPath(); g.moveTo(ax, Y(a, z0)); g.lineTo(bx, Y(b, z0)); g.lineTo(bx, Y(b, z1)); g.lineTo(ax, Y(a, z1)); g.fill(); });
g.fillStyle = top; g.beginPath(); p.forEach((q, i) => g[i ? "lineTo" : "moveTo"](X(q), Y(q, z1))); g.fill();
}
function sheet(d, k, what) { const c = document.createElement("canvas"); c.of = d; c.width = Math.ceil(d.w * k + 24); c.height = Math.ceil(d.h * k + 24); const g = c.getContext("2d"); g.setTransform(k, 0, 0, k, c.width / 2, c.height / 2); g.lineJoin = "miter"; what(g); return { c, k }; }
const lay = (g, s) => g.drawImage(s.c, -s.c.width / 2 / s.k, -s.c.height / 2 / s.k, s.c.width / s.k, s.c.height / s.k);
const tag = (g, t, x, y, W) => { g.font = `600 17px ${SANS}`; const w = g.measureText(t).width + 20; x = cl(x, 4, W - w - 4); g.fillStyle = C.light; g.fillRect(x, y - 16, w, 32); g.fillStyle = INK; g.textAlign = "left"; g.textBaseline = "middle"; g.fillText(t, x + 10, y + 1); };
(() => {
const sec = $(".make"); if (!sec) return; const d = BY("a4"), ul = sec.querySelector("[data-rows]"), rg = sec.querySelector("input"), NAME = ["Core", "Departments", "Rooms", "Furniture"], GAPZ = 560; let SH = null, hot = null;
const key = (n) => /desks/.test(n) ? "Desks" : n, kind = (n) => (d.R.find((r) => r.n === key(n)) || { k: 5 }).k;
ul.innerHTML = MORE.rows.map(([n, c, sf], i) => `<li tabindex="0" style="--i:${i}" data-r="${key(n)}"><i style="background:${NIGHT[kind(n)]}"></i><span>${n}</span><b>${c}</b><small>${f(sf)}</small></li>`).join("");
const prints = (k) => [
sheet(d, k, (g) => { g.fillStyle = "#343946"; g.fill(d.OUT); g.fillStyle = "#c6cad3"; g.fill(d.CP); g.strokeStyle = INK; g.lineWidth = 4; g.stroke(d.CP); g.strokeStyle = "#fff"; g.lineWidth = 7; g.stroke(d.OUT); }),
sheet(d, k, (g) => { d.RP.forEach((P, i) => { g.fillStyle = NIGHT[i]; g.fill(P); }); }),
sheet(d, k, (g) => { g.fillStyle = "rgba(255,255,255,.07)"; g.fill(d.OUT); g.strokeStyle = "#fff"; g.lineWidth = 6; g.stroke(lines(d)); g.stroke(d.OUT); }),
sheet(d, k, (g) => { g.fillStyle = "rgba(255,255,255,.5)"; g.fill(d.ST); g.fillStyle = "#fff"; g.strokeStyle = INK; g.lineWidth = 2; for (const P of [d.DK, d.TL]) { g.fill(P); g.stroke(P); } g.fillStyle = C.light; g.fill(posts(d.P)); })];
const s = new Scene(sec, sec.querySelector("canvas"), async (on) => {
s.set({ apart: 1, l0: 0, l1: 0, l2: 0, l3: 0 }); rg.value = 100; sec.classList.add("on"); if (!await s.wait(700) || !on()) return; for (let i = 0; i < 4; i++) { if (!await s.to("l" + i, 1, 560, "out") || !on()) return; }
if (!await s.wait(900) || !on()) return; await s.to("apart", 0, 1300, "io"); if (on()) rg.value = 0;
}, (g, V, W, H) => {
const lab = W < 500 ? 122 : 150, t = V.apart === undefined ? 1 : V.apart, a = angle(d, W - lab, H, -28, 54, 3 * GAPZ + 60), b = angle(d, W - 8, H, -28, 54, 60), v = { ...a, k: mx(b.k, a.k, t), x: mx(b.x, a.x, t), y: mx(b.y, a.y, t) }; if (!SH || s.fresh) SH = prints(Math.min(1, b.k * s.p * 1.15));
for (let i = 0; i < 4; i++) layer(i); if (s.begun && document.activeElement !== rg) rg.value = Math.round(t * 100);
function layer(i) {
const u = V["l" + i] || 0; if (u <= 0) return; const z = GAPZ * i * t + (1 - u) * 260; g.globalAlpha = u; s.lean(v, z); lay(g, SH[i]);
if (hot && i === 2) { g.fillStyle = "rgba(255,210,63,.3)"; g.strokeStyle = C.light; g.lineWidth = 12; const P = new Path2D(); d.R.forEach((r) => { if (r.n === hot) poly(P, r.p); }); g.fill(P); g.stroke(P); }
if (t > .35) { s.flat(); g.globalAlpha = u * cl((t - .35) / .4); const x = v.x + v.right * v.k * .8, y = v.y - z * v.sT * v.k; g.strokeStyle = "#7b8292"; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, y); g.lineTo(W - lab + 18, y); g.stroke(); g.fillStyle = "#fff"; g.font = `600 ${W < 500 ? 14 : 18}px ${SANS}`; g.textAlign = "left"; g.textBaseline = "middle"; g.fillText(NAME[i], W - lab + 26, y); } g.globalAlpha = 1;
}
});
rg.addEventListener("input", () => { s.my++; s.begun = true; sec.classList.add("on"); s.set({ apart: rg.value / 100, l0: 1, l1: 1, l2: 1, l3: 1 }); });
const see = (e) => { const l = e.target.closest("li"), h = l ? l.dataset.r : null; if (h !== hot) { hot = h; s.dirty(); } }; ul.addEventListener("pointerover", see); ul.addEventListener("focusin", see); ["pointerleave", "focusout"].forEach((n) => ul.addEventListener(n, () => { hot = null; s.dirty(); }));
})();
(() => {
const sec = $(".kit"); if (!sec) return; const A = BY("f2"), B = BY("fk"), big = sec.querySelector("[data-n]"), bt = $$("[data-k]", sec), ka = A.R.find((r) => /^Kitchen/.test(r.n)).p, kb = B.R.find((r) => /^Kitchen/.test(r.n)).p, lo = (P) => [Math.min(...P.map((p) => p[0])), Math.min(...P.map((p) => p[1])), Math.max(...P.map((p) => p[0])), Math.max(...P.map((p) => p[1]))], ra = lo(ka), rb = lo(kb);
const L = []; A.P.forEach((p, i) => B.P.forEach((q, j) => L.push([Math.hypot(p.x - q.x, p.y - q.y), i, j]))); L.sort((a, b) => a[0] - b[0]); const to = A.P.map(() => -1), got = new Set(); for (const [, i, j] of L) if (to[i] < 0 && !got.has(j)) { to[i] = j; got.add(j); } const lost = A.P.filter((_, i) => to[i] < 0); let side = 0;
const s = new Scene(sec, sec.querySelector("canvas"), async (on) => { s.set({ hi: 0, u: 0, out: 0 }); mark(0); if (!await s.wait(1100) || !on()) return; change(1); }, (g, V, W, H) => {
const v = fit(-A.w / 2 - 6, -A.h / 2 - 6, A.w / 2 + 6, A.h / 2 + 6, W, H), u = V.u || 0; s.plan(v); if (u < 1) floor(g, A, v.k, { people: false }); if (u > 0) { g.globalAlpha = E.soft(u); floor(g, B, v.k, { people: false }); g.globalAlpha = 1; }
if (u > 0 && u < 1) { const y = mx(ra[1], rb[1], u); g.fillStyle = DAY[4]; g.fillRect(rb[0], y, rb[2] - rb[0], rb[3] - y); g.strokeStyle = INK; g.lineWidth = 8; g.strokeRect(rb[0], y, rb[2] - rb[0], rb[3] - y); g.stroke(A.OUT); }
g.fillStyle = INK; g.fill(posts(A.P.map((p, i) => to[i] < 0 ? null : { x: mx(p.x, B.P[to[i]].x, u), y: mx(p.y, B.P[to[i]].y, u) }).filter(Boolean)));
const o = 1 - (V.out || 0); if (o > 0) { const h = V.hi || 0, r = 11 + 9 * h; g.globalAlpha = o; const P = posts(lost, r * (.4 + .6 * o)); g.fillStyle = mix(INK, C.light, h); g.fill(P); g.strokeStyle = INK; g.lineWidth = 5; g.stroke(P); g.globalAlpha = 1; } put(big, String(A.n - Math.round((A.n - B.n) * (V.out || 0))));
});
function mark(k) { side = k; bt.forEach((b) => { const on = +b.dataset.k === k; b.setAttribute("aria-checked", on); b.tabIndex = on ? 0 : -1; }); }
async function change(k) { mark(k); const my = ++s.my; if (k) { if (!await s.to("hi", 1, 450, "out") || my !== s.my) return; s.to("out", 1, 1000, "soft", 500); await s.to("u", 1, 1600, "io", 250); } else { if (!await s.to("u", 0, 1100, "io") || my !== s.my) return; await s.to("out", 0, 500, "soft"); if (my === s.my) s.to("hi", 0, 400); } }
bt.forEach((b, i) => { b.addEventListener("click", () => { s.begun = true; if (side !== +b.dataset.k) change(+b.dataset.k); }); b.addEventListener("keydown", (e) => { if (/^Arrow/.test(e.key)) { e.preventDefault(); const n = bt[1 - i]; n.focus(); n.click(); } }); });
})();
})();
(() => {
"use strict";
const sec = document.querySelector(".open"), see = sec.querySelector(".see"), bt = [...sec.querySelectorAll("[data-s]")], calm = matchMedia("(prefers-reduced-motion:reduce)").matches, ORDER = ["empty", "seats", "wall", "ceiling", "done"];
const ALT = { empty: "The empty conference room: a pale wall, a white ceiling", seats: "The same room with a table, chairs and a white board", wall: "The same room with a clay wall", ceiling: "The same room with a ceiling of wood slats" };
const pic = { done: see.querySelector("img") }; ALT.done = pic.done.alt; let at = "done", hand = false, z = 1, run = 0;
const load = (s) => pic[s] ? pic[s].decode().catch(() => {}) : new Promise((ok) => {
const i = pic[s] = new Image(); i.alt = ""; i.className = "off"; i.width = 1080; i.height = 1920; i.sizes = pic.done.sizes; i.srcset = `img/room-${s}-780.webp 780w, img/room-${s}-1080.webp 1080w`; i.src = `img/room-${s}-780.webp`; see.append(i); i.decode().then(ok, ok);
});
async function show(s) {
const my = ++run; await load(s); if (my !== run || s === at) return; const old = pic[at], e = pic[s]; at = s; for (const k in pic) if (pic[k] !== old && pic[k] !== e) pic[k].className = "off";
e.style.zIndex = ++z; e.className = "now in " + s; e.alt = ALT[s]; old.alt = "";
bt.forEach((b) => { const on = b.dataset.s === s; b.setAttribute("aria-checked", on); b.tabIndex = on ? 0 : -1; });
}
bt.forEach((b, i) => {
b.addEventListener("click", () => { hand = true; show(b.dataset.s); });
b.addEventListener("keydown", (e) => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!d) return; e.preventDefault(); const n = bt[(i + d + 5) % 5]; n.focus(); n.click(); });
});
const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
async function play() {
if (calm || (navigator.connection && navigator.connection.saveData)) return; await wait(900); if (hand) return; await Promise.all(ORDER.map(load)); await wait(300);
if (scrollY > innerHeight * .6) return; for (const s of ORDER) { if (hand || document.hidden) return; show(s); await wait(s === "empty" ? 800 : 950); }
}
if (document.readyState === "complete") play(); else addEventListener("load", play);
const ask = document.querySelector("[data-ask]"), rg = document.querySelector("#people"), first = document.querySelector("[data-shape='0']");
const fits = () => { const s = HERO.state(); return s.cur === 0 && s.phase === "rest" && HERO.V.stack === 0 && HERO.V.fold <= 0; };
ask.addEventListener("click", async () => {
const to = ask.dataset.to === "191" ? 191 : 330; ask.disabled = true; if (!fits()) { first.click(); for (let i = 0; i < 80 && !fits(); i++) await wait(100); }
ask.disabled = false; if (!fits()) return; rg.value = to; rg.dispatchEvent(new Event("input", { bubbles: true })); ask.focus({ preventScroll: true });
});
new MutationObserver(() => { const over = document.querySelector("#num").textContent === "330" && document.querySelector(".hero").classList.contains("bad"); const w = over ? "Back to 191" : "Try 330"; if (ask.textContent !== w) { ask.textContent = w; ask.dataset.to = over ? "191" : "330"; } }).observe(document.querySelector(".count"), { childList: true, characterData: true, subtree: true });
})();
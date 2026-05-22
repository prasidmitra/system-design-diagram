/* Canonical system-design-diagram renderer. Reuse verbatim; only author the
   GROUPS / NODES / EDGES data. Expects an <svg id="diagram"> in the document and
   the CSS classes from SKILL.md. Draw order is groups -> nodes -> edges so every
   arrowhead (including those on the cylinder cap) stays visible. */

const SVGNS = "http://www.w3.org/2000/svg";
const svg = document.getElementById("diagram");

function el(name, attrs = {}) {
  const e = document.createElementNS(SVGNS, name);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  return e;
}

function defs() {
  const d = el("defs");
  const m = el("marker", {
    id: "arrow", markerUnits: "userSpaceOnUse",
    markerWidth: 12, markerHeight: 12, refX: 8.5, refY: 4, orient: "auto"
  });
  m.appendChild(el("path", { d: "M0,0 L9,4 L0,8 Z", fill: "#111" }));
  d.appendChild(m);
  // green arrowhead for brand-new service-to-service links
  const mg = el("marker", {
    id: "arrow-green", markerUnits: "userSpaceOnUse",
    markerWidth: 12, markerHeight: 12, refX: 8.5, refY: 4, orient: "auto"
  });
  mg.appendChild(el("path", { d: "M0,0 L9,4 L0,8 Z", fill: "#16A34A" }));
  d.appendChild(mg);
  svg.appendChild(d);
}

// orthogonal path with rounded corners; r auto-shrinks to fit short segments
function orthPath(pts, r = 7) {
  let d = `M ${pts[0][0]} ${pts[0][1]}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], [x2, y2] = pts[i + 1];
    const segIn = Math.hypot(x1 - x0, y1 - y0);
    const segOut = Math.hypot(x2 - x1, y2 - y1);
    const rr = Math.min(r, segIn / 2, segOut / 2);
    const inX = Math.sign(x1 - x0), inY = Math.sign(y1 - y0);
    const outX = Math.sign(x2 - x1), outY = Math.sign(y2 - y1);
    d += ` L ${x1 - inX * rr} ${y1 - inY * rr}`;
    d += ` Q ${x1} ${y1} ${x1 + outX * rr} ${y1 + outY * rr}`;
  }
  const last = pts[pts.length - 1];
  d += ` L ${last[0]} ${last[1]}`;
  return d;
}

// outline "end user" icon (head + shoulders), no fill. s is the bounding radius.
// strokeW overrides the CSS stroke width (used to make the legend icon lighter).
function userGlyph(cx, cy, s, strokeW) {
  const g = el("g", { class: "user-icon" });
  if (strokeW) g.setAttribute("stroke-width", strokeW);
  g.appendChild(el("circle", { cx, cy: cy - 0.30 * s, r: 0.35 * s }));
  const sw = 0.55 * s, ry = 0.5 * s, sy = cy + 0.62 * s;
  g.appendChild(el("path", { d: `M ${cx - sw} ${sy} A ${sw} ${ry} 0 0 1 ${cx + sw} ${sy}` }));
  return g;
}

// horizontal (rotated-90) cylinder. The input (left) side shows the FULL ellipse
// face; the right end is a rounded half-ellipse cap.
function cylinderPaths(cx, cy, w, h, ex = 14) {
  const xL = cx - w / 2, xR = cx + w / 2, ry = h / 2, top = cy - ry, bot = cy + ry;
  const body = `M ${xL} ${top} L ${xR} ${top} `
    + `A ${ex} ${ry} 0 0 1 ${xR} ${bot} `
    + `L ${xL} ${bot} Z`;
  const face = { cx: xL, cy, rx: ex, ry };
  return { body, face };
}

function wrapText(text, maxChars) {
  const words = text.split(/\s+/);
  const lines = [];
  let cur = "";
  for (const w of words) {
    if (!cur) cur = w;
    else if ((cur + " " + w).length <= maxChars) cur += " " + w;
    else { lines.push(cur); cur = w; }
  }
  if (cur) lines.push(cur);
  return lines;
}

function multilineLabel(text, cx, cy, maxChars = 11) {
  const lines = wrapText(text, maxChars);
  const lh = 18;
  const t = el("text", { x: cx, y: cy, class: "label" });
  const startDy = -((lines.length - 1) * lh) / 2;
  lines.forEach((ln, i) => {
    const ts = el("tspan", { x: cx, dy: i === 0 ? startDy + 4 : lh, "text-anchor": "middle" });
    ts.textContent = ln;
    t.appendChild(ts);
  });
  return t;
}

function renderGroups() {
  for (const g of GROUPS) {
    svg.appendChild(el("rect", { x: g.x, y: g.y, width: g.w, height: g.h, rx: 8, class: "group" }));
    const t = el("text", { x: g.x + 16, y: g.y + 24, class: "group-label" });
    t.textContent = g.label;
    svg.appendChild(t);
  }
}

function renderNodes() {
  for (const n of NODES) {
    if (n.type === "user") {
      svg.appendChild(userGlyph(n.cx, n.cy, n.r));
      const t = el("text", { x: n.cx, y: n.cy + 0.62 * n.r + 18, class: "label" });
      t.textContent = n.label;
      svg.appendChild(t);
    } else if (n.type === "messaging") {
      const { body, face } = cylinderPaths(n.cx, n.cy, n.w, n.h);
      svg.appendChild(el("path", { d: body, class: "shape messaging" }));
      svg.appendChild(el("ellipse", { cx: face.cx, cy: face.cy, rx: face.rx, ry: face.ry, class: "shape messaging" }));
      svg.appendChild(multilineLabel(n.label, n.cx + 7, n.cy, 11));
    } else {
      const rx = n.type === "surface" ? 6 : 4;
      const cls = "shape " + (n.changed ? "changed" : n.type);
      svg.appendChild(el("rect", { x: n.x, y: n.y, width: n.w, height: n.h, rx, class: cls }));
      svg.appendChild(multilineLabel(n.label, n.x + n.w / 2, n.y + n.h / 2, 11));
    }
  }
}

// An edge is either an array of waypoints (existing in-scope link) or an object:
//   { pts, isNew: true }  -> brand-new service-to-service link, drawn GREEN
//   { pts, dashed: true } -> path NOT part of this design (out of scope), drawn DASHED
function renderEdges() {
  for (const e of EDGES) {
    const pts = Array.isArray(e) ? e : e.pts;
    const isNew = !Array.isArray(e) && e.isNew;
    const dashed = !Array.isArray(e) && e.dashed;
    const cls = isNew ? "edge-new" : dashed ? "edge-dim" : "edge";
    svg.appendChild(el("path", {
      d: orthPath(pts), class: cls,
      "marker-end": isNew ? "url(#arrow-green)" : "url(#arrow)"
    }));
    if (!Array.isArray(e) && e.label) renderEdgeLabel(pts, e);
  }
}

// Text annotation on an arrow (same small size as legend text). Auto-placement:
//   horizontal segment with room -> text below it
//   vertical segment with room   -> text cuts through it (white bg behind)
//   otherwise / forced           -> leader: a thin line points from the arrow to
//                                    text parked in open space (give labelAt:[x,y]).
// Per-edge overrides: labelMode = below|above|through|leader, labelAt, labelMaxChars.
function renderEdgeLabel(pts, edge) {
  const lines = wrapText(edge.label, edge.labelMaxChars || 22);
  const charW = 6.0, lh = 14;
  const textW = Math.max(...lines.map(l => l.length)) * charW;
  const textH = lines.length * lh;

  let best = null, bestLen = -1;
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1], [x1, y1] = pts[i];
    const len = Math.hypot(x1 - x0, y1 - y0);
    if (len > bestLen) { bestLen = len; best = { horiz: y0 === y1, mid: [(x0 + x1) / 2, (y0 + y1) / 2] }; }
  }

  let mode = edge.labelMode;
  if (!mode) {
    if (best.horiz && textW <= bestLen - 6) mode = "below";
    else if (!best.horiz && textH <= bestLen - 6) mode = "through";
    else mode = "leader";
  }

  const drawText = (cx, cy, withBg) => {
    const startDy = -((lines.length - 1) * lh) / 2;
    if (withBg) {
      svg.appendChild(el("rect", { x: cx - textW / 2 - 3, y: cy + startDy - lh / 2 - 1,
        width: textW + 6, height: textH + 2, fill: "#FFF", stroke: "none" }));
    }
    const t = el("text", { x: cx, y: cy, class: "arrow-label" });
    lines.forEach((ln, i) => {
      const ts = el("tspan", { x: cx, dy: i === 0 ? startDy + 4 : lh });
      ts.textContent = ln;
      t.appendChild(ts);
    });
    svg.appendChild(t);
  };

  if (mode === "below") drawText(best.mid[0], best.mid[1] + textH / 2 + 8, false);
  else if (mode === "above") drawText(best.mid[0], best.mid[1] - textH / 2 - 8, false);
  else if (mode === "through") drawText(best.mid[0], best.mid[1], true);
  else {
    const at = edge.labelAt || [best.mid[0], best.mid[1] - 40];
    svg.appendChild(el("path", { d: `M ${best.mid[0]} ${best.mid[1]} L ${at[0]} ${at[1] + textH / 2 + 2}`, class: "leader" }));
    drawText(at[0], at[1], true);
  }
}

// centered legend; wraps to 2 rows when there are more than 4 items. Each item is
// { kind, text } where kind is user|service|changed|messaging|iframe|newlink|outscope.
function renderLegendItems(items, baseY) {
  const g = el("g", { class: "legend" });
  const W = +svg.getAttribute("width");
  const iconW = 30, textGap = 4, itemGap = 22, charW = 6.4, rowGap = 26;
  const rows = items.length > 4 ? 2 : 1;
  const perRow = Math.ceil(items.length / rows);
  const itemWidth = it => iconW + textGap + it.text.length * charW;

  for (let r = 0; r < rows; r++) {
    const rowItems = items.slice(r * perRow, (r + 1) * perRow);
    const widths = rowItems.map(itemWidth);
    const total = widths.reduce((a, b) => a + b, 0) + itemGap * (rowItems.length - 1);
    let x = (W - total) / 2;
    const cy = baseY + r * rowGap;
    rowItems.forEach((it, i) => {
      if (it.kind === "user") {
        g.appendChild(userGlyph(x + 12, cy, 11, 1.6));
      } else if (it.kind === "messaging") {
        const c = cylinderPaths(x + 13, cy, 24, 18, 4);
        g.appendChild(el("path", { d: c.body, class: "shape messaging" }));
        g.appendChild(el("ellipse", { cx: c.face.cx, cy: c.face.cy, rx: c.face.rx, ry: c.face.ry, class: "shape messaging" }));
      } else if (it.kind === "iframe") {
        g.appendChild(el("rect", { x, y: cy - 10, width: 28, height: 20, rx: 3, class: "iframe" }));
      } else if (it.kind === "newlink") {
        g.appendChild(el("path", { d: `M ${x} ${cy} L ${x + 26} ${cy}`, class: "edge-new", "marker-end": "url(#arrow-green)" }));
      } else if (it.kind === "outscope") {
        g.appendChild(el("path", { d: `M ${x} ${cy} L ${x + 26} ${cy}`, class: "edge-dim", "marker-end": "url(#arrow)" }));
      } else {
        g.appendChild(el("rect", { x, y: cy - 10, width: 28, height: 20, rx: 3,
          class: "shape " + (it.kind === "changed" ? "changed" : "service") }));
      }
      const t = el("text", { x: x + iconW + textGap, y: cy + 4 });
      t.textContent = it.text;
      g.appendChild(t);
      x += widths[i] + itemGap;
    });
  }
  svg.appendChild(g);
}

function renderDiagram() {
  defs();
  renderGroups();
  renderNodes();
  renderEdges();
  // call renderLegendItems(items, baseY) here
}

---
name: system-design-diagram
description: Generate beautiful, organized system-design diagrams as self-contained HTML+SVG using a strict left-to-right visual grammar. Use when the user asks to draw, diagram, or visualize a system architecture, microservice topology, request flow, or data flow and wants clean (non-spaghetti) output.
---

# System Design Diagram

Render system architecture as a single self-contained **HTML file with inline SVG**.
The output must follow the visual grammar below EXACTLY. The whole point of this
skill is organized, expressive diagrams — never auto-routed spaghetti.

## Workflow

1. Read the user's system description. Identify: end users, surfaces (UIs), services,
   messaging systems, groupings, which nodes are "changed", and the flows (edges).
2. Assign every node a **column (depth)** and a **row (vertical slot)**. Depth increases
   left→right as you go deeper into the backend.
3. Author the `GROUPS`, `NODES`, `EDGES` data arrays.
4. Copy `renderer.js` (in this skill folder) verbatim into a `<script>` block. NEVER
   rewrite the renderer — only author the data.
5. Hand-place edge waypoints following the **routing rules**. Do not rely on auto-routing.
6. Save as a `.html` file the user can open directly.

## Visual grammar (hard rules)

- **Layout direction**: flow progresses **left → right**. End users on the far left;
  the deeper into the backend, the further right.
- **Conserve horizontal space** — these diagrams land in Google Docs, which is narrow.
  Keep adjacent columns close: aim for a uniform **~44px horizontal gap** between a shape's
  right edge and the next shape's left edge, so horizontal arrows stay short. Pack columns
  tight but **never let shapes overlap** (mind the cylinder's left face, which extends
  `ex≈14px` past its `xL`, and group-box padding). Prefer growing **vertically** over
  widening when you need more room.
- **End user** = an outline **person icon** (head circle + shoulders arc), **no fill**,
  black stroke (render via `userGlyph`). Make it reasonably large — use a node radius of
  **~34**. Host CSS must define `.user-icon { fill: none; stroke: #111; stroke-width: 3; }`
  (the person icon uses a **noticeably heavier stroke** than the other shapes). The **legend**
  copy of the icon should be lighter — pass a smaller stroke: `userGlyph(x, y, 11, 1.6)`.
  Start the user's outgoing arrow just past the shoulders (≈ `cx + 0.55*r + 2`).
- **Surface** (a UI the user interacts with) = rounded rectangle, white fill, black stroke.
  If there are multiple surfaces, stack them **vertically**, each with its own end-user
  to its left.
- **Service / microservice** = slightly rounded rectangle, **no fill** (white), black stroke.
- **Changed/updated service** (being modified in this work) = same rectangle but **light-yellow
  fill** (`#FFF6C2`). Label this in the legend as **"Service (updated)"**.
- **Messaging system** = **cylinder rotated 90°** (lying horizontal), white fill, black stroke.
  Draw the **input (left) side as a full ellipse face** (a complete ellipse, not just an arc);
  the right end is a rounded half-ellipse cap.
- **Grouping** (services that form one larger system) = **light-gray** (`#ECECEC`) rounded
  rectangle, **no stroke**, rendered as the **backmost layer** so everything sits on top of it.
- **All shapes have black strokes** (except the gray group box, which has none).
- **Stroke width 1.6** for shapes, borders and arrows (new-link green arrows are 2; the user
  person-icon is heavier at 2.4). Keep lines thin and crisp.
- **Corner radii are small/tight**: arrow corners `r≈7`, service rect `rx≈4`, surface `rx≈6`,
  group box `rx≈8`, iframe `rx≈4`, legend swatches `rx≈3`. Avoid large rounded corners.

## Node shape rules

- Rectangles should be **boxy**: keep width modest and grow height instead. Use
  **multi-line labels** (wrap long names; e.g. "Payment Service" → two lines) rather than
  widening the box. Default service box ≈ 130×72.
- **Size every shape only as large as it needs to be.** Never stretch a node (especially
  a messaging cylinder) tall/wide just to line up with far-apart arrows — instead route the
  arrows to converge (see routing rules). A cylinder's height ≈ 90 unless its label needs more.

## Grouping rules

- A group box needs a **header band**: place its top edge ≈ 40px above the first node row
  so the uppercase group label never touches the nodes inside. (Label baseline is `y+24`;
  the first node must start clearly below it.)

## Arrow / routing rules (this is where spaghetti is killed)

- Arrows are **orthogonal only**: horizontal, vertical, or an L/Z made of those segments.
  Corners are **rounded**.
- **Arrowheads are filled triangles** (use the shared `#arrow` marker).
- **New links are green.** A service-to-service link that did not previously exist is drawn
  **green** (`#16A34A`) with a green arrowhead (`#arrow-green` marker, `.edge-new` class).
  Author such an edge as `{ pts: [...], isNew: true }` instead of a bare waypoint array.
  Existing links stay black. (This is independent of node highlighting — a node can be
  yellow/"changed" while only some of its links are new/green.)
- **Out-of-scope paths are dashed.** A pathway that exists but is NOT part of the design
  being communicated is drawn **dashed** (black, `.edge-dim` class). Author it as
  `{ pts: [...], dashed: true }`.
- **Arrow text annotations.** An edge may carry a `label` (e.g. what data the call fetches),
  rendered at the **small legend text size**. Add it as `{ pts, label: "...", ... }`; the
  renderer's `renderEdgeLabel` auto-places it:
  - **horizontal** arrow with room → text sits **below** the line (use `labelMode:"above"` to flip);
  - **vertical** arrow with room → text **cuts through** the line (white background behind it);
  - **no room** (segment too short for the text) → a thin **leader line** points from the arrow
    to the text parked in nearby open space. For leader mode you usually must supply
    `labelAt:[x,y]` (a clear spot) since the renderer can't detect box collisions; `labelMaxChars`
    controls wrapping. Requires CSS `.arrow-label { font-size:12px; fill:#333; text-anchor:middle; }`
    and `.leader { fill:none; stroke:#999; stroke-width:1; }`.
  - Leader placement tips: park the text in the **nearest negative space** (often up-and-to-a-side),
    keep it **close to the diagram** (don't fling it far away), and let the leader run at a **slope** —
    it does not need to be orthogonal like the arrows.
- **Every arrow has its own distinct source point AND distinct sink point.** Never start
  two arrows from the same point; never terminate two arrows at the same point. If two
  arrows enter one service, give them **two separate entry points**; if two arrows leave
  one service, give them **two separate source points**.
- **No crossings.** Order the exit/entry points along a node's edge to match the
  top→bottom order of their destinations. (E.g. the arrow heading to a higher service must
  leave from a point above the arrow heading to a lower service.)
- **Prefer a single straight segment.** Only bend when geometry truly requires it. Do not
  add a needless jog — if two nodes share a row, connect them with one straight horizontal line.
- **Render order**: groups (back) → nodes (middle) → **edges (front)**. Drawing edges last
  guarantees every arrowhead is visible, including those landing on a cylinder's curved cap.
- Align rows so the most common flows are straight: put a service and the service it talks
  to on the **same row** when possible.
- **Converge arrows into a small target instead of stretching the target.** When several
  arrows from far-apart rows must enter one node (e.g. a messaging cylinder), keep the node
  small and bend the arrows inward so their entry points sit close together on the node's
  edge. The same applies to arrows leaving a small node toward far-apart destinations: exit
  from close-together points, then spread out. Do NOT enlarge the node to meet the arrows.

## Color tokens

| token            | hex       |
|------------------|-----------|
| ink (stroke/text)| `#111`    |
| user fill        | `#7ED957` |
| changed fill     | `#FFF6C2` |
| group fill       | `#ECECEC` |
| node fill        | `#FFFFFF` |
| new-link (green) | `#16A34A` |

The host HTML's CSS must define these edge rules alongside the standard `.edge`:
`.edge-new { fill: none; stroke: #16A34A; stroke-width: 2; }` (new links) and
`.edge-dim { fill: none; stroke: #111; stroke-width: 1.6; stroke-dasharray: 6 4; }` (out of scope).

## Legend & chrome

- **White background.** The page/canvas background is **white** (`#FFFFFF`) — no off-white/grey.
  (Only the group box is grey; everything else sits on white.)
- **No title or subtitle.** The diagram stands on its own — do not add heading/description text.
- The **legend** sits at the bottom, **horizontally centered** on the full diagram width, with
  tight spacing between items. If it has **more than 4 items it wraps to 2 rows**. Render it via
  `renderLegendItems(items, baseY)`. Only include legend entries for element types actually used.
- **Leave a decent gap above the legend.** Set `baseY` to roughly **the lowest diagram element's
  y + ~50px** (not a tiny gap). Size the SVG `height`/`viewBox` so the legend rows fit below that
  with margin to spare. Don't let the legend crowd the diagram.
- **Legend swatches must fit their icon slot and never overlap their label text.** The icon slot
  is ~30px wide and the label starts at `x + 34`. Mind shapes that bulge past their nominal box —
  e.g. a cylinder's right cap and left face extend past `xL/xR`, so the legend cylinder is drawn
  small (`cylinderPaths(x+13, cy, 24, 18, 4)`) to stay clear of the text.

## PNG export

- **No drawn border.** Don't frame the diagram with a visible rectangle.
- **Export to PNG** with `render-png.js` (uses `jsdom` + `@resvg/resvg-js` + `sharp`):
  `node render-png.js <diagram.html> <out.png>`. It executes the page's script to build the SVG,
  inlines the page CSS (resolving `var(--…)` since resvg lacks custom-property support), forces a
  concrete sans font, rasterizes at 2× on white, then **crops tight to the content and adds a 1px
  white margin**. Install deps once: `npm install jsdom @resvg/resvg-js sharp`.
- **Font-weight caveat for PNG**: the rasterizer's font (DejaVu Sans) only has normal + bold, so
  `font-weight: 600` renders as **bold**. Keep label weights at **500 or below** (use 500 for
  header-style labels) so text doesn't come out unexpectedly bold in the PNG.

## Reference

- `renderer.js` — the canonical renderer (orthogonal rounded paths, rotated cylinder,
  multi-line labels, arrow markers, edge labels, frame, correct draw order). Reuse as-is.
- `render-png.js` — HTML→PNG rasterizer (no browser needed).
- `example.html` — a worked example (FoodDelivery platform) exercising every rule.

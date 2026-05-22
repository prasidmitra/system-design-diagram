# system-design-diagram

A [Claude Code](https://claude.com/claude-code) skill for generating **organized, expressive
system-design diagrams** as self-contained HTML + inline SVG — built to avoid the "spaghetti"
output of auto-routed diagramming tools.

The skill enforces a strict visual grammar so diagrams stay consistent and clean:

- Flow reads **left → right** (end users on the left, deeper backend further right).
- **End user** = outline person icon · **service** = rounded rectangle · **surface** = rounded
  rectangle · **messaging** = rotated-90 cylinder · **group** = backmost grey box.
- **Updated** services are light-yellow; **new** links are green; **out-of-scope** paths are dashed.
- Arrows are **orthogonal only**, with distinct source/sink points, ordered to avoid crossings.
- Optional **arrow text annotations** with auto-placement (below / through / leader line).
- Output is **white-background**, and can be exported to a tightly-cropped PNG.

## Files

| File | Purpose |
|------|---------|
| `SKILL.md` | The skill definition — the full visual grammar and authoring rules. |
| `renderer.js` | Canonical renderer (reuse verbatim; only author the `GROUPS`/`NODES`/`EDGES` data). |
| `render-png.js` | HTML → PNG rasterizer (no browser needed). |
| `example.html` | A worked example exercising every rule. |

## Usage

Author a diagram by defining the `GROUPS`, `NODES`, and `EDGES` data arrays in an HTML file and
including the renderer. See `example.html`.

### Export to PNG

```bash
npm install            # jsdom + @resvg/resvg-js + sharp
node render-png.js my-diagram.html my-diagram.png
```

Renders the page at 2×, crops tight to the content, and adds a 1px white margin.

## Install as a Claude Code skill

Clone into your Claude skills directory:

```bash
git clone <repo-url> ~/.claude/skills/system-design-diagram
```

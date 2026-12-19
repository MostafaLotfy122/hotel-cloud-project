// Draws arrows between element ids.
// link: {a, b, c(color), dash, label, fs, ts, lane (y for bottom bus), mid (x for vertical channel)}
function draw(links) {
  const svg = document.getElementById('wires');
  svg.setAttribute('width', document.body.scrollWidth);
  svg.setAttribute('height', document.body.scrollHeight);
  let defs = '';
  const pt = (el, side) => {
    const r = el.getBoundingClientRect();
    const m = { l: [r.left, r.top + r.height / 2], r: [r.right, r.top + r.height / 2], t: [r.left + r.width / 2, r.top], b: [r.left + r.width / 2, r.bottom] }[side];
    return [m[0] + scrollX, m[1] + scrollY];
  };
  let out = '';
  links.forEach((L, i) => {
    const fs = L.fs || 'r', ts = L.ts || 'l';
    const [x1, y1] = pt(document.getElementById(L.a), fs);
    const [x2, y2] = pt(document.getElementById(L.b), ts);
    let d, lx, ly;
    if (L.lane !== undefined && L.out !== undefined) { d = `M${x1},${y1} H${L.out} V${L.lane} H${x2} V${y2}`; lx = (x1 + x2) / 2; ly = L.lane; }
    else if (L.lane !== undefined) { d = (Math.abs(L.lane - y2) < 4) ? `M${x1},${y1} V${y2}` : `M${x1},${y1} V${L.lane} H${x2} V${y2}`; lx = (x1 + x2) / 2; ly = L.lane; }
    else if (L.mid !== undefined) { d = `M${x1},${y1} H${L.mid} V${y2} H${x2}`; lx = L.mid; ly = (y1 + y2) / 2; }
    else if ((fs === 't' || fs === 'b')) { d = `M${x1},${y1} V${(y1 + y2) / 2} H${x2} V${y2}`; lx = (x1 + x2) / 2; ly = (y1 + y2) / 2; }
    else { const mx = (x1 + x2) / 2; d = `M${x1},${y1} H${mx} V${y2} H${x2}`; lx = mx; ly = (y1 + y2) / 2; }
    defs += `<marker id="m${i}" markerUnits="userSpaceOnUse" markerWidth="12" markerHeight="12" refX="10" refY="6" orient="auto"><path d="M0,0 L12,6 L0,12 z" fill="#${L.c}"/></marker>`;
    out += `<path d="${d}" fill="none" stroke="#${L.c}" stroke-width="2.6" stroke-linejoin="round" ${L.dash ? 'stroke-dasharray="8,5"' : ''} marker-end="url(#m${i})"/>`;
    if (L.label) {
      if (L.lx !== undefined) { lx = L.lx; } if (L.ly !== undefined) { ly = L.ly; }
      const w = L.label.length * 6.7 + 14;
      out += `<rect x="${lx - w / 2}" y="${ly - 10}" width="${w}" height="20" rx="10" fill="#fff" stroke="#${L.c}" stroke-width="1.2"/><text x="${lx}" y="${ly + 4.5}" font-size="12" text-anchor="middle" fill="#${L.c}" font-family="Arial" font-weight="bold">${L.label}</text>`;
    }
  });
  svg.innerHTML = `<defs>${defs}</defs>${out}`;
}

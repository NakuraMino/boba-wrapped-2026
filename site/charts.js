(function () {
  const S = window.STATS;
  const NS = "http://www.w3.org/2000/svg";

  function el(tag, attrs, parent) {
    const n = document.createElementNS(NS, tag);
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  }

  const legend = () => `<div class="legend">${S.people.map(p => `<span><i style="background:${p.color}"></i>${p.name}</span>`).join("")}</div>`;

  function tooltip(host) {
    const tip = document.createElement("div");
    tip.className = "tip";
    tip.hidden = true;
    host.appendChild(tip);
    return {
      show(month, people, value, xPct) {
        tip.innerHTML = `<b>${S.MONTHS[month]}</b>` + people.map(p => `<span><i style="background:${p.color}"></i>${p.name}<em>${S.fmt(value(p))}</em></span>`).join("");
        tip.style.left = Math.min(72, Math.max(2, xPct - 14)) + "%";
        tip.hidden = false;
      },
      hide() { tip.hidden = true; }
    };
  }

  // Running totals. draw(t) reveals the race up to month position t (0 to 11).
  function race(host, { interactive = false } = {}) {
    const W = 360, H = 260, L = 26, R = 46, T = 10, B = 22;
    const max = Math.ceil(Math.max(...S.people.map(p => p.total)) / 10) * 10;
    const x = i => L + (i / 11) * (W - L - R);
    const y = v => T + (1 - v / max) * (H - T - B);
    host.classList.add("chart");
    host.innerHTML = legend();
    const svg = el("svg", { viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": "Running total of bobas by month. " + S.ranked.map(p => `${p.name} ${S.fmt(p.total)}`).join(", ") }, host);
    for (let v = 0; v <= max; v += 10) {
      el("line", { x1: L, x2: W - R, y1: y(v), y2: y(v), class: "grid" }, svg);
      el("text", { x: L - 6, y: y(v) + 3, class: "axis", "text-anchor": "end" }, svg).textContent = v;
    }
    S.SHORT.forEach((m, i) => (el("text", { x: x(i), y: H - 6, class: "axis", "text-anchor": "middle" }, svg).textContent = m[0]));
    const marks = S.people.map(p => ({
      p,
      line: el("polyline", { fill: "none", stroke: p.color, "stroke-width": 2.5, "stroke-linejoin": "round", "stroke-linecap": "round" }, svg),
      dot: el("circle", { r: 5, fill: p.color, class: "ring" }, svg),
      label: el("text", { class: "endlabel" }, svg)
    }));

    function draw(t) {
      const whole = Math.floor(t), frac = t - whole;
      const now = marks.map(m => {
        const c = m.p.cumulative;
        const v = whole >= 11 ? c[11] : c[whole] + (c[whole + 1] - c[whole]) * frac;
        const pts = c.slice(0, whole + 1).map((val, i) => `${x(i)},${y(val)}`);
        pts.push(`${x(t)},${y(v)}`);
        m.line.setAttribute("points", pts.join(" "));
        m.dot.setAttribute("cx", x(t));
        m.dot.setAttribute("cy", y(v));
        return { m, v, ly: y(v) + 4 };
      }).sort((a, b) => a.ly - b.ly);
      // Keep end labels from sitting on top of each other.
      now.forEach((n, i) => { if (i && n.ly - now[i - 1].ly < 13) n.ly = now[i - 1].ly + 13; });
      now.forEach(n => {
        n.m.label.setAttribute("x", x(t) + 8);
        n.m.label.setAttribute("y", n.ly);
        n.m.label.textContent = S.fmt(frac ? Math.round(n.v * 10) / 10 : n.v);
      });
    }
    draw(interactive ? 11 : 0);

    if (interactive) {
      const tip = tooltip(host);
      const cross = el("line", { y1: T, y2: H - B, class: "cross", visibility: "hidden" }, svg);
      const move = e => {
        const r = svg.getBoundingClientRect();
        const i = Math.max(0, Math.min(11, Math.round(((e.clientX - r.left) / r.width * W - L) / (W - L - R) * 11)));
        cross.setAttribute("x1", x(i));
        cross.setAttribute("x2", x(i));
        cross.setAttribute("visibility", "visible");
        tip.show(i, S.people, p => p.cumulative[i], x(i) / W * 100);
      };
      svg.addEventListener("pointermove", move);
      svg.addEventListener("pointerdown", move);
      svg.addEventListener("pointerleave", () => { tip.hide(); cross.setAttribute("visibility", "hidden"); });
    }
    return { draw };
  }

  // Grouped bars, one group per month.
  function monthly(host) {
    const W = 720, H = 260, L = 26, B = 22, T = 10;
    const max = Math.ceil(Math.max(...S.people.flatMap(p => p.months)) / 2) * 2;
    const band = (W - L) / 12, bw = 14;
    const y = v => T + (1 - v / max) * (H - T - B);
    host.classList.add("chart");
    host.innerHTML = legend() + `<div class="scroll"><div class="wide"></div></div>`;
    const wide = host.querySelector(".wide");
    const svg = el("svg", { viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": "Bobas per person per month. The same numbers are in the table below." }, wide);
    for (let v = 0; v <= max; v += 2) {
      el("line", { x1: L, x2: W, y1: y(v), y2: y(v), class: "grid" }, svg);
      el("text", { x: L - 6, y: y(v) + 3, class: "axis", "text-anchor": "end" }, svg).textContent = v;
    }
    const tip = tooltip(wide);
    S.SHORT.forEach((m, i) => {
      const x0 = L + i * band + (band - bw * 3 - 4) / 2;
      el("text", { x: L + i * band + band / 2, y: H - 6, class: "axis", "text-anchor": "middle" }, svg).textContent = m;
      S.people.forEach((p, j) => {
        const v = p.months[i], bx = x0 + j * (bw + 2), top = y(v), base = y(0), r = Math.min(4, base - top);
        if (v > 0) el("path", { d: `M${bx},${base}V${top + r}Q${bx},${top} ${bx + r},${top}H${bx + bw - r}Q${bx + bw},${top} ${bx + bw},${top + r}V${base}Z`, fill: p.color }, svg);
      });
      const hit = el("rect", { x: L + i * band, y: T, width: band, height: H - T - B, fill: "transparent" }, svg);
      const show = () => tip.show(i, S.people, p => p.months[i], (L + i * band + band / 2) / W * 100);
      hit.addEventListener("pointerenter", show);
      hit.addEventListener("pointerdown", show);
    });
    svg.addEventListener("pointerleave", () => tip.hide());
  }

  window.CHARTS = { race, monthly, legend };
})();

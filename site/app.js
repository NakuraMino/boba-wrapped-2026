(function () {
  const S = window.STATS, B = window.BOBA, C = window.CHARTS;
  const $ = (s, root = document) => root.querySelector(s);
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fmt = S.fmt;
  let guess = null;

  // ---------- small animation helpers (timers are cleared on every scene change) ----------
  let frames = [];
  function tween(ms, step, delay = 0) {
    if (reduced) return step(1);
    step(0);
    let start = null;
    const tick = now => {
      if (start === null) start = now + delay;
      const k = Math.max(0, Math.min(1, (now - start) / ms));
      step(k);
      if (k === 1) return;
      frames.push(requestAnimationFrame(tick));
    };
    frames.push(requestAnimationFrame(tick));
  }
  const countUp = (node, to, ms = 1400, delay = 0) =>
    tween(ms, k => (node.textContent = k === 1 ? fmt(to) : Math.floor(to * (1 - (1 - k) ** 3))), delay);

  // ---------- art ----------
  function cup(count, { max = count, cls = "" } = {}) {
    // Pearls are packed row by row from the bottom of a tapered cup.
    const spots = [];
    for (let row = 0; spots.length < Math.ceil(max); row++) {
      const y = 262 - row * 11.6;
      const half = 55 + (262 - y) * 0.11;
      const n = Math.floor((half * 2) / 12.6);
      for (let i = 0; i < n; i++) spots.push([100 - (n - 1) * 6.3 + i * 12.6, y]);
    }
    const pearls = spots.slice(0, Math.ceil(count)).map(([x, y], i) => {
      const part = Math.min(1, count - i);
      return `<circle class="pearl" cx="${x}" cy="${y}" r="${(6 * Math.sqrt(part)).toFixed(2)}" style="animation-delay:${(i * (1.8 / Math.max(count, 1))).toFixed(3)}s"/>`;
    }).join("");
    return `<svg class="cup ${cls}" viewBox="0 0 200 290" aria-hidden="true">
      <rect class="straw" x="112" y="0" width="16" height="200" rx="4" transform="rotate(9 120 100)"/>
      <path class="tea" d="M31 92H169L157 266Q156 274 147 274H53Q44 274 43 266Z"/>
      ${pearls}
      <path class="glass" d="M24 40H176L159 270Q158 280 147 280H53Q42 280 41 270Z"/>
      <rect class="lid" x="17" y="30" width="166" height="14" rx="7"/>
    </svg>`;
  }

  const confetti = () => reduced ? "" : `<div class="confetti" aria-hidden="true">${Array.from({ length: 36 }, (_, i) =>
    `<i style="left:${(i * 37) % 100}%;animation-delay:${(i % 12) * 0.18}s;background:${i % 4 === 3 ? "#c4a58f" : S.people[i % S.people.length].color}"></i>`).join("")}</div>`;

  // One little cup per person per month, filled to that month's count.
  let calendars = 0;
  function calendar() {
    const uid = ++calendars; // ids must differ between the story and explore copies
    const max = Math.max(...S.people.flatMap(p => p.months));
    const mini = (p, v) => `<span class="cell"><svg viewBox="0 0 20 24" aria-hidden="true">
      <clipPath id="c${uid}-${p.id}-${v}"><path d="M2 2H18L16 22H4Z"/></clipPath>
      <rect clip-path="url(#c${uid}-${p.id}-${v})" x="0" y="${22 - 20 * (v / max)}" width="20" height="${20 * (v / max)}" fill="${p.color}"/>
      <path d="M2 2H18L16 22H4Z" fill="none" stroke="#4e382e" stroke-width="1.5" stroke-linejoin="round"/></svg><b>${fmt(v)}</b></span>`;
    return `<div class="calendar"><span></span>${S.people.map(p => `<strong>${p.name}</strong>`).join("")}` +
      S.SHORT.map((m, i) => `<em>${m}</em>${S.people.map(p => mini(p, p.months[i])).join("")}`).join("") + `</div>`;
  }

  // ---------- 3D cup ----------
  // One hidden frame, loaded at the start so the cup is ready when its scene comes.
  // If it never gets ready (no WebGL, no connection) the flat cup stays.
  const frame = document.createElement("iframe");
  frame.id = "cup3d";
  frame.src = "cup3d.html";
  frame.title = "3D cup of boba. Drag to spin.";
  frame.tabIndex = -1;
  let cupReady = false, cupOn = false;
  const toCup = message => frame.contentWindow && frame.contentWindow.postMessage(message, location.origin);
  function placeCup() {
    const slot = $("[data-cup-slot]");
    if (!cupOn || !slot) return;
    Object.assign(frame.style, { left: slot.offsetLeft + "px", top: slot.offsetTop + "px", width: slot.offsetWidth + "px", height: slot.offsetHeight + "px" });
  }
  function showCup(on) {
    cupOn = on;
    frame.classList.toggle("on", on);
    placeCup();
    toCup({ type: "cup-show", on });
  }
  addEventListener("resize", placeCup);

  // ---------- scenes ----------
  const scenes = [];

  scenes.push({
    theme: "cream", ms: 6000,
    html: () => `<h1>Boba<br>Wrapped<br>${B.year}</h1>
      ${cup(9, { cls: "small" })}
      <p class="lead">${B.year} was a chewy year.</p>
      <p class="hint">Tap to continue. Hold to pause.</p>`
  });

  scenes.push({
    theme: "brown", ms: 7500,
    html: () => `<p class="kicker">Between the ${S.people.length} of you</p>
      <div class="big" data-count></div><h2>bobas</h2>
      <div class="cup-slot" data-cup-slot>${cupReady ? "" : cup(S.total)}</div>
      <p class="lead">That's about ${S.perWeek} a week. One pearl for each.</p>`,
    run(el) {
      this.ms = cupReady ? 13000 : 7500; // the pour takes longer than the flat cup
      if (cupReady) { $("[data-count]", el).textContent = "0"; showCup(true); }
      else countUp($("[data-count]", el), S.total, 2000);
    }
  });

  const monthRows = i => `<ul class="rows">${[...S.people].sort((a, b) => b.months[i] - a.months[i]).map(p =>
    `<li><i style="background:${p.color}"></i><span><b>${p.name}</b></span><em>${fmt(p.months[i])}</em></li>`).join("")}</ul>`;

  scenes.push({
    theme: "taro", ms: 7000,
    html: () => `${confetti()}<p class="kicker">Your biggest month</p>
      <h1>${S.MONTHS[S.biggest]}</h1>
      <div class="big" data-count></div><p class="lead">bobas together. What happened?</p>
      ${monthRows(S.biggest)}`,
    run: el => countUp($("[data-count]", el), S.monthTotals[S.biggest])
  });

  scenes.push({
    theme: "gray", ms: 7000,
    html: () => `<p class="kicker">And then there was</p>
      <h1>${S.MONTHS[S.quietest]}</h1>
      ${cup(S.monthTotals[S.quietest], { max: S.total, cls: "sad" })}
      <p class="lead">Only ${fmt(S.monthTotals[S.quietest])} bobas. We don't talk about it.</p>
      ${monthRows(S.quietest)}`
  });

  // The evidence: every photo as a polaroid. Tap one to see it bigger.
  const photos = window.PHOTOS || [];
  const whose = p => p.who.map(id => S.people.find(x => x.id === id).name).join(" & ");
  if (photos.length) scenes.push({
    theme: "taro", ms: 12000,
    html: () => `<h2>The evidence</h2>
      <div class="collage">${photos.map((p, i) => `<button class="polaroid" data-photo="${i}" style="--tilt:${((i * 7) % 11) - 5}deg;--delay:${(0.3 + i * 0.22).toFixed(2)}s">
        <img src="photos/${p.file}" alt="Boba photo from ${whose(p)}"><span>${whose(p)}</span></button>`).join("")}</div>
      <p class="hint">Tap a photo to look closer</p>`,
    run: el => el.querySelectorAll("[data-photo]").forEach(btn => btn.addEventListener("click", () => openPhoto(photos[btn.dataset.photo])))
  });

  scenes.push({
    theme: "sun", ms: 7500,
    html: () => `<div class="sun" aria-hidden="true"></div>
      <p class="kicker">June to August</p>
      <h2>${S.summerWins ? "Summer was<br>boba season" : "Your summer<br>in boba"}</h2>
      <div class="big" data-count></div><p class="lead">bobas, ${S.summerShare}% of your whole year</p>
      <div class="gang">${S.people.map(p => mascot(p, { dressed: false })).join("")}</div>`,
    run: el => countUp($("[data-count]", el), S.summer)
  });

  scenes.push({
    theme: "brown", ms: 0,
    html: () => `<p class="kicker">Before we tell you</p><h2>Who drank the most boba in ${B.year}?</h2>
      <div class="choices">${S.people.map(p => `<button data-guess="${p.id}" style="--c:${p.color}">${mascot(p, { dressed: false })}<span>${p.name}</span></button>`).join("")}</div>
      <p class="lead" data-said>Lock in your guess.</p>`,
    run: el => el.querySelectorAll("[data-guess]").forEach(btn => btn.addEventListener("click", () => {
      guess = btn.dataset.guess;
      el.querySelectorAll("[data-guess]").forEach(b => b.setAttribute("aria-pressed", b === btn));
      $("[data-said]", el).textContent = "Locked in. Tap for the reveal.";
    }))
  });

  scenes.push({
    theme: "cream", ms: 9000,
    html: () => {
      const [a, b, c] = S.ranked;
      const step = (p, place) => `<div class="step p${place}">
        ${mascot(p)}<b>${p.name}</b><em>${fmt(p.total)}</em><div style="background:color-mix(in srgb, ${p.color} 45%, var(--cream))">${place}</div></div>`;
      const verdict = !guess ? "" : guess === a.id ? "You called it!" : "Not quite what you guessed.";
      return `${confetti()}<p class="kicker">${verdict}</p><h2>${a.name} takes the crown</h2>
        <div class="podium">${step(b, 2)}${step(a, 1)}${step(c, 3)}</div>
        <p class="lead">${a.name} beat ${b.name} by ${fmt(a.total - b.total)}.</p>`;
    }
  });

  scenes.push({
    theme: "matcha", ms: 11000,
    html: () => `<h2>How it happened</h2><p class="kicker" data-month></p><div class="card" data-chart></div><p class="lead" data-leader></p>`,
    run: el => {
      const chart = C.race($("[data-chart]", el));
      tween(7500, k => {
        const t = k * 11, i = Math.floor(t + 0.001);
        chart.draw(t);
        const order = [...S.people].sort((a, b) => b.cumulative[i] - a.cumulative[i]);
        $("[data-month]", el).textContent = "Through " + S.MONTHS[i];
        const gap = order[0].cumulative[i] - order[1].cumulative[i];
        $("[data-leader]", el).textContent = gap ? `${order[0].name} leads by ${fmt(gap)}` : "Dead heat!";
      }, 500);
    }
  });

  // Month by month: the crown sits on whoever has the most so far, and the pie shows everyone's share.
  const crownArt = `<svg viewBox="0 0 48 32" aria-hidden="true"><path d="M5 29L2 6L14 16L24 2L34 16L46 6L43 29Z" fill="#f5cf6a" stroke="#4e382e" stroke-width="2.5" stroke-linejoin="round"/></svg>`;
  function shares(month) {
    const all = S.people.reduce((t, p) => t + p.cumulative[month], 0) || 1;
    return S.people.map(p => p.cumulative[month] / all);
  }
  function wholePercents(parts) { // rounded so they always add to 100
    const out = parts.map(v => Math.floor(v * 100));
    parts.map((v, i) => [v * 100 - out[i], i]).sort((x, y) => y[0] - x[0])
      .slice(0, 100 - out.reduce((x, y) => x + y, 0)).forEach(([, i]) => out[i]++);
    return out;
  }
  function pie(parts) {
    let from = 0;
    const at = v => `${50 + 48 * Math.sin(v * 2 * Math.PI)} ${50 - 48 * Math.cos(v * 2 * Math.PI)}`;
    return parts.map((v, i) => {
      const to = from + v;
      const d = `M50 50L${at(from)}A48 48 0 ${v > 0.5 ? 1 : 0} 1 ${at(to)}Z`;
      from = to;
      return `<path d="${d}" fill="${S.people[i].color}" stroke="#fff9f0" stroke-width="1.5" stroke-linejoin="round"/>`;
    }).join("");
  }

  scenes.push({
    theme: "cream", ms: 14000,
    html: () => `<h2>Who wore<br>the crown?</h2>
      <p class="kicker" data-month></p>
      <div class="court">
        <span class="crown" data-crown>${crownArt}</span><span class="crown" data-crown>${crownArt}</span>
        ${S.people.map(p => `<div>${mascot(p, { dressed: false })}<b>${p.name}</b><em data-share></em><small data-had></small></div>`).join("")}
      </div>
      <svg class="pie" viewBox="0 0 100 100" role="img" data-pie></svg>
      <p class="hint">Share of all your boba so far</p>
      <p class="lead" data-tally></p>`,
    run: el => {
      const all = s => el.querySelectorAll(s);
      let shown = -1, from = shares(0);
      const show = month => {
        const to = shares(month);
        const top = Math.max(...S.people.map(p => p.cumulative[month]));
        const kings = S.people.map((p, i) => i).filter(i => S.people[i].cumulative[month] === top);
        $("[data-month]", el).textContent = "Through " + S.MONTHS[month] + (kings.length > 1 ? ": a tie!" : "");
        all("[data-crown]").forEach((crown, n) => {
          const i = kings[Math.min(n, kings.length - 1)];
          crown.style.left = ((i + 0.5) / S.people.length) * 100 + "%";
          crown.style.opacity = n < kings.length ? 1 : 0;
        });
        all("[data-had]").forEach((node, i) => (node.textContent = `${fmt(S.people[i].cumulative[month])} so far`));
        wholePercents(to).forEach((v, i) => (all("[data-share]")[i].textContent = v + "%"));
        $("[data-pie]", el).setAttribute("aria-label", S.people.map((p, i) => `${p.name} ${wholePercents(to)[i]}%`).join(", "));
        $("[data-tally]", el).textContent = month < 11 ? "" : `${kings.map(i => S.people[i].name).join(" and ")} ${kings.length > 1 ? "share" : "takes"} the crown`;
      };
      let last = from;
      tween(12 * 850, k => {
        const t = k * 12, month = Math.min(11, Math.floor(t));
        if (month !== shown) { from = shown < 0 ? shares(month) : last; shown = month; show(month); }
        const ease = reduced ? 1 : Math.min(1, (t - month) * 2.5);
        last = shares(month).map((v, i) => from[i] + (v - from[i]) * ease);
        $("[data-pie]", el).innerHTML = pie(last);
      }, 500);
    }
  });

  S.people.forEach(p => scenes.push({
    theme: "person", color: p.color, ms: 8000,
    html: () => `<p class="kicker">${p.name}</p>
      ${mascot(p)}
      <h1>${p.title}</h1>
      <div class="big" data-count></div><p class="lead">bobas</p>
      <div class="facts">
        <div><small>Best month</small><b>${S.SHORT[p.best]}</b><small>${fmt(p.max)} bobas</small></div>
        <div><small>Months won</small><b>${p.won.length}</b><small>${p.shared.length ? `plus ${p.shared.length} shared` : "outright"}</small></div>
        <div><small>Jul to Dec</small><b>${fmt(p.h2)}</b><small>bobas</small></div>
        <div><small>Per month</small><b>${fmt(p.average)}</b><small>on average</small></div>
        <div><small>3+ streak</small><b>${p.streak}</b><small>months in a row</small></div>
        <div><small>Biggest swing</small><b>${fmt(p.swing.size)}</b><small>${S.SHORT[p.swing.from]} to ${S.SHORT[p.swing.to]}</small></div>
      </div>
      <p class="lead">${p.blurb}</p>`,
    run: el => countUp($("[data-count]", el), p.total)
  }));

  // Sing-along: our words, sung on Suno. Its player loads only when someone taps.
  const SONG = "https://suno.com/embed/002fc911-d75b-422a-ad8b-c3a54246ae9e";
  // The words as written into the Suno song (v2 take, 92 seconds).
  const LINES = `Hey, who's thirsty?
Me! Me! Me!
Boba tea! Boba tea!
Boba tea! Boba tea!
Millicent's got the crown again
Mino came back swinging
Andressa's sipping steady
Hear that tapioca singing
Boba tea! Boba tea!
Shake it up, poke the top
Chew chew chew, we'll never stop
Millicent, fifty cups and counting
Queen of the tapioca
July came, she said "one more"
Staff all know her at the door
Mino, February, zero cups
Mino, are you okay?
Then July, came back swinging
Eight whole cups, the angels singing
Andressa, never rushing, never stressed
Andressa knows what's best
While the others fill it up
She's at peace with one good cup
Boba tea, boba tea
Boba tea, boba tea
Hey, that's the last pearl
Hot boba tea, hot boba tea
Hot boba tea, hot boba tea
Hot boba tea
Boba tea`.split("\n");
  // Start time of each line in seconds. Empty = spread them evenly (a guess).
  // Open the site with ?time to tap the real times along with the song.
  const TIMES = [];
  const tapping = new URLSearchParams(location.search).has("time");
  let saved = [];
  try { saved = JSON.parse(localStorage.getItem("boba-times")) || []; } catch (e) {}
  const times = () => saved.length === LINES.length ? saved
    : TIMES.length === LINES.length ? TIMES : LINES.map((l, i) => 4 + i * (84 / LINES.length));
  let startedAt = null; // when "Start lyrics" was tapped; keeps counting while other cards show
  let taps = [];

  function followLyrics() {
    const box = $(".lyrics", stage);
    if (!box || tapping || startedAt === null) return;
    const t = (performance.now() - startedAt) / 1000;
    if (t > 95) { startedAt = null; $("[data-start]", stage).textContent = "Start lyrics"; return; }
    const at = times();
    let now = -1;
    while (now + 1 < at.length && at[now + 1] <= t) now++;
    light(box, now);
  }
  function light(box, now) {
    if (box.dataset.now === String(now)) return;
    box.dataset.now = now;
    [...box.children].forEach((p, i) => p.classList.toggle("on", i === now));
    const line = box.children[Math.max(0, now)];
    box.scrollTo({ top: line.offsetTop - box.clientHeight / 2 + line.offsetHeight / 2, behavior: reduced ? "auto" : "smooth" });
  }
  setInterval(followLyrics, 200);

  scenes.push({
    theme: "sun", ms: 0,
    html: () => `<h2>Sing it with us</h2>
      <div class="player"><button class="play" data-play>Load the song</button>
        <small>Plays from Suno</small></div>
      <button class="start" data-start>${tapping ? "Tap as each line starts" : startedAt === null ? "Start lyrics" : "Restart lyrics"}</button>
      <div class="lyrics" tabindex="0" aria-label="Lyrics">${LINES.map(l => `<p>${l}</p>`).join("")}</div>
      <p class="hint">${tapping ? "Press play, tap the button, then tap again as each line starts." : "Press play, then tap Start lyrics."}</p>`,
    run: el => {
      const box = $(".lyrics", el), start = $("[data-start]", el);
      // scrolling the words must not turn the page
      box.addEventListener("pointerdown", e => e.stopPropagation());
      $("[data-play]", el).onclick = () => { loadSong(); placeSong(); };
      start.onclick = () => {
        if (!tapping) { startedAt = performance.now(); start.textContent = "Restart lyrics"; delete box.dataset.now; return followLyrics(); }
        // timing mode: the first tap marks the song's start, each later tap marks a line
        if (startedAt === null || taps.length === LINES.length) { startedAt = performance.now(); taps = []; start.textContent = "Tap: line 1"; return; }
        taps.push(Math.round((performance.now() - startedAt) / 100) / 10);
        light(box, taps.length - 1);
        if (taps.length < LINES.length) { start.textContent = "Tap: line " + (taps.length + 1); return; }
        saved = taps.slice();
        try { localStorage.setItem("boba-times", JSON.stringify(saved)); } catch (e) {}
        start.textContent = "Done! Tap to redo";
        $(".hint", el).textContent = "Send this to Claude: " + JSON.stringify(saved);
      };
    }
  });

  scenes.push({
    theme: "brown", ms: 0,
    html: () => `<div class="preview" data-preview></div>
      ${B.finalized ? "" : `<p class="note">December is still brewing, so numbers may change.</p>`}
      <div class="actions">
        <button data-save>Save image</button>
        <button data-share hidden>Share</button>
        <a href="#explore">Explore the numbers</a>
        <button data-replay>Replay</button>
      </div>`,
    run: el => {
      const fonts = document.fonts ? document.fonts.load('700 96px "Fredoka"').catch(() => {}) : Promise.resolve();
      fonts.then(window.drawShareCard).then(canvas => {
        canvas.setAttribute("aria-label", "Summary card with everyone's totals");
        $("[data-preview]", el).replaceChildren(canvas);
        const name = `boba-wrapped-${B.year}.png`;
        $("[data-save]", el).onclick = () => canvas.toBlob(blob => {
          const a = document.createElement("a");
          a.href = URL.createObjectURL(blob);
          a.download = name;
          a.click();
          setTimeout(() => URL.revokeObjectURL(a.href), 1000);
        });
        canvas.toBlob(blob => {
          const files = [new File([blob], name, { type: "image/png" })];
          if (!navigator.canShare || !navigator.canShare({ files })) return;
          const share = $("[data-share]", el);
          share.hidden = false;
          share.onclick = () => navigator.share({ files }).catch(() => {});
        });
      });
      $("[data-replay]", el).onclick = () => { guess = null; go(0); };
    }
  });

  // ---------- story engine ----------
  const story = $("#story"), stage = $("#scene"), bars = $("#bars"), pauseBtn = $("#pause");
  let index = 0, elapsed = 0, paused = false, stopped = false, held = false, viewing = null, songOpen = false, last = null;

  // One Suno player for the whole story. It is moved and hidden, never rebuilt, so the song keeps going.
  const songBox = document.createElement("div"), songBtn = document.createElement("button");
  songBox.className = "songbox";
  songBtn.className = "songbtn";
  function loadSong() {
    if (songBox.firstChild) return;
    const player = document.createElement("iframe");
    player.src = SONG;
    player.title = "Our boba song";
    player.allow = "autoplay; encrypted-media";
    songBox.appendChild(player);
  }
  function placeSong() {
    const slot = $(".player", stage), loaded = Boolean(songBox.firstChild);
    const shown = loaded && Boolean(slot || songOpen);
    let top = 64, left = 16, width = story.clientWidth - 32;
    if (slot) { // sit exactly over the space the sing-along card leaves for it
      top = 0; left = 0; width = slot.offsetWidth;
      for (let n = slot; n && n !== story; n = n.offsetParent) { top += n.offsetTop; left += n.offsetLeft; }
    }
    Object.assign(songBox.style, { top: top + "px", left: left + "px", width: width + "px" });
    songBox.classList.toggle("shown", shown);
    songBox.inert = !shown;
    songBtn.hidden = index !== 0; // start it on the first card; no button on the rest
    songBtn.textContent = songOpen ? "Close player" : "\u266a Our song";
    songBtn.setAttribute("aria-expanded", songOpen);
  }
  songBtn.onclick = () => { songOpen = !songOpen; if (songOpen) loadSong(); placeSong(); syncPause(); };
  addEventListener("resize", placeSong);
  function closePhoto() {
    if (!viewing) return;
    viewing.remove();
    viewing = null;
    syncPause();
  }
  function openPhoto(p) {
    closePhoto();
    viewing = document.createElement("button");
    viewing.className = "viewer";
    viewing.setAttribute("aria-label", "Close photo");
    viewing.innerHTML = `<img src="photos/${p.file}" alt="Boba photo from ${whose(p)}"><span>${whose(p)} · tap to close</span>`;
    viewing.onclick = closePhoto;
    story.appendChild(viewing);
    syncPause();
    viewing.focus();
  }
  bars.innerHTML = scenes.map(() => "<span><i></i></span>").join("");

  function go(i) {
    index = Math.max(0, Math.min(scenes.length - 1, i));
    elapsed = 0;
    frames.forEach(cancelAnimationFrame);
    frames = [];
    closePhoto();
    songOpen = false;
    showCup(false);
    const sc = scenes[index];
    story.dataset.theme = sc.theme;
    story.style.setProperty("--person", sc.color || "");
    stage.innerHTML = `<div class="scene">${sc.html()}</div>`;
    if (sc.run) sc.run(stage.firstElementChild);
    placeSong();
    syncPause();
    [...bars.children].forEach((b, n) => (b.firstChild.style.width = n < index || (n === index && (!sc.ms || reduced)) ? "100%" : "0"));
  }

  const syncPause = () => {
    paused = stopped || held || songOpen || Boolean(viewing);
    pauseBtn.textContent = stopped ? "Play" : "Pause";
  };

  function clock(now) {
    const dt = last === null ? 0 : Math.min(now - last, 100);
    last = now;
    const sc = scenes[index];
    if (!paused && !reduced && sc.ms && !story.hidden) {
      elapsed += dt;
      bars.children[index].firstChild.style.width = Math.min(100, (elapsed / sc.ms) * 100) + "%";
      if (elapsed >= sc.ms) go(index + 1);
    }
    requestAnimationFrame(clock);
  }

  let down = null, holdTimer;
  story.addEventListener("pointerdown", e => {
    if (e.target.closest("button, a, .songbox")) return;
    down = { x: e.clientX, t: performance.now() };
    holdTimer = setTimeout(() => { held = true; syncPause(); }, 250);
  });
  const release = e => {
    clearTimeout(holdTimer);
    const wasHeld = held;
    held = false;
    syncPause();
    if (!down || e.type === "pointercancel") return (down = null);
    const dx = e.clientX - down.x;
    down = null;
    if (Math.abs(dx) > 40) return go(index + (dx < 0 ? 1 : -1));
    if (wasHeld) return;
    const r = story.getBoundingClientRect();
    go(index + (e.clientX - r.left < r.width * 0.3 ? -1 : 1));
  };
  story.addEventListener("pointerup", release);
  story.addEventListener("pointercancel", release);
  $("#prev").onclick = () => go(index - 1);
  $("#next").onclick = () => go(index + 1);
  pauseBtn.onclick = () => { stopped = !stopped; syncPause(); };
  pauseBtn.hidden = reduced;
  document.addEventListener("keydown", e => {
    if (story.hidden) return;
    if (e.key === "Escape") return closePhoto();
    if (e.key === "ArrowRight") go(index + 1);
    else if (e.key === "ArrowLeft") go(index - 1);
    else if (e.key === " " && !(e.target.closest && e.target.closest("button, a"))) { e.preventDefault(); stopped = !stopped; syncPause(); }
  });

  // ---------- explore page ----------
  const explore = $("#explore");
  let built = false;
  function buildExplore() {
    built = true;
    $("#summary").innerHTML = S.ranked.map(p => `<div class="tile"><small><i style="background:${p.color}"></i>${p.name}</small><b>${fmt(p.total)}</b><small>${p.title}</small></div>`).join("");
    C.monthly($("#monthly"));
    $("#calendar").innerHTML = calendar();
    C.race($("#running"), { interactive: true });

    const a = $("#h2h-a"), b = $("#h2h-b");
    [a, b].forEach((sel, i) => {
      sel.innerHTML = S.people.map(p => `<option value="${p.id}">${p.name}</option>`).join("");
      sel.selectedIndex = i;
      sel.onchange = () => {
        if (a.value === b.value) (sel === a ? b : a).selectedIndex = (sel.selectedIndex + 1) % S.people.length;
        versus();
      };
    });
    function versus() {
      const p = S.people.find(x => x.id === a.value), q = S.people.find(x => x.id === b.value);
      const wins = (x, y) => x.months.filter((v, i) => v > y.months[i]).length;
      const pw = wins(p, q), qw = wins(q, p);
      const widest = Math.max(...p.months.map((v, i) => Math.abs(v - q.months[i]))) || 1;
      $("#h2h").innerHTML = `<p class="score"><span><i style="background:${p.color}"></i>${p.name} <b>${pw}</b></span>
          <span><b>${qw}</b> ${q.name}<i style="background:${q.color}"></i></span></p>
        <p class="sub">months ahead${12 - pw - qw ? `, ${12 - pw - qw} tied` : ""}</p>` +
        S.SHORT.map((m, i) => {
          const d = p.months[i] - q.months[i], w = (Math.abs(d) / widest) * 100;
          return `<div class="diff"><div class="left">${d > 0 ? `<em>+${fmt(d)}</em><i style="width:${w * 0.75}%;background:${p.color}"></i>` : ""}</div>
            <span>${m}</span><div>${d < 0 ? `<i style="width:${w * 0.75}%;background:${q.color}"></i><em>+${fmt(-d)}</em>` : ""}</div></div>`;
        }).join("");
    }
    versus();

    $("#table").innerHTML = `<thead><tr><th>Month</th>${S.people.map(p => `<th>${p.name}</th>`).join("")}<th>Total</th></tr></thead><tbody>` +
      S.MONTHS.map((m, i) => `<tr><th>${S.SHORT[i]}</th>${S.people.map(p => `<td class="${p.won.includes(i) || p.shared.includes(i) ? "top" : ""}">${fmt(p.months[i])}</td>`).join("")}<td>${fmt(S.monthTotals[i])}</td></tr>`).join("") +
      `</tbody><tfoot><tr><th>Year</th>${S.people.map(p => `<td>${fmt(p.total)}</td>`).join("")}<td>${fmt(S.total)}</td></tr></tfoot>`;
    $("#brewing").hidden = B.finalized;
  }

  function route() {
    const on = location.hash === "#explore";
    if (on) { songBox.replaceChildren(); songOpen = false; }
    else placeSong();
    explore.hidden = !on;
    story.parentElement.hidden = on;
    story.hidden = on;
    document.body.classList.toggle("exploring", on);
    if (on && !built) buildExplore();
    if (on) scrollTo(0, 0);
  }
  addEventListener("hashchange", route);

  addEventListener("message", e => {
    if (e.origin !== location.origin || e.source !== frame.contentWindow) return;
    const m = e.data;
    if (m.type === "cup-ready") cupReady = true;
    else if (m.type === "cup-hold") { held = m.on; syncPause(); }
    else if (!cupOn) return;
    else if (m.type === "cup-count") { const n = $("[data-count]", stage); if (n) n.textContent = m.value; }
    else if (m.type === "cup-tap") go(index + (m.x < 0.3 ? -1 : 1));
    else if (m.type === "cup-key") document.dispatchEvent(new KeyboardEvent("keydown", { key: m.key }));
  });
  story.appendChild(frame);
  story.append(songBox, songBtn);

  go(0);
  route();
  requestAnimationFrame(clock);
})();

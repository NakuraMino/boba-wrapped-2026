// Draws the 1080x1920 summary image.
window.drawShareCard = async function () {
  const S = window.STATS, B = window.BOBA;
  const c = document.createElement("canvas");
  c.width = 1080;
  c.height = 1920;
  const g = c.getContext("2d");
  const display = '"Fredoka", "Trebuchet MS", sans-serif';

  g.fillStyle = "#efdcc6";
  g.fillRect(0, 0, 1080, 1920);
  g.fillStyle = "#c4a58f";
  [[70, 1840, 70], [220, 1880, 55], [360, 1830, 62], [520, 1890, 68], [690, 1845, 58], [850, 1885, 75], [1010, 1825, 66], [1000, 90, 50], [930, 190, 30]].forEach(([x, y, r]) => {
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
  });

  const faces = await Promise.all(S.ranked.map(p => new Promise(done => {
    const img = new Image();
    img.onload = () => done(img);
    img.onerror = () => done(null);
    img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(window.mascot(p));
  })));

  g.textAlign = "center";
  g.fillStyle = "#4e382e";
  g.font = `700 96px ${display}`;
  g.fillText("Boba Wrapped", 540, 200);
  g.font = `600 64px ${display}`;
  g.fillText(String(B.year), 540, 285);
  g.font = `700 260px ${display}`;
  g.fillText(S.fmt(S.total), 540, 600);
  g.font = `500 48px ${display}`;
  g.fillText("bobas between us", 540, 680);

  S.ranked.forEach((p, i) => {
    const y = 780 + i * 260;
    g.fillStyle = "#fff9f0";
    g.beginPath();
    g.roundRect ? g.roundRect(80, y, 920, 220, 36) : g.rect(80, y, 920, 220);
    g.fill();
    if (faces[i]) g.drawImage(faces[i], 100, y + 10, 165, 198);
    g.textAlign = "left";
    g.fillStyle = "#4e382e";
    g.font = `700 62px ${display}`;
    g.fillText(p.name, 290, y + 100);
    g.font = `500 38px ${display}`;
    g.fillText(p.title, 290, y + 165);
    g.textAlign = "right";
    g.font = `700 80px ${display}`;
    g.fillText(S.fmt(p.total), 950, y + 137);
    g.textAlign = "center";
  });

  g.fillStyle = "#4e382e";
  g.font = `500 42px ${display}`;
  g.fillText(`Biggest month: ${S.MONTHS[S.biggest]} (${S.fmt(S.monthTotals[S.biggest])})`, 540, 1650);
  return c;
};

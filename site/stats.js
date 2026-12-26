(function () {
  const data = window.BOBA;
  const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  const SHORT = MONTHS.map(m => m.slice(0, 3));
  const sum = a => a.reduce((x, y) => x + y, 0);
  const round = n => Math.round(n * 100) / 100;
  const fmt = n => String(round(n));

  const people = data.people.map(p => {
    const total = round(sum(p.months));
    const mean = total / 12;
    let run = 0;
    return Object.assign({}, p, {
      total,
      cumulative: p.months.map(v => (run = round(run + v))),
      best: p.months.indexOf(Math.max(...p.months)),
      min: Math.min(...p.months),
      max: Math.max(...p.months),
      h2: round(sum(p.months.slice(6))),
      spread: Math.sqrt(sum(p.months.map(v => (v - mean) ** 2)) / 12),
      won: [], shared: []
    });
  });

  const monthTotals = MONTHS.map((_, i) => round(sum(people.map(p => p.months[i]))));
  MONTHS.forEach((_, i) => {
    const top = Math.max(...people.map(p => p.months[i]));
    const winners = people.filter(p => p.months[i] === top);
    winners.forEach(p => (winners.length > 1 ? p.shared : p.won).push(i));
  });

  const ranked = [...people].sort((a, b) => b.total - a.total);
  const champion = ranked[0];
  const rest = ranked.slice(1);
  const steady = [...rest].sort((a, b) => a.spread - b.spread)[0];
  const topH2 = Math.max(...people.map(p => p.h2));

  people.forEach(p => {
    const months = n => n + (n === 1 ? " month" : " months");
    if (p === champion) {
      p.title = "The Champion";
      p.blurb = `The most bobas of anyone, with ${months(p.won.length)} won outright.`;
    } else if (p === steady) {
      p.title = "The Steady Sipper";
      p.blurb = p.min > 0
        ? `At least ${fmt(p.min)} every month and never more than ${fmt(p.max)}.`
        : `The most even pace of the chasers, never above ${fmt(p.max)} in a month.`;
    } else if (p.h2 === topH2) {
      p.title = "The Comeback";
      p.blurb = `${fmt(p.h2)} bobas from July to December, the most of anyone.`;
    } else {
      p.title = "The Wildcard";
      p.blurb = `Anywhere from ${fmt(p.min)} to ${fmt(p.max)} in a month. You never know.`;
    }
  });

  people.forEach(p => {
    p.average = round(p.total / 12);
    let run = 0;
    p.streak = 0;
    p.months.forEach(v => { run = v >= 3 ? run + 1 : 0; p.streak = Math.max(p.streak, run); });
    p.swing = { size: 0, from: 0, to: 0 };
    for (let i = 1; i < 12; i++) {
      const size = round(Math.abs(p.months[i] - p.months[i - 1]));
      if (size > p.swing.size) p.swing = { size, from: i - 1, to: i };
    }
  });

  const total = round(sum(monthTotals));
  const season = months => round(sum(months.map(i => monthTotals[i])));
  const summer = season([5, 6, 7]);
  const summerWins = summer > Math.max(season([11, 0, 1]), season([2, 3, 4]), season([8, 9, 10]));
  window.STATS = {
    MONTHS, SHORT, fmt, round, people, ranked, monthTotals, total, summer, summerWins,
    summerShare: Math.round((summer / total) * 100),
    perWeek: (total / (365 / 7)).toFixed(1),
    biggest: monthTotals.indexOf(Math.max(...monthTotals)),
    quietest: monthTotals.indexOf(Math.min(...monthTotals))
  };
})();

// One boba-cup character per person. Plain SVG attributes only, so the same
// drawing works on the page and inside the summary image.
window.mascot = function (person, { dressed = true } = {}) {
  const index = window.STATS.people.findIndex(p => p.id === person.id);
  const ink = "#4e382e";
  const line = (d, width = 3) => `<path d="${d}" fill="none" stroke="${ink}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const dot = (x, y, r, fill = ink) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
  const eye = x => dot(x, 66, 4.5) + dot(x + 1.5, 64.5, 1.5, "#fff");

  const faces = [
    eye(38) + eye(62) + line("M43 76Q50 83 57 76"),                              // bright eyes
    eye(38) + line("M57 66Q62 61 67 66") + line("M42 75Q50 86 58 75Z"),          // wink
    line("M33 68Q38 61 43 68") + line("M57 68Q62 61 67 68") + line("M45 77Q50 81 55 77") // content
  ];
  const accessories = {
    "The Champion": `<path d="M30 30L27 8L40 18L50 4L60 18L73 8L70 30Z" fill="#f5cf6a" stroke="${ink}" stroke-width="2.5" stroke-linejoin="round"/>`,
    "The Comeback": `<path d="M19 44Q50 38 81 44L80 52Q50 46 20 52Z" fill="#f08f86" stroke="${ink}" stroke-width="2.5" stroke-linejoin="round"/>`,
    "The Steady Sipper": line("M50 30V16") + `<path d="M50 18Q36 4 28 14Q36 26 50 18ZM50 18Q64 4 72 14Q64 26 50 18Z" fill="#a9cf8b" stroke="${ink}" stroke-width="2.5"/>`,
    "The Wildcard": `<path d="M38 30L50 4L62 30Z" fill="#8fc7e8" stroke="${ink}" stroke-width="2.5" stroke-linejoin="round"/>`
  };

  return `<svg xmlns="http://www.w3.org/2000/svg" class="mascot" viewBox="0 0 100 120" width="200" height="240" aria-hidden="true">
    <path d="M62 34L72 3" stroke="#efabb4" stroke-width="9" stroke-linecap="round"/>
    <path d="M17 40H83L76 109Q75 115 68 115H32Q25 115 24 109Z" fill="#fff9f0"/>
    <path d="M19 52H81L76 109Q75 115 68 115H32Q25 115 24 109Z" fill="${person.color}" fill-opacity="0.55"/>
    ${[[33, 106], [44, 108], [55, 106], [66, 108], [39, 98], [61, 98]].map(([x, y]) => dot(x, y, 4.6, "#6b4a3a")).join("")}
    ${line("M17 40H83L76 109Q75 115 68 115H32Q25 115 24 109Z")}
    <rect x="12" y="32" width="76" height="10" rx="5" fill="${ink}"/>
    ${faces[index % faces.length]}
    ${dot(29, 75, 4.5, "#f08f86")}${dot(71, 75, 4.5, "#f08f86")}
    ${dressed ? accessories[person.title] || "" : ""}
  </svg>`;
};

(() => {
  const patterns = [
    [[50, 50]],
    [[28, 28], [72, 72]],
    [[25, 25], [50, 50], [75, 75]],
    [[27, 27], [73, 27], [27, 73], [73, 73]],
    [[25, 25], [75, 25], [50, 50], [25, 75], [75, 75]],
    [[27, 23], [73, 23], [27, 50], [73, 50], [27, 77], [73, 77]]
  ];

  function starShape(gradientId, defineGradient) {
    const gradient = defineGradient ? `<defs><linearGradient id="${gradientId}" x2="1" y2="1"><stop stop-color="#fff8db"/><stop offset=".42" stop-color="#e5c58e"/><stop offset=".6" stop-color="#fff8d5"/><stop offset="1" stop-color="#9e7758"/></linearGradient></defs>` : '';
    return `<svg viewBox="0 0 100 100" fill="none">${gradient}<path d="m50 0 12 34L98 50 63 63 50 100 36 65 0 50l35-13Z" fill="url(#${gradientId})"/><path d="m50 0 1 49 47 1-47 1-1 49-1-49-49-1 49-1Z" fill="#fff9e3" opacity=".8"/></svg>`;
  }

  window.renderStellarDice = cube => {
    const prefix = cube.id;
    const goldId = `${prefix}-gold`;
    cube.innerHTML = patterns.map((dots, face) => {
      const nebulaId = `${prefix}-nebula-${face}`;
      const stars = Array.from({ length: 23 }, (_, star) =>
        `<circle cx="${(star * 31 + face * 13) % 140}" cy="${(star * 53 + face * 17) % 140}" r="${star % 6 === 0 ? 1.1 : .45}" fill="${star % 3 ? '#b8c3ef' : '#fff4d9'}" opacity="${star % 3 ? .65 : .9}"/>`
      ).join('');
      const galaxy = `<svg class="face-galaxy" viewBox="0 0 140 140" aria-hidden="true"><defs><radialGradient id="${nebulaId}"><stop stop-color="#aa77d4" stop-opacity=".6"/><stop offset="1" stop-color="#685bb4" stop-opacity="0"/></radialGradient></defs><ellipse cx="77" cy="70" rx="70" ry="24" transform="rotate(-35 70 70)" fill="url(#${nebulaId})"/>${stars}</svg>`;
      const corners = ['tl', 'tr', 'bl', 'br'].map((corner, index) =>
        `<span class="corner-star ${corner}" aria-hidden="true">${starShape(goldId, face === 0 && index === 0)}</span>`
      ).join('');
      const pips = dots.map(([x, y]) => `<i class="pip" style="left:${x}%;top:${y}%"></i>`).join('');
      const emblem = `<div class="compass-emblem" aria-hidden="true"><svg viewBox="0 0 100 100" fill="none"><circle cx="50" cy="50" r="36" stroke="#e4c892" stroke-opacity=".7" stroke-width=".6"/><ellipse cx="50" cy="50" rx="46" ry="15" transform="rotate(-38 50 50)" stroke="#d3c29f" stroke-opacity=".7" stroke-width=".7"/><path d="M50 3 60 39 94 50 61 61 50 97 39 61 6 50 39 39Z" fill="url(#${goldId})"/><path d="m50 3 1 46 43 1-43 1-1 46-1-46-43-1 43-1Z" fill="#fff7d6"/></svg></div>`;
      return `<div class="face" aria-label="${face + 1} 点">${galaxy}${face === 0 ? emblem : pips}${corners}</div>`;
    }).join('');
  };
})();

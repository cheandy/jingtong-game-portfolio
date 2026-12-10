// Handoff artwork uses the same card codes as the Demo.
(() => {
  const artworkStyles = {
    T01: 'normal O', T02: 'high G', T03: 'normal G', T04: 'normal G', T05: 'normal R',
    T06: 'normal R', T07: 'normal R', T08: 'high G', T09: 'rare X', T10: 'high X',
    T11: 'high G', T12: 'normal O', T13: 'normal G', T14: 'normal O', T15: 'normal O',
    T16: 'normal R', T17: 'normal X', T18: 'high O', T19: 'rare X', T20: 'rare O',
    T21: 'normal G', T22: 'high O', T23: 'high C', T24: 'normal C', T25: 'high R',
    T26: 'normal R', T27: 'normal R', T28: 'high O', T29: 'normal X', T30: 'normal X',
    T31: 'high R',
    G01: 'normal O', G02: 'normal G', G03: 'high O', G04: 'high O', G05: 'high C',
    G06: 'normal X', G07: 'normal C', G08: 'normal O', G09: 'normal G', G10: 'high O',
    G11: 'high G', G12: 'normal R', G13: 'normal C', G14: 'normal C', G15: 'normal X',
    G16: 'normal C', G17: 'high G', G18: 'normal C', G19: 'high X', G20: 'rare G',
    G21: 'rare C', G22: 'normal X', G23: 'high C', G24: 'normal C', G25: 'normal C',
    G26: 'rare C', G27: 'high C', G28: 'high O', G29: 'normal R', G30: 'normal C',
    G31: 'normal R', G32: 'normal R',
    A01: 'normal C', A02: 'normal R', A03: 'high R', A04: 'normal O', A05: 'normal C',
    A06: 'normal X', A07: 'normal C', A08: 'normal O', A09: 'normal O', A10: 'high G',
    A11: 'high X', A12: 'normal G', A13: 'high O', A14: 'rare G', A15: 'rare X',
    A16: 'normal R', A17: 'normal R', A18: 'rare R', A19: 'high C', A20: 'high C',
    A21: 'normal G', A22: 'high O', A23: 'high C', A24: 'normal C',
    S01: 'normal O', S02: 'normal O', S03: 'normal R', S04: 'normal X', S05: 'normal R',
    S06: 'normal O', S07: 'normal C', S08: 'high R', S09: 'normal G', S10: 'high G',
    S11: 'normal R', S12: 'high G', S13: 'normal G', S14: 'rare O', S15: 'high R',
    S16: 'high O', S17: 'high X', S18: 'high O', S19: 'normal C', S20: 'normal C',
    S21: 'normal G', S22: 'normal X', S23: 'normal G', S24: 'high X', S25: 'rare R',
    S26: 'rare O', S27: 'high X', S28: 'normal O', S29: 'rare O', S30: 'high R',
    S31: 'normal C', S32: 'normal G', S33: 'normal X', S34: 'normal C', S35: 'normal C',
    S36: 'normal R', S37: 'high X', S38: 'normal C',
    I01: 'normal R', I02: 'normal C', I03: 'normal G', I04: 'rare X', I05: 'high O',
    I06: 'normal C', I07: 'high G', I08: 'normal O',
    C01: 'high C',
  };
  const specials = { T01: 'rune', T31: 'lens', G28: 'wind', C01: 'ring' };
  const artworkRoot = 'assets/cards-v4/';
  // Keep the cache namespace and bump the artwork revision when faces change.
  const artworkVersion = '?v=portfolio-fast-1';
  const detailSizes = '(orientation: landscape) and (max-width: 1100px) and (max-height: 640px) and (pointer: coarse) and (any-hover: none) 196px, min(370px, 28vw)';
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const game = document.getElementById('game');
  const skipMotion = () => reducedMotion.matches || !!game.closest('.reduce-motion');

  function buildEffects(code, rank, family) {
    // Give each design repeatable particle positions without using gameplay randomness.
    let seed = parseInt(code, 36);
    const between = (min, max) => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return (min + (seed / 4294967296) * (max - min)).toFixed(2);
    };
    const repeat = (count, make) => Array.from({length: count}, make).join('');
    const themeParticles = {
      O: () => repeat(7, () => `<i style="--x:${between(4,96)}%;--t:${between(6,11)}s;--d:-${between(0,11)}s"></i>`),
      R: () => repeat(5, () => `<i style="--x:${between(8,92)}%;--y:${between(10,90)}%;--t:${between(5,9)}s;--d:-${between(0,9)}s"></i>`),
      C: () => repeat(6, () => `<i style="--x:${between(6,90)}%;--y:${between(6,88)}%;--h:${between(0,360)};--t:${between(2.6,5)}s;--d:-${between(0,5)}s"></i>`),
      G: () => repeat(6, () => `<i style="--x:${between(5,95)}%;--t:${between(4,8)}s;--d:-${between(0,8)}s"></i>`),
    };
    const rankParticles = repeat(rank === 'rare' ? 12 : rank === 'high' ? 4 : 0, () =>
      `<i style="--x:${between(0,100)}%;--t:${between(4,11)}s;--d:-${between(0,10)}s"></i>`);
    const theme = `<span class="card-fx card-fx-${family}" style="--fd:-${between(0,9)}s">${themeParticles[family]?.() || ''}</span>`;

    let special = '';
    if (specials[code] === 'wind') {
      const lines = repeat(6, () => `<i style="--y:${between(8,70)}%;--t:${between(2.6,4.4)}s;--d:-${between(0,4)}s"></i>`);
      special = `<span class="card-fx card-fx-wind">${lines}</span>`;
    }
    if (specials[code] === 'lens') special = '<span class="card-fx-lens"><i></i></span>';
    if (specials[code] === 'ring') special = '<span class="card-fx-ring"></span>';
    if (specials[code] === 'rune') {
      const rings = [
        { x: '50.5%', y: '25%', width: '20%', scale: .53, duration: 7, direction: 'normal' },
        { x: '46.5%', y: '33.5%', width: '27%', scale: .47, duration: 9.5, direction: 'reverse' },
        { x: '48.5%', y: '44.3%', width: '15%', scale: .24, duration: 5.5, direction: 'normal' },
      ];
      special = rings.map(ring =>
        `<span class="card-fx-rune" style="--x:${ring.x};--y:${ring.y};--diameter:${ring.width};--ellipse:${ring.scale}">
          <i style="--duration:${ring.duration}s;--direction:${ring.direction}"></i>
        </span>`).join('') + '<span class="card-fx-rune-tip"></span>';
    }

    return {
      scenery: `<span class="card-fx card-fx-rank">${rankParticles}</span>${theme}${special}`,
      phase: between(-6, 0),
    };
  }

  const effects = Object.fromEntries(Object.entries(artworkStyles).map(([code, style]) => {
    const [rank, family] = style.split(' ');
    return [code, { rank, ...buildEffects(code, rank, family) }];
  }));
  const previousCard = card;
  card = function(c, mode='', locked=false, quantity=state.owned[c.id]||0, libraryIndex=Infinity) {
    const original = previousCard(c,mode,locked,quantity);
    const artwork = c.code;
    const effect = effects[artwork];
    if (locked || !effect) return original;
    const opening = original.match(/^<(?:button|div)\b[^>]*>/);
    if (!opening) return original;

    const count = Math.max(0,Number(quantity)||0);
    const showcase = mode === 'showcase';
    const detail = mode === 'detail';
    const libraryGrid = mode === 'warehouse' || mode === 'dex';
    const thumb = libraryGrid || mode === 'preview' || mode === 'candidate' || showcase || mode === 'forum-gallery' || mode === 'loot';
    const loading = (libraryGrid && libraryIndex >= 12) || mode === 'candidate' ? 'lazy' : 'eager';
    const base = artworkRoot + artwork;
    const thumbUrl = base + '-thumb.webp' + artworkVersion;
    const standardUrl = base + '.webp' + artworkVersion;
    const webp = detail ? standardUrl + ' 420w, ' + base + '-detail.webp' + artworkVersion + ' 740w' : thumb ? thumbUrl : standardUrl;
    const fallback = base + '.jpg' + artworkVersion;
    const priority = mode === 'preview' || mode === 'loot' || (libraryGrid && libraryIndex < 6)
      ? ' fetchpriority="high"' : '';
    const alt = showcase ? '' : esc(c.name);
    const picture = detail
      ? `<img class="new-card-face card-face-low" src="${thumbUrl}" alt="" width="192" height="271" decoding="async" fetchpriority="high">
         <picture><source type="image/webp" data-srcset="${webp}" sizes="${detailSizes}"><img class="new-card-face card-face-detail" data-src="${fallback}" alt="${alt}" width="740" height="1046" draggable="false" decoding="async"></picture>`
      : `<picture><source type="image/webp" srcset="${webp}"><img class="new-card-face" src="${fallback}" alt="${alt}" width="928" height="1312" draggable="false" loading="${loading}" decoding="async"${priority}></picture>`;
    const face = `<span class="card-artwork-stage" style="--card-float-delay:${effect.phase}s">
        <span class="card-artwork-aura" aria-hidden="true"></span>
        <span class="card-artwork-motion">${picture}<span class="card-fx-art" aria-hidden="true" data-card-fx="${artwork}"></span></span>
      </span>`;
    const classes = `new-card-skin handoff-card handoff-${effect.rank}${specials[artwork] === 'lens' ? ' handoff-tracks-lens' : ''}`;
    const quantityHtml = count ? `<span class="stack-count" data-quantity="${count}" aria-label="${mode==='loot'?'本次获得':'拥有'} ${count} 张">×${count}</span>` : '';
    return opening[0].replace('class="card ', `class="card ${classes} `)
      + `<span class="new-card-placeholder" aria-hidden="true"><b>${esc(c.name)}</b><small>${esc(TYPES[c.type])}</small></span>`
      + face + (c.type===5 ? '<span class="card-meta"></span>' : '')
      + quantityHtml + (showcase ? '</div>' : '</button>');
  };

  const inView = new IntersectionObserver(entries => {
    for (const {target, isIntersecting} of entries) {
      target.classList.toggle('card-fx-visible', isIntersecting);
      if (!isIntersecting) continue;
      const layer = target.querySelector('[data-card-fx]');
      if (layer) {
        layer.innerHTML = effects[layer.dataset.cardFx].scenery;
        layer.removeAttribute('data-card-fx');
      }
    }
  });

  function requestDetailFace(renderedCard) {
    const image = renderedCard?.querySelector('.card-face-detail[data-src]');
    if (!image?.isConnected) return;
    const source = image.previousElementSibling;
    source.srcset = source.dataset.srcset;
    image.src = image.dataset.src;
    image.removeAttribute('data-src');
  }

  function showLoadedFace(image) {
    if (!image.complete || !image.naturalWidth) return;
    const renderedCard = image.closest('.new-card-skin');
    if (!renderedCard) return;
    renderedCard.classList.add('has-card-face');
    if (image.matches('.card-face-detail')) renderedCard.classList.add('has-detail-face');
    // Reuse the card-grid thumbnail and let it paint before fetching the large card face.
    if (image.matches('.card-face-low')) requestAnimationFrame(() => requestDetailFace(renderedCard));
    inView.observe(renderedCard);
  }
  document.addEventListener('load', event => {
    if (event.target.matches?.('.new-card-face')) showLoadedFace(event.target);
  }, true);
  document.addEventListener('error', event => {
    const image = event.target;
    if (!image.matches?.('.new-card-face')) return;
    const renderedCard = image.closest('.new-card-skin');
    if (image.matches('.card-face-low')) {
      requestDetailFace(renderedCard);
      return;
    }
    const preview = renderedCard?.querySelector('.card-face-low');
    if (!preview?.naturalWidth) renderedCard?.classList.remove('has-card-face');
    // Removing the failed WebP source makes the browser request the JPEG fallback.
    image.parentElement.querySelector('source')?.remove();
  }, true);

  new MutationObserver(records => {
    for (const record of records) {
      for (const node of record.addedNodes) {
        if (node.nodeType !== Node.ELEMENT_NODE || !node.isConnected) continue;
        if (node.matches('.new-card-face')) showLoadedFace(node);
        node.querySelectorAll('.new-card-face').forEach(showLoadedFace);
      }
      for (const node of record.removedNodes) {
        if (node.nodeType !== Node.ELEMENT_NODE || node.isConnected) continue;
        if (node.matches('.handoff-card.has-card-face')) inView.unobserve(node);
        node.querySelectorAll('.handoff-card.has-card-face').forEach(renderedCard => inView.unobserve(renderedCard));
      }
    }
  }).observe(game, {childList: true, subtree: true});

  // Keep the existing tilt on the outer card. Only the T31 spotlight handles input here.
  let activeCard, activeLens, latestPointer, pointerFrame = 0, touchId = null;
  function clearSpotlight() {
    cancelAnimationFrame(pointerFrame);
    pointerFrame = 0;
    activeLens?.classList.remove('card-fx-tracking');
    activeLens?.style.removeProperty('--card-lens-x');
    activeLens?.style.removeProperty('--card-lens-y');
    activeCard = activeLens = touchId = null;
  }
  function moveSpotlight(event) {
    if (skipMotion()) {
      clearSpotlight();
      return;
    }
    latestPointer = event;
    if (pointerFrame) return;
    pointerFrame = requestAnimationFrame(() => {
      pointerFrame = 0;
      if (!activeLens?.isConnected) return clearSpotlight();
      const box = activeLens.getBoundingClientRect();
      if (!box.width || !box.height) return;
      const percent = (offset, size) => Math.max(0, Math.min(100, offset / size * 100));
      activeLens.style.setProperty('--card-lens-x', percent(latestPointer.clientX - box.left, box.width) + '%');
      activeLens.style.setProperty('--card-lens-y', percent(latestPointer.clientY - box.top, box.height) + '%');
      activeLens.classList.add('card-fx-tracking');
    });
  }
  game.addEventListener('pointermove', event => {
    if (touchId !== null) {
      if (event.pointerId === touchId) moveSpotlight(event);
      return;
    }
    if (event.pointerType !== 'mouse' && event.pointerType !== 'pen') return;
    const hovered = event.target.closest('.handoff-tracks-lens');
    if (hovered !== activeCard) {
      clearSpotlight();
      activeLens = hovered?.querySelector('.card-fx-lens');
      if (!activeLens) return;
      activeCard = hovered;
    }
    if (activeLens) moveSpotlight(event);
  }, {passive: true});
  game.addEventListener('pointerdown', event => {
    if (event.pointerType !== 'touch' || touchId != null || skipMotion()) return;
    const frame = event.target.closest('.card-detail-frame');
    const lens = frame?.querySelector('.card-fx-lens');
    if (!lens) return;
    clearSpotlight();
    activeCard = lens.closest('.handoff-card');
    activeLens = lens;
    touchId = event.pointerId;
    moveSpotlight(event);
  }, {passive: true});
  game.addEventListener('pointerout', event => {
    if (touchId == null && activeCard && !activeCard.contains(event.relatedTarget)) clearSpotlight();
  }, {passive: true});
  for (const name of ['pointerup','pointercancel','lostpointercapture']) {
    game.addEventListener(name, event => {
      if (event.pointerId === touchId) clearSpotlight();
    }, {passive: true});
  }
  reducedMotion.addEventListener('change', clearSpotlight);

  // The main preview has already rendered by the time this script loads.
  if (typeof update === 'function' && document.getElementById('preview')) update();
})();

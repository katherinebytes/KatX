/* Shared by the popup, content script, and Node tests. No remote dependencies. */
(() => {
  const normalize = words => [...new Map((Array.isArray(words) ? words : [])
    .filter(word => typeof word === 'string')
    .map(word => word.trim().replace(/\s+/gu, ' ')).filter(Boolean)
    .map(word => [word.toLocaleLowerCase(), word])).values()];
  const escape = value => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  function compile(words) {
    const normalized = normalize(words).sort((a, b) => b.length - a.length);
    if (!normalized.length) return null;
    return new RegExp(`(?<![\\p{L}\\p{N}\\p{M}_])(?:${normalized.map(word => escape(word).replace(/ /g, '\\s+')).join('|')})(?![\\p{L}\\p{N}\\p{M}_])`, 'giu');
  }
  function background(element) {
    // Composite translucent ancestor backgrounds over the browser's default canvas.
    let rgb = [0, 0, 0], opacity = 0;
    for (let node = element; node && opacity < .999; node = node.parentElement) {
      const parts = getComputedStyle(node).backgroundColor.match(/[\d.]+/g);
      if (!parts || parts.length < 3) continue;
      const alpha = parts.length > 3 ? Number(parts[3]) : 1;
      const contribution = alpha * (1 - opacity);
      for (let i = 0; i < 3; i++) rgb[i] += Number(parts[i]) * contribution;
      opacity += contribution;
    }
    const fallback = matchMedia('(prefers-color-scheme: dark)').matches && getComputedStyle(document.documentElement).colorScheme.includes('dark') ? 0 : 255;
    rgb = rgb.map(value => Math.round(value + fallback * (1 - opacity)));
    return `rgb(${rgb.join(' ')})`;
  }
  function randomizeParticles(element) {
    for (let i = 1; i <= 6; i++) {
      element.style.setProperty(`--veil-x${i}`, `${Math.floor(Math.random() * 12)}px`);
      element.style.setProperty(`--veil-y${i}`, `${Math.floor(Math.random() * 12)}px`);
    }
    element.style.setProperty('--veil-phase', `${-Math.random() * 8}s`);
  }
  globalThis.VeilMatcher = { normalize, compile, background, randomizeParticles };
})();

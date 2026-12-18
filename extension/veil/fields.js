/* Disabled/read-only fields paint their values outside the text-node DOM. */
(() => {
  const selector = 'input:disabled, input[readonly], textarea:disabled, textarea[readonly]';
  const types = new Set(['text', 'search', 'email', 'url', 'tel']);
  let matcher = null;
  let host;
  let shadow;
  const entries = new Map();
  const revealed = new WeakMap();
  function mount() {
    if (host?.isConnected) return;
    for (const field of entries.keys()) remove(field);
    host = document.createElement('div');
    host.dataset.veilUi = '';
    host.style.cssText = 'all:initial!important;position:fixed!important;inset:0!important;pointer-events:none!important;z-index:2147483646!important;';
    shadow = host.attachShadow({ mode: 'closed' });
    const style = document.createElement('style');
    style.textContent = `
      .field {position:absolute;box-sizing:border-box;overflow:hidden;pointer-events:none; background:transparent;}
      .text {display:block;min-height:100%;}
      .cover {border-radius:5px;box-decoration-break:clone;-webkit-box-decoration-break:clone;
        background-color: color-mix(in srgb, var(--veil-surface, #eaf0e6) 82%, var(--veil-particle-color, currentColor));
  background-image: radial-gradient(circle at var(--veil-x1, 1px) var(--veil-y1, 2px), rgba(255,255,255,.85) 0 .45px, transparent .9px),
    radial-gradient(circle at var(--veil-x2, 4px) var(--veil-y2, 5px), color-mix(in srgb, var(--veil-particle-color, currentColor) 80%, transparent) 0 .45px, transparent .9px),
    radial-gradient(circle at var(--veil-x3, 3px) var(--veil-y3, 1px), rgba(255,255,255,.85) 0 .35px, transparent .8px),
    radial-gradient(circle at var(--veil-x4, 7px) var(--veil-y4, 4px), color-mix(in srgb, var(--veil-particle-color, currentColor) 80%, transparent) 0 .4px, transparent .85px),
    radial-gradient(circle at var(--veil-x5, 5px) var(--veil-y5, 7px), rgba(255,255,255,.85) 0 .5px, transparent 1px),
    radial-gradient(circle at var(--veil-x6, 2px) var(--veil-y6, 6px), color-mix(in srgb, var(--veil-particle-color, currentColor) 80%, transparent) 0 .35px, transparent .8px);
  background-size: 13px 17px, 19px 15px, 23px 19px, 27px 23px, 31px 27px, 37px 29px;
  background-position: 0 0, 0 0, 0 0, 0 0, 0 0, 0 0;
  box-shadow: inset 0 0 0 1px color-mix(in srgb, currentColor 25%, transparent), inset 0 1px 4px color-mix(in srgb, currentColor 25%, transparent);
  animation: veil-drift-8f24 8s linear infinite;
  transition: box-shadow 180ms ease;animation-delay:var(--veil-phase, 0s);cursor:pointer;pointer-events:auto;user-select:none;}
      .cover > span {color:transparent; -webkit-text-fill-color:transparent; text-shadow:none;}
      .cover:hover {box-shadow:inset 0 0 0 1px color-mix(in srgb, currentColor 25%, transparent), inset 0 0 9px color-mix(in srgb, currentColor 25%, transparent);}
      .cover:focus-visible {outline:2px solid currentColor;outline-offset:1px;}
@keyframes veil-drift-8f24 {
  from { background-position: 0 0, 0 0, 0 0, 0 0, 0 0, 0 0; }
  to { background-position: 13px -17px, -19px 15px, 23px 19px, -27px -23px, 31px -27px, -37px 29px; }
}
      @media(prefers-reduced-motion:reduce){.cover{animation:none;transition:none}}
    `;
    shadow.append(style);
    document.documentElement.append(host);
  }
  function remove(field) {
    entries.get(field)?.box.remove();
    entries.delete(field);
    field.removeAttribute('data-veil-field');
  }
  function update() {
    if (!matcher) { for (const field of entries.keys()) remove(field); return; }
    mount();
    const candidates = new Set(document.querySelectorAll(selector));
    for (const field of entries.keys()) if (!candidates.has(field) || !field.isConnected) remove(field);
    for (const field of candidates) {
      if (field.tagName === 'INPUT' && !types.has(field.type)) { remove(field); continue; }
      const value = field.value;
      matcher.lastIndex = 0;
      const matches = [...value.matchAll(matcher)];
      const rect = field.getBoundingClientRect();
      const css = getComputedStyle(field);
      if (!matches.length || revealed.get(field) === value || !rect.width || !rect.height || css.visibility !== 'visible' || !field.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) {
        remove(field); continue;
      }
      let entry = entries.get(field);
      if (entry && entry.value !== value) { remove(field); entry = null; }
      if (!entry) {
        const box = document.createElement('div'); box.className = 'field';
        const text = document.createElement('div'); text.className = 'text'; box.append(text);
        let offset = 0;
        for (const match of matches) {
          text.append(value.slice(offset, match.index));
          const cover = document.createElement('span'); cover.className = 'cover';
          VeilMatcher.randomizeParticles(cover);
          cover.setAttribute('role', 'button'); cover.tabIndex = 0;
          cover.setAttribute('aria-label', 'Hidden field text. Activate to reveal.');
          const inner = document.createElement('span'); inner.setAttribute('aria-hidden', 'true'); inner.textContent = match[0];
          cover.append(inner); text.append(cover); offset = match.index + match[0].length;
          const reveal = event => {
            if (event.type === 'keydown' && !['Enter', ' '].includes(event.key)) return;
            event.preventDefault(); event.stopPropagation();
            revealed.set(field, value); remove(field);
          };
          cover.addEventListener('click', reveal); cover.addEventListener('keydown', reveal);
        }
        text.append(value.slice(offset));
        shadow.append(box); entry = { box, text, value }; entries.set(field, entry);
        field.setAttribute('data-veil-field', '');
      }
      const { box, text } = entry;
      text.style.color = css.color;
      text.style.setProperty('--veil-surface', VeilMatcher.background(field));
      // Keep the original border/background; mirror just the text inside the field.
      for (const key of ['fontFamily','fontSize','fontWeight','fontStyle','fontStretch','fontVariant','letterSpacing','wordSpacing','textAlign','textTransform','direction','textIndent','tabSize']) text.style[key] = css[key];
      const single = field.tagName === 'INPUT';
      const xScale = rect.width / (field.offsetWidth || rect.width);
      const yScale = rect.height / (field.offsetHeight || rect.height);
      Object.assign(box.style, { left: `${rect.left}px`, top: `${rect.top}px`, width: `${field.offsetWidth}px`, height: `${field.offsetHeight}px`, transformOrigin:'top left', transform:`scale(${xScale},${yScale})`, borderStyle:'solid', borderColor:'transparent', borderWidth:css.borderWidth, padding:css.padding, borderRadius:css.borderRadius });
      text.style.whiteSpace = single || field.wrap === 'off' ? 'pre' : 'pre-wrap';
      text.style.overflowWrap = single ? 'normal' : 'break-word';
      text.style.lineHeight = single ? `${field.clientHeight - parseFloat(css.paddingTop) - parseFloat(css.paddingBottom)}px` : css.lineHeight;
      text.style.transform = `translate(${-field.scrollLeft}px, ${-field.scrollTop}px)`;
      // Clip to scroll containers, so a cover never spills onto another panel.
      let left = Math.max(0, rect.left), top = Math.max(0, rect.top);
      let right = Math.min(innerWidth, rect.right), bottom = Math.min(innerHeight, rect.bottom);
      for (let ancestor = field.parentElement; ancestor; ancestor = ancestor.parentElement) {
        const a = getComputedStyle(ancestor), r = ancestor.getBoundingClientRect();
        if (/(auto|scroll|hidden|clip)/.test(a.overflowX)) { left = Math.max(left, r.left); right = Math.min(right, r.right); }
        if (/(auto|scroll|hidden|clip)/.test(a.overflowY)) { top = Math.max(top, r.top); bottom = Math.min(bottom, r.bottom); }
      }
      box.style.clipPath = `inset(${Math.max(0,top-rect.top)/yScale}px ${Math.max(0,rect.right-right)/xScale}px ${Math.max(0,rect.bottom-bottom)/yScale}px ${Math.max(0,left-rect.left)/xScale}px)`;
    }
  }
  let scheduled = false;
  function schedule() {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(() => { scheduled = false; update(); });
  }
  let revision = 0;
  function configure(settings = {}) {
    for (const field of entries.keys()) remove(field);
    for (const field of document.querySelectorAll(selector)) revealed.delete(field);
    matcher = settings.enabled === false ? null : VeilMatcher.compile(settings.words);
    schedule();
  }
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'local' && changes.settings) { revision++; configure(changes.settings.newValue); }
  });
  const initial = revision;
  chrome.storage.local.get('settings').then(({ settings }) => { if (initial === revision) configure(settings); }).catch(console.warn);
  addEventListener('scroll', schedule, true);
  addEventListener('resize', schedule);
  document.addEventListener('input', schedule, true);
  document.addEventListener('change', schedule, true);
  new MutationObserver(records => {
    if (records.some(record => record.target !== host && !(record.target === document.documentElement && [...record.addedNodes].every(node => node === host) && !record.removedNodes.length))) schedule();
  }).observe(document.documentElement, { subtree: true, childList: true, attributes: true, attributeFilter: ['value','disabled','readonly','class','style','hidden'] });
  // .value assignments do not emit DOM mutations or input events.
  setInterval(() => { if (!document.hidden && matcher) schedule(); }, 250);
})();

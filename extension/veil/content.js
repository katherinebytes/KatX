(() => {
  'use strict';
  const TOKEN = '[data-veil-token]';
  const SKIP = 'script,style,noscript,textarea,input,select,option,code,pre,kbd,samp,svg,math,canvas,[contenteditable]:not([contenteditable="false"]),[role="textbox"],[data-veil-token],[data-veil-ui]';
  const BLOCK = /^(ADDRESS|ARTICLE|ASIDE|BLOCKQUOTE|BODY|BR|DD|DIV|DL|DT|FIELDSET|FIGCAPTION|FIGURE|FOOTER|FORM|H[1-6]|HEADER|HR|LI|MAIN|NAV|OL|P|SECTION|TABLE|TBODY|TD|TH|THEAD|TR|UL)$/;
  let matcher = null;
  let pending = new Set();
  let scheduled = false;
  const groups = new WeakMap();
  const originals = new WeakMap();
  const options = { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['contenteditable', 'role', 'class', 'style'] };
  const observer = new MutationObserver(records => {
    for (const record of records) {
      const element = record.target.nodeType === Node.TEXT_NODE ? record.target.parentElement : record.target;
      // Reprocess the nearest paragraph, including words split across inline elements.
      queue(container(element));
    }
  });
  function container(element) {
    if (!element) return document.body;
    while (element.parentElement && !BLOCK.test(element.tagName)) element = element.parentElement;
    return element;
  }
  function queue(root) {
    if (!root || !root.isConnected) return;
    pending.add(root);
    if (!scheduled) {
      scheduled = true;
      // A bounded delay also runs in background tabs; no scan on scroll or resize.
      setTimeout(flush, 30);
    }
  }
  function flush() {
    scheduled = false;
    const roots = [...pending].filter(root => root.isConnected);
    pending.clear();
    observer.disconnect();
    try {
      for (const root of roots) {
        if (!roots.some(other => other !== root && other.contains(root))) scan(root);
      }
    } finally { observer.observe(document.documentElement, options); }
  }
  function unwrap(root) {
    const parents = new Set();
    for (const span of root.querySelectorAll(TOKEN)) {
      parents.add(span.parentNode);
      span.replaceWith(document.createTextNode(span.textContent));
    }
    for (const parent of parents) parent.normalize();
  }
  function createCover(text, surface) {
    const span = document.createElement('span');
    VeilMatcher.randomizeParticles(span);
    span.style.setProperty('--veil-surface', surface);
    span.dataset.veilToken = '';
    span.dataset.veilHidden = '';
    span.setAttribute('role', 'button');
    span.setAttribute('tabindex', '0');
    span.setAttribute('aria-label', 'Hidden word. Activate to reveal.');
    const inner = document.createElement('span');
    inner.setAttribute('aria-hidden', 'true');
    inner.textContent = text;
    span.append(inner);
    originals.set(span, text);
    return span;
  }
  function scan(root) {
    if (!matcher) return;
    if (root.closest(SKIP)) { unwrap(root); return; }
    let pieces = [];
    function finish() {
      if (!pieces.length) return;
      matcher.lastIndex = 0;
      const matches = [...pieces.map(piece => piece.text).join('').matchAll(matcher)].map(match => ({
        start: match.index, end: match.index + match[0].length, parts: [],
      }));
      let offset = 0;
      for (const { node, text, covered } of pieces) {
        const start = offset;
        offset += text.length;
        const relevant = text.length ? matches.filter(match => match.start < offset && match.end > start) : [];
        if (!relevant.length) {
          if (covered) node.replaceWith(document.createTextNode(text));
          continue;
        }
        const surface = VeilMatcher.background(node.parentElement);
        const [first] = relevant;
        // Preserve the element and its running animation if the same text is still covered.
        if (covered && node.hasAttribute('data-veil-hidden') && text === originals.get(node) &&
            node.childNodes.length === 1 && node.firstChild.nodeName === 'SPAN' &&
            relevant.length === 1 && first.start <= start && first.end >= offset) {
          if (node.style.getPropertyValue('--veil-surface') !== surface) node.style.setProperty('--veil-surface', surface);
          first.parts.push(node);
          continue;
        }
        const fragment = document.createDocumentFragment();
        let cursor = 0;
        for (const match of relevant) {
          const from = Math.max(0, match.start - start);
          const to = Math.min(text.length, match.end - start);
          if (from > cursor) fragment.append(text.slice(cursor, from));
          const span = createCover(text.slice(from, to), surface);
          fragment.append(span);
          match.parts.push(span);
          cursor = to;
        }
        if (cursor < text.length) fragment.append(text.slice(cursor));
        node.replaceWith(fragment);
      }
      for (const { parts } of matches) for (const span of parts) groups.set(span, parts);
      pieces = [];
    }
    function visit(node) {
      if (node.nodeType === Node.TEXT_NODE) {
        if (node.length) pieces.push({ node, text: node.data, covered: false });
        return;
      }
      if (node.nodeType !== Node.ELEMENT_NODE) return;
      if (node.matches(TOKEN)) {
        const text = node.textContent;
        if (!node.hasAttribute('data-veil-hidden') && text === originals.get(node)) finish();
        else pieces.push({ node, text, covered: true });
        return;
      }
      if (node.matches(SKIP)) { finish(); unwrap(node); return; }
      // Framework UIs use spans with block/flex display for separate labels.
      // Never concatenate visually separate labels into one artificial word.
      const display = getComputedStyle(node).display;
      const boundary = BLOCK.test(node.tagName) || node.tagName === 'BUTTON' ||
        (display !== 'inline' && display !== 'contents' && display !== 'none');
      if (boundary) finish();
      for (const child of [...node.childNodes]) visit(child);
      if (boundary) finish();
    }
    visit(root);
    finish();
  }
  function reveal(event) {
    if (event.type === 'keydown' && !['Enter', ' '].includes(event.key)) return;
    const span = event.target.closest?.(`${TOKEN}[data-veil-hidden]`);
    if (!span) return;
    // First click reveals even inside a link; a later click can follow the link.
    event.preventDefault();
    event.stopImmediatePropagation();
    for (const part of groups.get(span) || [span]) {
      delete part.dataset.veilHidden;
      part.removeAttribute('role');
      part.removeAttribute('tabindex');
      part.removeAttribute('aria-label');
      part.firstElementChild?.removeAttribute('aria-hidden');
    }
  }
  // Stop button/link pointer-down handlers from opening menus before the reveal click.
  for (const type of ['pointerdown', 'mousedown']) document.addEventListener(type, event => {
    if (!event.target.closest?.(`${TOKEN}[data-veil-hidden]`)) return;
    event.preventDefault();
    event.stopImmediatePropagation();
  }, true);
  document.addEventListener('click', reveal, true);
  document.addEventListener('keydown', reveal, true);
  function configure(settings) {
    observer.disconnect();
    unwrap(document);
    matcher = settings.enabled === false ? null : VeilMatcher.compile(settings.words);
    pending.clear();
    observer.observe(document.documentElement, options);
    queue(document.body);
  }
  let version = 0;
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'local' && changes.settings) { version++; configure(changes.settings.newValue || {}); }
  });
  const initialVersion = version;
  chrome.storage.local.get('settings').then(({ settings }) => {
    if (version === initialVersion) configure(settings || {});
  }).catch(error => console.warn('Veil could not load settings.', error));
})();

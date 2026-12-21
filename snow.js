const mountPortfolio = (() => {
const copies = {"https://k8i.xyz":{"html":"\n  \u003cdiv class=\"sheet\">\n    \u003cheader class=\"intro\">\n      \u003ch1 id=\"site-title\">k8i\u003cspan class=\"domain-dot\">.\u003c/span>x\u003cspan class=\"domain-y\">y\u003c/span>z\u003c/h1>\n      \u003cfigure class=\"winter\">\n        \u003ccanvas id=\"winter-scene\" width=\"264\" height=\"144\">\u003c/canvas>\n      \u003c/figure>\n    \u003c/header>\n    \n\n    \u003cmain>\n      \u003csection class=\"projects\">\n        \u003ch2 id=\"projects-title\">Projects\u003c/h2>\n        \u003cul class=\"project-list\">\n          \u003cli>\n            \u003ch3>\u003ca>App Unfucker \u003cspan>↗\u003c/span>\u003c/a>\u003c/h3>\n            \u003cp>Fix Mac apps and executables that won’t open.\u003c/p>\n            \u003cspan>macOS\u003c/span>\n          \u003c/li>\n          \u003cli>\n            \u003ch3>\u003ca>Cas \u003cspan>↗\u003c/span>\u003c/a>\u003c/h3>\n            \u003cp>CasTrack, Polycas and Ren’cas for the fx-CG50.\u003c/p>\n            \u003cspan>Casio\u003c/span>\n          \u003c/li>\n          \u003cli>\n            \u003ch3>\u003ca>DarkBurn \u003cspan>↗\u003c/span>\u003c/a>\u003c/h3>\n            \u003cp>Draw and simulate jobs for ZING CO₂ lasers.\u003c/p>\n            \u003cspan>Desktop\u003c/span>\n          \u003c/li>\n          \u003cli>\n            \u003ch3>\u003ca>Dimmer \u003cspan>↗\u003c/span>\u003c/a>\u003c/h3>\n            \u003cp>Keep one screen bright and dim the others.\u003c/p>\n            \u003cspan>macOS\u003c/span>\n          \u003c/li>\n          \u003cli>\n            \u003ch3>Game asset tools\u003c/h3>\n            \u003cp>Extract assets from game files.\u003c/p>\n            \u003cspan>Utilities\u003c/span>\n          \u003c/li>\n          \u003cli>\n            \u003ch3>\u003ca>KatX \u003cspan>↗\u003c/span>\u003c/a>\u003c/h3>\n            \u003cp>Group tabs by site, hide spoilers and pick new tab wallpapers.\u003c/p>\n            \u003cspan>Chrome\u003c/span>\n          \u003c/li>\n          \u003cli>\n            \u003ch3>\u003ca>SchoolDeck \u003cspan>↗\u003c/span>\u003c/a>\u003c/h3>\n            \u003cp>Keep your school timetable handy.\u003c/p>\n            \u003cspan>iOS / Android / Mac\u003c/span>\n          \u003c/li>\n          \u003cli>\n            \u003ch3>\u003ca>Strikeline \u003cspan>↗\u003c/span>\u003c/a>\u003c/h3>\n            \u003cp>Vehicle combat with friends or bots.\u003c/p>\n            \u003cspan>Browser game\u003c/span>\n          \u003c/li>\n        \u003c/ul>\n      \u003c/section>\n    \u003c/main>\n\n    \u003cfooter class=\"contact\">\n      \u003ch2 id=\"contact-title\">Contact\u003c/h2>\n      \u003cul class=\"contact-list\">\n        \u003cli>\u003ca class=\"contact-primary\">X\u003c/a>\u003c/li>\n        \u003cli>\u003ca>GitHub\u003c/a>\u003c/li>\n        \u003cli>\u003ca>Discord\u003c/a>\u003c/li>\n        \u003cli>\u003ca>Signal\u003c/a>\u003c/li>\n        \u003cli>\u003ca>Email\u003c/a>\u003c/li>\n      \u003c/ul>\n    \u003c/footer>\n  \u003c/div>\n","css":"*, *::before, *::after { box-sizing: border-box; }\n\n\n\nh1, h2, h3, p, figure, ul { margin: 0; }\n\n.sheet {\n  width: min(100% - 112px, 1248px);\n  margin-inline: auto;\n}\n\n.domain-dot { color: var(--accent); }\n.domain-y { margin-inline-start: -.065em; }\n\n.project-list li > span {\n  color: var(--muted);\n  font: .8125rem/1.4 var(--notes);\n}\n\n.intro {\n  display: grid;\n  grid-template-columns: minmax(0, 1fr) 45%;\n  align-items: center;\n  gap: 28px;\n  padding-block: clamp(36px, 5.5vw, 80px) 36px;\n  border-bottom: 1px solid var(--ink);\n}\n\nh1 {\n  margin-left: -.055em;\n  font: 700 clamp(4rem, 10.1vw, 10rem)/.86 var(--display);\n  letter-spacing: -.078em;\n  transform: translateY(.015em);\n}\n\n.winter {\n  overflow: hidden;\n  background: var(--art);\n  aspect-ratio: 11 / 6;\n}\n\n.winter canvas {\n  display: block;\n  width: 100%;\n  height: 100%;\n  image-rendering: pixelated;\n}\n\n.projects, .contact {\n  display: grid;\n  grid-template-columns: 20% minmax(0, 1fr);\n  align-items: first baseline;\n}\n\nh2 {\n  font: 600 1.75rem/1.2 var(--plex-mono);\n}\n\n.project-list, .contact-list {\n  padding: 0;\n  list-style: none;\n}\n\n.project-list li {\n  display: grid;\n  grid-template-columns: minmax(176px, 1fr) minmax(0, 2fr) minmax(96px, auto);\n  align-items: baseline;\n  column-gap: 20px;\n  min-height: 56px;\n  padding-block: 15px 14px;\n  border-bottom: 1px solid var(--rule);\n}\n\n.project-list li:last-child { border-bottom: 0; }\n\nh3 {\n  font: 600 1.25rem/1.25 var(--plex-mono);\n}\n\n.project-list p {\n  color: var(--muted);\n  font-family: var(--plex-mono);\n}\n.project-list li > span { text-align: right; }\n\n.contact {\n  border-top: 1px solid var(--ink);\n  padding-block: 20px 32px;\n}\n\n.contact-list {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: baseline;\n  gap: 8px clamp(8px, 2vw, 24px);\n  font: 700 1.125rem/1.25 var(--display);\n}\n\n.contact-list a {\n  display: block;\n  inline-size: 118px;\n  padding: 8px 12px 7px;\n  color: inherit;\n  text-align: center;\n  text-decoration: none;\n}\n\n.contact-list a:is(.contact-primary, :hover, :focus-visible) {\n  background: var(--accent);\n  color: var(--on-accent);\n}\n\n.contact-list a:focus-visible {\n  outline: 2px solid var(--accent);\n  outline-offset: 2px;\n}\n\n@media (width > 720px) {\n  :is(.projects, .contact) > h2 {\n    position: relative;\n    inset-block-start: 3px;\n  }\n}\n\n@media (max-width: 1060px) {\n  .sheet { width: calc(100% - 64px); }\n  .projects, .contact { grid-template-columns: max(144px, 16%) minmax(0, 1fr); }\n  .project-list li {\n    grid-template-columns: minmax(136px, 1fr) minmax(0, 2fr) minmax(80px, auto);\n    column-gap: 12px;\n  }\n}\n\n@media (max-width: 720px) {\n  .sheet { width: calc(100% - 36px); }\n  .intro { grid-template-columns: minmax(0, 1fr); gap: 24px; padding-block: 32px 20px; }\n  h1 { font-size: clamp(3.375rem, 15vw, 6.5rem); }\n  .projects, .contact { grid-template-columns: minmax(0, 1fr); }\n  .projects h2 { margin-block: 16px 12px; }\n  .project-list li {\n    grid-template-columns: minmax(0, 1fr) auto;\n    row-gap: 4px;\n    padding-block: 12px;\n  }\n  .project-list li > span { grid-column: 2; grid-row: 1; }\n  .project-list p { grid-column: 1 / -1; }\n  .contact { gap: 12px; }\n}\n\n.project-list h3 a {\n  color: var(--accent);\n  text-decoration: none;\n  text-underline-offset: .18em;\n}\n.project-list h3 a span { font: 1rem var(--plex-mono); }\n.project-list h3 a:is(:hover,:focus-visible) { text-decoration: underline; }\n.project-list h3 a:focus-visible { outline: 2px solid; outline-offset: 3px; }\n\n@media (width > 720px) { .winter { align-self: start } }"}}
const marker = "#k8i-from="
const rules = {"https://k8i.xyz":"{\"prefetch\":[{\"urls\":[\"https://k8i.xyz/#k8i-from=katx.k8i.xyz\"],\"eagerness\":\"immediate\"}]}"}
const allowLinkPrefetch = true
// The build supplies one rule per connected site. Never speculate on arbitrary
// links, downloads or app endpoints. All pointer samples stay in this document.
function warmLinks(destination, handoff) {
  const links = [...document.links].filter(destination)
  // WebKit can recognise the rule format but reject all cross-origin
  // prefetches. Use connection hints alone without resource prefetch support.
  const canPrefetch = document.createElement('link').relList.supports('prefetch')
  const native = canPrefetch && HTMLScriptElement.supports?.('speculationrules')
  const coarse = matchMedia('(pointer: coarse)')
  const connected = new Map(), fetched = new Map()
  let timer, candidate, since, samples = [], lastConnect = -Infinity
  let scrollY = window.scrollY, scrollTime = 0, scrollSpeed = 0, scrollWarmed = false

  function allowed() {
    const network = navigator.connection
    return !document.hidden && navigator.onLine && !network?.saveData &&
      !/(^|-)2g$/.test(network?.effectiveType)
  }

  function connect(link, explicit = false) {
    const origin = destination(link)
    if (!origin || !allowed() || connected.has(origin)) return
    // Crossing several rows in one motion should not open a socket to each host.
    const now = performance.now()
    if (!explicit && now - lastConnect < 350) return
    lastConnect = now
    const node = document.createElement('link')
    node.rel = 'preconnect'
    node.href = origin + '/'
    document.head.append(node)
    connected.set(origin, node)
  }

  function prefetch(link) {
    const origin = destination(link)
    if (!origin || !allowed() || !canPrefetch || (!native && !allowLinkPrefetch)) return
    // Limit guesses while someone scans the list. A sustained change of mind
    // can replace a stale prediction without fetching the entire portfolio.
    const now = performance.now()
    const fragment = handoff()
    // On CSP-restricted projects only the unscrolled rule has a build-time
    // hash. A scrolled return can still use the preconnected socket.
    if (native && !allowLinkPrefetch && fragment.includes('&y=')) return
    const existing = fetched.get(origin)
    if (existing) {
      if (existing.fragment === fragment && now - existing.time < 30000) return
      existing.node.remove()
      fetched.delete(origin)
    }
    const oldest = fetched.keys().next().value
    if (fetched.size >= 2) {
      if (now - fetched.get(oldest).time < 10000) return
      fetched.get(oldest).node.remove()
      fetched.delete(oldest)
    }
    let node
    if (native) {
      node = document.createElement('script')
      node.type = 'speculationrules'
      const rule = JSON.parse(rules[origin])
      rule.prefetch[0].urls[0] = origin + '/' + fragment
      node.textContent = JSON.stringify(rule)
    } else {
      node = document.createElement('link')
      node.rel = 'prefetch'
      node.href = origin + '/'
      node.fetchPriority = 'low'
    }
    document.head.append(node)
    fetched.set(origin, { node, fragment, time: now })
  }

  function reset() {
    clearTimeout(timer)
    samples = []
    candidate = null
  }

  function dwell(link, delay) {
    clearTimeout(timer)
    connect(link)
    if (allowed()) timer = setTimeout(() => prefetch(link), delay)
  }

  // Fit velocity in CSS pixels/ms over the last 85ms. Use time instead of a
  // fixed event count so fast mice and trackpads share the same lookahead.
  function aim(event) {
    if (event.pointerType !== 'mouse' || event.buttons || !allowed()) return
    const { clientX:x, clientY:y } = event
    const t = performance.now()
    const last = samples.at(-1)
    if (last && t - last.t < 6) return
    if (last && t - last.t > 85) {
      samples = []
      candidate = null
    }
    samples = samples.filter(p => t - p.t <= 85)
    samples.push({x,y,t})
    if (samples.length < 2) return

    const mean = samples.reduce((sum,p) => sum + p.t, 0) / samples.length
    let xx = 0, yy = 0, tt = 0
    for (const p of samples) {
      const dt = p.t - mean
      xx += (p.x - x) * dt
      yy += (p.y - y) * dt
      tt += dt * dt
    }
    const vx = xx / tt, vy = yy / tt, speed = Math.hypot(vx,vy)
    if (speed <= .12) { candidate = null; return }
    let target, bounds, distance
    for (const link of links) {
      const r = link.getBoundingClientRect()
      const dx = (r.left + r.right) / 2 - x, dy = (r.top + r.bottom) / 2 - y
      const d = Math.hypot(dx,dy)
      if (d >= 250) continue
      const eta = (dx * vx + dy * vy) / (speed * speed)
      if (eta <= 0 || eta >= 160 || Math.abs(dx - eta * vx) >= r.width / 2 ||
          Math.abs(dy - eta * vy) >= r.height / 2) continue
      if (target) { candidate = null; return }
      target = link
      bounds = r
      distance = d
    }
    if (!target) { candidate = null; return }
    if (distance < 96 + bounds.width / 2) connect(target)
    if (candidate !== target) {
      candidate = target
      since = t
      return
    }
    if (x >= bounds.left && x <= bounds.right && y >= bounds.top && y <= bounds.bottom) return
    if (samples.length < 5 || t - since < 28 || distance / speed > 120 || fetched.has(target.origin)) return
    const mid = samples[Math.floor(samples.length / 2)]
    const velocity = (a,b) => Math.hypot(b.x - a.x, b.y - a.y) / (b.t - a.t)
    // Only spend bandwidth when the pointer brakes on its way to one link.
    if (velocity(mid, samples.at(-1)) <= .85 * velocity(samples[0], mid)) {
      connect(target)
      prefetch(target)
    }
  }

  document.addEventListener('pointermove', aim, { passive:true })
  document.addEventListener('pointerdown', () => {
    reset()
    scrollWarmed = false
  }, { capture:true, passive:true })
  for (const link of links) {
    link.addEventListener('pointerenter', event => {
      if (event.pointerType === 'mouse' && !event.buttons) dwell(link, 90)
    })
    link.addEventListener('pointerdown', event => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return
      connect(link, true)
      if (event.pointerType !== 'mouse') dwell(link, 40)
    }, { passive:true })
    link.addEventListener('focus', () => { if (link.matches(':focus-visible')) dwell(link, 90) })
    for (const type of ['pointerleave', 'pointercancel', 'blur']) {
      link.addEventListener(type, () => clearTimeout(timer))
    }
  }

  // A slowing touch scroll can justify one connection, never an HTML fetch.
  window.addEventListener('scroll', event => {
    reset()
    if (!coarse.matches || scrollWarmed || !allowed()) return
    const dt = event.timeStamp - scrollTime, dy = window.scrollY - scrollY
    const speed = dy / Math.max(dt, 1)
    if (dt < 100 && speed * scrollSpeed > 0 && Math.abs(speed) < .8 * Math.abs(scrollSpeed)) {
      const center = innerHeight / 2
      let nearest, limit = Math.min(96, center / 3)
      for (const link of links) {
        const r = link.getBoundingClientRect()
        const gap = (r.top + r.bottom) / 2 - center
        if (gap * dy > 0 && Math.abs(gap) < limit) {
          nearest = link
          limit = Math.abs(gap)
        }
      }
      if (nearest) { connect(nearest); scrollWarmed = true }
    }
    scrollY = window.scrollY
    scrollTime = event.timeStamp
    scrollSpeed = speed
  }, { passive:true })

  window.addEventListener('blur', reset)
  window.addEventListener('pagehide', reset)
  document.addEventListener('visibilitychange', reset)
  window.addEventListener('pageshow', event => {
    if (!event.persisted) return
    for (const {node} of fetched.values()) node.remove()
    for (const node of connected.values()) node.remove()
    fetched.clear()
    connected.clear()
    lastConnect = -Infinity
    scrollWarmed = false
    scrollSpeed = 0
  })
}

// The build supplies just the connected scenes, keyed by their HTTPS origins.
function startPortfolio(home, scene, scenes) {
  const root = document.documentElement
  const dark = matchMedia('(prefers-color-scheme: dark)')
  const still = matchMedia('(prefers-reduced-motion: reduce)')
  const mobile = matchMedia('(max-width: 720px)')
  const here = location.origin
  let canvas, view, current, prepared
  let frame, last = -Infinity, arrival, departedTo, pending

  // A shared clock keeps the car and snow moving across document boundaries.
  function draw(now) {
    const time = still.matches ? 0 : (performance.timeOrigin + now) / 1000
    if (!current) {
      prepared.previous.draw(time)
      return
    }
    current.draw(time)
    if (!arrival) return
    const t = arrival.elapsed / arrival.ms
    if (t >= 1) {
      finish()
      return
    }
    // Crossfade one opaque page over the other. The paper never shows through
    // both layers, and the canvas and text advance on the same visible frames.
    if (arrival.layer) {
      const blend = Math.min(1, arrival.elapsed / (arrival.soft ? 170 : 180))
      arrival.layer.style.opacity = 1 - blend * blend * (3 - 2 * blend)
    }
    const { previous, buffer } = arrival
    previous?.draw(time)
    if (arrival.soft) return
    // The staggered rows already ease the start and end. Keep their speed
    // constant even when the frame rate changes during the sweep.
    const { width, height } = canvas
    for (let y = 0; y < height; y += 4) {
      const edge = (y / 4 * 71) % 11 - 5
      const revealed = 4 * Math.floor((width / 4 + 12) * t - 6 + edge)
      const w = Math.min(width, width - revealed)
      const x = here === home ? 0 : width - w
      if (w > 0) view.drawImage(buffer, x, y, w, 4, x, y, w, 4)
    }
  }

  function tick(now) {
    // A slow first paint or a stalled tab must not consume the whole sweep.
    if (arrival) {
      const delta = Math.min(40, Math.max(0, now - (arrival.last ?? now)))
      arrival.elapsed += delta
      arrival.last = now
    }
    const fps = current?.fps ?? prepared?.previous.fps
    if (arrival || !fps || now - last >= 1000 / fps) {
      draw(now)
      last = now
    }
    frame = requestAnimationFrame(tick)
  }

  function finish() {
    arrival?.layer?.remove()
    arrival = null
    delete root.dataset.arrival
  }

  function resume() {
    cancelAnimationFrame(frame)
    if ((!current && !prepared) || document.hidden) return
    last = performance.now()
    draw(last)
    if (!still.matches) frame = requestAnimationFrame(tick)
  }

  function outgoing(origin) {
    const layer = document.createElement('div')
    layer.className = 'previous-page'
    layer.inert = true
    layer.setAttribute('aria-hidden', 'true')
    const shadow = layer.attachShadow({ mode: 'closed' })
    const copy = copies[origin]
    const style = document.createElement('style')
    style.textContent = copy.css
    shadow.innerHTML = copy.html
    shadow.prepend(style)
    const buffer = shadow.querySelector('#winter-scene')
    const previous = scenes[origin](buffer, dark)
    root.append(layer)
    // Keep the copy at the scroll position where the link was clicked.
    if (fromY) layer.scrollTop = fromY
    if (fromY || window.scrollY) layer.classList.add('scrolled')
    return { previous, buffer, layer }
  }

  // Chrome can display the cached destination before pageshow. Never replace
  // it with the page we just left. Sweep from chunky to fine pixels instead.
  function restoredScene() {
    const buffer = canvas.cloneNode(false)
    const blocks = document.createElement('canvas')
    blocks.width = canvas.width / 4
    blocks.height = canvas.height / 4
    const small = blocks.getContext('2d')
    const large = buffer.getContext('2d')
    small.imageSmoothingQuality = 'high'
    large.imageSmoothingEnabled = false
    const previous = {
      draw() {
        small.drawImage(canvas, 0, 0, blocks.width, blocks.height)
        large.drawImage(blocks, 0, 0, canvas.width, canvas.height)
      }
    }
    return { previous, buffer }
  }

  function enter(origin, restored = false) {
    finish()
    pending = null
    if (!still.matches && origin !== here && Object.hasOwn(scenes, origin)) {
      if (document.hidden) {
        pending = { origin, restored }
        return
      }
      const soft = mobile.matches
      const transition = restored ? (soft ? {} : restoredScene()) : prepared || outgoing(origin)
      arrival = { origin, elapsed: 0, ms: soft ? 170 : 260, soft, restored, ...transition }
      root.dataset.arrival = soft ? 'soft' : 'pixel'
    }
    resume()
  }

  // Restoring a page from the back/forward cache can send media events just
  // after pageshow. Repaint both sides without cancelling a fresh sweep.
  dark.addEventListener('change', () => {
    current?.repaint()
    prepared?.previous.repaint()
    arrival?.previous?.repaint?.()
    resume()
  })
  mobile.addEventListener('change', () => {
    const mode = mobile.matches ? 'soft' : 'pixel'
    if (arrival && root.dataset.arrival !== mode) enter(arrival.origin, arrival.restored)
  })
  still.addEventListener('change', () => {
    if (still.matches) {
      pending = null
      finish()
    }
    resume()
  })
  document.addEventListener('visibilitychange', () => {
    // Pause a visible transition in place. Replaying it when the tab is
    // focused would put the old layout back over the new one.
    if (document.hidden && arrival) arrival.last = null
    if (!document.hidden && pending) enter(pending.origin, pending.restored)
    else resume()
  })
  window.addEventListener('pagehide', () => { pending = null; cancelAnimationFrame(frame); finish() })
  window.addEventListener('pageshow', event => {
    if (event.persisted) enter(departedTo || source, true)
  })

  const navigation = performance.getEntriesByType('navigation')[0]
  // Keep the handoff within this navigation, even with referrers disabled.
  // Only accept a known scene. Strip the fragment without adding a history entry.
  const [sourceHash, offset] = location.hash.split('&y=')
  const from = Object.keys(scenes).find(origin => sourceHash === marker + new URL(origin).hostname)
  const fromY = from ? (/^\d{1,6}$/.test(offset) ? Number(offset) : 0) : history.state?.portfolioY || 0
  if (from) {
    try {
      history.replaceState({ ...history.state, portfolioFrom: from, portfolioY: fromY }, '', location.pathname + location.search)
    } catch { /* History may be unavailable in a sandboxed preview. */ }
  }
  const referrer = document.referrer && new URL(document.referrer).origin
  const source = navigation?.type === 'back_forward'
    ? history.state?.portfolioTo || history.state?.portfolioFrom || from || referrer
    : from || referrer
  const initial = navigation?.type === 'reload' ? null : source

  // Some engines paint as soon as the body starts streaming, even with
  // rel=expect. Put the complete outgoing viewport in place in the head.
  // The end-of-body script starts the clock once all the rows are present.
  for (const face of document.fonts) face.load().catch(() => {})
  if (!still.matches && !document.hidden && initial !== here && Object.hasOwn(scenes, initial)) {
    prepared = outgoing(initial)
    resume()
    // If the response is cut short, leave any links that arrived usable.
    document.addEventListener('DOMContentLoaded', () => {
      if (!prepared) return
      cancelAnimationFrame(frame)
      prepared.layer.remove()
      prepared = null
    }, { once: true })
  }

  function destination(anchor) {
    return anchor && !anchor.hasAttribute('download') && !anchor.target &&
      anchor.origin !== here && Object.hasOwn(scenes, anchor.origin) &&
      anchor.href === anchor.origin + '/' ? anchor.origin : null
  }

  // Fragments are discarded on arrival. Use exactly the same URL for
  // speculation and the click, including the scroll offset.
  function handoff() {
    const y = Math.round(window.scrollY)
    return marker + location.hostname + (y > 0 ? '&y=' + y : '')
  }

  // Never delay navigation or override browser link handling.
  document.addEventListener('click', event => {
    if (event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    const anchor = event.target.closest('a[href]')
    departedTo = destination(anchor)
    if (departedTo) {
      const href = anchor.getAttribute('href')
      anchor.hash = handoff()
      setTimeout(() => anchor.setAttribute('href', href), 0)
    }
    if (departedTo || history.state?.portfolioTo) {
      try {
        history.replaceState({ ...history.state, portfolioTo: departedTo }, '')
      } catch { /* History may be unavailable in a sandboxed preview. */ }
    }
  })

  document.addEventListener('DOMContentLoaded', () => warmLinks(destination, handoff), { once: true })

  return function mount() {
    canvas = document.querySelector('#winter-scene')
    view = canvas.getContext('2d')
    current = scene(canvas, dark)
    if (still.matches || document.hidden) prepared?.layer.remove()
    enter(initial)
    prepared = null
  }
}

// Project illustrations use the same six inks as the homepage, plus a
// deeper foreground tone. Coordinates are pixels on the 264 × 144 canvas.
function winter(canvas, dark, seed, paint) {
  const { width, height } = canvas
  const view = canvas.getContext('2d')
  const sheet = () => {
    const layer = document.createElement('canvas')
    layer.width = width
    layer.height = height
    return layer
  }
  const back = sheet()
  let front, animate, ink

  function randomSource(n) {
    return () => {
      n = (Math.imul(1664525, n) + 1013904223) >>> 0
      return n / 4294967296
    }
  }

  function rect(color, x, y, w = 1, h = 1) {
    ink.fillStyle = color
    ink.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h))
  }

  // Fill one scanline at a time for crisp edges even on shallow slopes.
  function shape(color, ...points) {
    const ys = points.filter((_, i) => i % 2)
    const lower = Math.max(...ys)
    for (let y = Math.min(...ys); y < lower; y++) {
      const xs = []
      for (let i = 0, j = points.length - 2; i < points.length; j = i, i += 2) {
        const a = points[i + 1], b = points[j + 1]
        if ((a > y) !== (b > y)) {
          xs.push(Math.round(points[i] + (points[j] - points[i]) * (y - a) / (b - a)))
        }
      }
      xs.sort((a, b) => a - b)
      for (let i = 0; i < xs.length; i += 2) rect(color, xs[i], y, xs[i + 1] - xs[i])
    }
  }

  function line(color, x, y, endX, endY) {
    const length = Math.max(Math.abs(endX - x), Math.abs(endY - y))
    for (let i = 0; i <= length; i++) {
      const t = i / (length || 1)
      rect(color, x + (endX - x) * t, y + (endY - y) * t)
    }
  }

  function disc(color, x, y, radius) {
    for (let i = -radius; i <= radius; i++) {
      const r = Math.floor(Math.sqrt(radius * radius - i * i))
      rect(color, x - r, y + i, r * 2 + 1)
    }
  }

  function repaint() {
    const random = randomSource(seed)
    const [deep, sky, shade, rock, rose, snow, light] = dark.matches
      ? ['#210e18', '#35121b', '#572733', '#7f4850', '#b27375', '#edb2a2', '#ffddc1']
      : ['#2c101a', '#461922', '#6e333e', '#99535d', '#c68484', '#f0b8a9', '#ffdfbf']
    ink = back.getContext('2d')
    rect(sky, 0, 0, width, height)
    for (let y = 0; y < 110; y += 2) {
      for (let x = y / 2 % 2; x < width; x += 2) {
        if (random() < .03 + (y / 116) ** 3) rect(shade, x, y)
      }
    }

    function pine(x, base, h, color = sky, ice = rose) {
      const top = base - h
      rect(color, x, top, 1, h)
      for (let i = 2; i < h - 1; i++) {
        const span = i * .17 + (i % 4) * .65
        const left = Math.floor(span + random() - .65)
        const right = Math.floor(span + random() - .65)
        rect(color, x - left, top + i, left + right + 1)
        if (i % 4 === 2 && left > 1) rect(ice, x - left, top + i, Math.ceil(left * .7))
      }
    }

    function grain(top, bottom, count) {
      for (let i = 0; i < count; i++) {
        ink.globalAlpha = .12 + random() * .22
        rect(random() < .5 ? light : shade, random() * width, top + random() * (bottom - top), random() < .12 ? 3 : 1)
      }
      ink.globalAlpha = 1
    }

    // Cache occluding scenery separately from the distant landscape.
    function foreground() {
      front ??= sheet()
      ink = front.getContext('2d')
      ink.clearRect(0, 0, width, height)
    }

    animate = paint({ deep, sky, shade, rock, rose, snow, light,
      rect, shape, line, disc, pine, grain, random, foreground })
  }

  const random = randomSource(44)
  const flakes = Array.from({ length: 92 }, () => ({
    x: random() * width, y: random() * height, speed: 2 + random() * 8,
    phase: random() * 6, opacity: .25 + random() * .68, size: random() < .13 ? 2 : 1
  }))
  function draw(time) {
    view.drawImage(back, 0, 0)
    ink = view
    animate?.outside?.(time)
    view.fillStyle = '#fff2df'
    for (const f of flakes) {
      const drift = Math.sin(time * .46 + f.phase) * 3 - time * f.speed * .27
      const x = ((f.x + drift) % width + width) % width
      view.globalAlpha = f.opacity
      view.fillRect(Math.floor(x), Math.floor((f.y + time * f.speed) % height), f.size, f.size)
    }
    view.globalAlpha = 1
    if (front) view.drawImage(front, 0, 0)
    animate?.inside?.(time)
  }
  repaint()
  return { draw, repaint, fps: 24 }
}

return startPortfolio("https://k8i.xyz", function createScene(canvas, dark) {
  return winter(canvas, dark, 217, ({
    deep, sky, shade, rock, rose, snow, light, rect, shape, line, disc, grain, random, foreground
  }) => {
    // The far bank of rooftops falls away towards the river.
    disc(snow, 83, 43, 12)
    rect(sky, 63, 49, 25)
    rect(sky, 90, 46, 15)
    shape(shade, 0,57, 27,60, 55,69, 97,74, 148,65, 176,62, 225,53, 264,51, 264,144, 0,144)
    for (let x = 0; x < 264; x += 6) {
      const y = Math.round(77 - Math.abs(x - 86) * .13 + random() * 6)
      rect(rock, x, y, 6, 30)
      rect(rose, x, y, 6)
      if (random() < .52) rect(snow, x + 1, y + 3)
    }
    rect(rock, 131, 55, 9, 29)
    shape(rock, 129,56, 133,50, 135,33, 138,50, 142,56)
    rect(rose, 132, 56, 8)
    rect(snow, 133, 59, 1, 3)
    rect(snow, 136, 59, 1, 3)
    grain(71, 104, 380)

    function house(x, y, w, h, wall, roof) {
      const g = x + h
      rect(wall, x, y + h, w, 64)
      shape(wall, x,y+h, g,y, g+h,y+h)
      shape(roof, g,y, x+w-h,y, x+w+1,y+h, g+h,y+h)
      line(roof, x-1,y+h, g,y-1)
      rect(sky, g+h, y+h, w-h*2+1, 2)
      rect(rose, g+h, y+h-1, w-h*2)
      rect(random() < .5 ? rose : light, g-1, y+h-3, 2, 3)
      for (let i = 3; i < w-2; i += 6) {
        for (let j = 4; j < 30; j += 9) {
          rect(random() < .34 ? snow : shade, x+i, y+h+j, 2, 4)
        }
      }
      rect(wall, x+w-h-5, y-5, 4, 8)
      rect(roof, x+w-h-6, y-6, 6)
    }
    for (const [x,y,w,h] of [[-8,60,40,8],[33,72,32,7],[67,83,25,6],[92,77,33,7],
      [124,79,24,6],[148,70,32,6],[176,66,43,9],[217,64,51,10]]) {
      house(x,y,w,h,shade,rose)
    }
    for (const [x,y,w,h] of [[-11,73,55,15],[44,91,47,11],[90,103,35,9],
      [124,94,47,11],[169,83,53,11],[221,79,49,12]]) {
      house(x,y,w,h,sky,snow)
    }
    rect(sky, 31, 50, 1, 30)
    line(sky, 22,55, 41,51)
    for (let i = 0; i < 4; i++) line(sky, 24+i*5,52-i, 24+i*5,57-i)
    shape(deep, 0,92, 27,120, 64,123, 83,144, 0,144)
    line(light, 0,92, 27,119)
    shape(deep, 264,103, 241,120, 235,139, 264,139)
    foreground()
    rect(deep, 0, 126, 264, 18)
    rect(rock, 0, 126, 264, 2)
    rect(shade, 0, 130, 264, 1)

    // A seated cat in profile. Keep the tips of its ears and the bridge
    // of its nose clear of the roofs. One edge picks up the moonlight.
    shape(deep, 161,127, 163,121, 169,119, 168,106, 162,92, 161,80,
      165,71, 155,67, 154,63, 151,61, 155,57, 155,50, 159,46,
      157,33, 168,42, 174,42, 185,32, 184,52, 186,58, 182,69,
      192,82, 201,99, 204,112, 202,124, 197,128)
    shape(shade, 178,45, 182,38, 182,49)
    line(rose, 157,34, 159,46)
    line(rose, 159,46, 155,50)
    line(rose, 151,61, 155,57)
    line(rock, 155,63, 144,61)
    line(rock, 156,64, 146,66)
    rect(light, 159, 54, 3)
    rect(snow, 159, 55)
    line(rock, 165,71, 161,80)
    line(rock, 161,80, 162,92)
    line(shade, 162,92, 168,106)
    line(shade, 177,120, 177,111)
    line(shade, 177,111, 182,105)
    shape(deep, 186,121, 214,121, 223,117, 225,112, 224,106, 220,104, 216,105,
      214,103, 215,99, 220,97, 226,98, 231,103, 233,111, 231,119, 225,125, 215,129, 190,129)
  })
}, {
"https://k8i.xyz": function createScene(canvas, dark) {
  const context = canvas.getContext("2d");
  const { width, height } = canvas;
  const landscape = document.createElement("canvas");
  landscape.width = width;
  landscape.height = height;
  const ink = landscape.getContext("2d");


  function seededRandom(seed) {
    return () => {
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
  }

  function silhouette(color, points) {
    ink.fillStyle = color;
    ink.beginPath();
    ink.moveTo(...points[0]);
    for (const point of points.slice(1)) ink.lineTo(...point);
    ink.closePath();
    ink.fill();
  }

  function pine(x, ground, size, color, snowColor) {
    const tip = ground - size;
    ink.fillStyle = color;
    ink.fillRect(x, tip, 1, size + 1);
    for (let row = 2; row < size - 1; row++) {
      const branch = Math.floor(row / 4);
      const depth = row % 4;
      const reach = Math.max(0, Math.floor(branch * .75 + depth * .72));
      ink.fillStyle = color;
      ink.fillRect(x - reach, tip + row, reach * 2 + 1, 1);
      if (depth === 1 && reach > 1) {
        ink.fillStyle = snowColor;
        ink.fillRect(x - reach, tip + row, reach, 1);
      }
    }
  }

  function drawLandscape() {
    const random = seededRandom(103);
    const colors = dark.matches
      ? ["#35121b", "#572733", "#7f4850", "#b27375", "#edb2a2", "#ffddc1"]
      : ["#461922", "#6e333e", "#99535d", "#c68484", "#f0b8a9", "#ffdfbf"];
    const [sky, shadow, rock, ridge, snow, frost] = colors;

    ink.fillStyle = sky;
    ink.fillRect(0, 0, width, height);
    for (let y = 0; y < 104; y += 2) {
      for (let x = (y / 2) % 2; x < width; x += 2) {
        if (random() < .035 + (y / 117) ** 3 * .85) {
          ink.fillStyle = shadow;
          ink.fillRect(x, y, 1, 1);
        }
      }
    }

    // The ridge and its exposed faces share vertices, like layers of a small print.
    silhouette(rock, [[0, 101], [25, 92], [40, 78], [48, 78], [64, 65], [82, 76],
      [96, 76], [118, 62], [131, 55], [151, 35], [161, 30], [172, 43], [178, 43],
      [191, 61], [205, 65], [219, 75], [233, 76], [264, 93], [264, 144], [0, 144]]);
    silhouette(snow, [[69, 98], [99, 80], [118, 62], [131, 55], [151, 35], [161, 30],
      [158, 43], [149, 51], [153, 54], [147, 61], [134, 64], [121, 76], [125, 78],
      [108, 84], [97, 95]]);
    silhouette(ridge, [[162, 33], [172, 43], [178, 43], [191, 61], [205, 65],
      [219, 75], [204, 72], [187, 68], [176, 55], [168, 56], [162, 49]]);
    silhouette(ridge, [[24, 93], [47, 79], [64, 65], [82, 76], [90, 78], [72, 78],
      [64, 72], [60, 80], [48, 82]]);
    silhouette(frost, [[119, 67], [151, 35], [161, 30], [155, 39], [140, 50], [132, 60]]);
    silhouette(shadow, [[0, 111], [36, 101], [62, 103], [93, 99], [130, 89], [158, 90],
      [184, 96], [218, 93], [246, 80], [264, 77], [264, 144], [0, 144]]);
    silhouette(ridge, [[0, 124], [29, 119], [59, 123], [94, 116], [117, 106], [154, 102],
      [181, 106], [220, 110], [264, 100], [264, 144], [0, 144]]);
    silhouette(snow, [[0, 132], [46, 128], [72, 132], [97, 129], [134, 118], [160, 119],
      [183, 128], [223, 125], [264, 112], [264, 144], [0, 144]]);
    silhouette(frost, [[0, 139], [44, 137], [83, 140], [135, 126], [158, 126], [192, 138],
      [232, 136], [264, 129], [264, 144], [0, 144]]);

    for (let index = 0; index < 1600; index++) {
      const x = Math.floor(random() * width);
      const y = Math.floor(78 + random() * (height - 78));
      ink.fillStyle = random() > .48 ? frost : shadow;
      ink.globalAlpha = .12 + random() * .24;
      ink.fillRect(x, y, random() > .9 ? 3 : 1, 1);
    }
    ink.globalAlpha = 1;

    for (let x = 4; x < 98; x += 3 + Math.floor(random() * 5)) {
      const ground = Math.round(119 - x * .13 + random() * 4);
      pine(x, ground, 4 + Math.round(random() * 7), shadow, ridge);
    }

    const foreground = [[11, 140, 28], [23, 132, 22], [31, 136, 13], [43, 128, 16],
      [208, 136, 13], [219, 135, 18], [232, 132, 26], [242, 128, 31], [254, 135, 42]];
    for (const [x, ground, size] of foreground) pine(x, ground, size, sky, snow);
  }

  const random = seededRandom(44);
  const flakes = Array.from({ length: 95 }, () => ({
    x: random() * width,
    y: random() * height,
    speed: 2 + random() * 8,
    phase: random() * 6,
    opacity: .25 + random() * .68,
    size: random() < .13 ? 2 : 1
  }));

  function drawSnow(time) {
    context.drawImage(landscape, 0, 0);
    context.fillStyle = "#fff2df";

    for (const flake of flakes) {
      const drift = Math.sin(time * .46 + flake.phase) * 3 - time * flake.speed * .27;
      const x = ((flake.x + drift) % width + width) % width;
      const y = (flake.y + time * flake.speed) % height;
      context.globalAlpha = flake.opacity;
      context.fillRect(Math.floor(x), Math.floor(y), flake.size, flake.size);
    }

    context.globalAlpha = 1;
  }

  drawLandscape();
  return { draw: drawSnow, repaint: drawLandscape };
}
})
})()
mountPortfolio()

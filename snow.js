function mountPortfolio() {
// The build supplies just the connected scenes, keyed by their HTTPS origins.
function startPortfolio(home, scene, scenes) {
  const root = document.documentElement
  const dark = matchMedia('(prefers-color-scheme: dark)')
  const still = matchMedia('(prefers-reduced-motion: reduce)')
  const mobile = matchMedia('(max-width: 720px)')
  const canvas = document.querySelector('#winter-scene')
  const view = canvas.getContext('2d')
  const here = location.origin
  const current = scene(canvas, dark, true)
  let frame, last = -Infinity, arrival, departedTo, pending

  // A shared clock keeps the car and snow moving across document boundaries.
  function draw(now) {
    const time = still.matches ? 0 : (performance.timeOrigin + now) / 1000
    current.draw(time)
    if (!arrival) return
    const t = arrival.elapsed / arrival.ms
    if (t >= 1) {
      finish()
      return
    }
    if (!arrival.previous) return
    const { previous, buffer } = arrival
    previous.draw(time)
    const p = t * t * (3 - 2 * t)
    const { width, height } = canvas
    for (let y = 0; y < height; y += 4) {
      const edge = (y / 4 * 71) % 11 - 5
      const revealed = 4 * Math.floor((width / 4 + 12) * p - 6 + edge)
      const w = Math.min(width, width - revealed)
      const x = here === home ? 0 : width - w
      if (w > 0) view.drawImage(buffer, x, y, w, 4, x, y, w, 4)
    }
  }

  function tick(now) {
    // A slow first paint or a stalled tab must not consume the whole sweep.
    if (arrival) {
      arrival.elapsed += Math.min(40, Math.max(0, now - (arrival.last ?? now)))
      arrival.last = now
    }
    if (arrival || !current.fps || now - last >= 1000 / current.fps) {
      draw(now)
      last = now
    }
    frame = requestAnimationFrame(tick)
  }

  function finish() {
    arrival = null
    delete root.dataset.arrival
  }

  function resume() {
    cancelAnimationFrame(frame)
    if (document.hidden) return
    last = performance.now()
    draw(last)
    if (!still.matches) frame = requestAnimationFrame(tick)
  }

  function enter(origin) {
    finish()
    pending = null
    if (!still.matches && origin !== here && Object.hasOwn(scenes, origin)) {
      if (document.hidden) {
        pending = origin
        return
      }
      if (mobile.matches) {
        arrival = { origin, elapsed: 0, ms: 170 }
        root.dataset.arrival = 'soft'
      } else {
        const buffer = canvas.cloneNode(false)
        const previous = scenes[origin](buffer, dark, false)
        arrival = { origin, elapsed: 0, ms: 260, buffer, previous }
        root.dataset.arrival = 'pixel'
      }
    }
    resume()
  }

  // Restoring a page from the back/forward cache can send media events just
  // after pageshow. Repaint both sides without cancelling a fresh sweep.
  dark.addEventListener('change', () => {
    current.repaint()
    arrival?.previous?.repaint()
    resume()
  })
  mobile.addEventListener('change', () => {
    const mode = mobile.matches ? 'soft' : 'pixel'
    if (arrival && root.dataset.arrival !== mode) enter(arrival.origin)
  })
  still.addEventListener('change', () => {
    if (still.matches) {
      pending = null
      finish()
    }
    resume()
  })
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && arrival) {
      pending = arrival.origin
      finish()
    }
    if (!document.hidden && pending) enter(pending)
    else resume()
  })
  window.addEventListener('pagehide', () => { pending = null; cancelAnimationFrame(frame); finish() })
  window.addEventListener('pageshow', event => {
    if (event.persisted) enter(departedTo || source)
  })

  const navigation = performance.getEntriesByType('navigation')[0]
  // Keep the handoff within this navigation, even with referrers disabled.
  // Only accept a known scene. Strip the fragment without adding a history entry.
  const marker = '#k8i-from='
  const from = Object.keys(scenes).find(origin => location.hash === marker + new URL(origin).hostname)
  if (from) {
    try {
      history.replaceState({ ...history.state, portfolioFrom: from }, '', location.pathname + location.search)
    } catch { /* History may be unavailable in a sandboxed preview. */ }
  }
  const referrer = document.referrer && new URL(document.referrer).origin
  const source = navigation?.type === 'back_forward'
    ? history.state?.portfolioTo || history.state?.portfolioFrom || from || referrer
    : from || referrer
  enter(navigation?.type === 'reload' ? null : source)

  function destination(anchor) {
    return anchor && !anchor.hasAttribute('download') && !anchor.target &&
      anchor.origin !== here && Object.hasOwn(scenes, anchor.origin) &&
      anchor.href === anchor.origin + '/' ? anchor.origin : null
  }

  // Never delay navigation or override browser link handling.
  document.addEventListener('click', event => {
    if (event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    const anchor = event.target.closest('a[href]')
    departedTo = destination(anchor)
    if (departedTo) {
      const href = anchor.getAttribute('href')
      anchor.hash = marker + location.hostname
      setTimeout(() => anchor.setAttribute('href', href), 0)
    }
    if (departedTo || history.state?.portfolioTo) {
      try {
        history.replaceState({ ...history.state, portfolioTo: departedTo }, '')
      } catch { /* History may be unavailable in a sandboxed preview. */ }
    }
  })

  function warmLinks() {
    const links = [...document.links].filter(destination)
    const warmed = new Set(), prefetched = new Set()
    let lastX, lastY, hoverTimer
    function hint(origin, rel) {
      const network = navigator.connection
      if (!origin || document.hidden || !navigator.onLine || network?.saveData ||
          /(^|-)2g$/.test(network?.effectiveType)) return
      const sent = rel === 'preconnect' ? warmed : prefetched
      if (sent.has(origin)) return
      sent.add(origin)
      const link = document.createElement('link')
      link.rel = rel
      link.href = origin + '/'
      if (rel === 'prefetch') link.fetchPriority = 'low'
      document.head.append(link)
    }

    // Only the nearest approaching project gets a connection. Reading across a
    // row shouldn't fetch every site the cursor passes.
    document.addEventListener('pointermove', ({ clientX: x, clientY: y, pointerType }) => {
      if (pointerType !== 'mouse') return
      let nearest, limit = 96
      for (const link of links) {
        const rect = link.getBoundingClientRect()
        const distance = (px, py) => Math.hypot(
          Math.max(rect.left - px, 0, px - rect.right),
          Math.max(rect.top - py, 0, py - rect.bottom))
        const d = distance(x, y)
        if (d < limit && d < distance(lastX, lastY)) {
          nearest = link
          limit = d
        }
      }
      lastX = x
      lastY = y
      if (nearest) hint(nearest.origin, 'preconnect')
    }, { passive: true })

    for (const link of links) {
      const connect = () => hint(link.origin, 'preconnect')
      const intent = () => {
        connect()
        // The home document is normally already cached on the return trip.
        if (here !== home) return
        clearTimeout(hoverTimer)
        hoverTimer = setTimeout(() => hint(link.origin, 'prefetch'), 90)
      }
      link.addEventListener('pointerenter', event => { if (event.pointerType === 'mouse') intent() })
      link.addEventListener('pointerleave', () => clearTimeout(hoverTimer))
      link.addEventListener('focus', intent)
      link.addEventListener('blur', () => clearTimeout(hoverTimer))
      link.addEventListener('pointerdown', connect, { passive: true })
    }
    window.addEventListener('pagehide', () => clearTimeout(hoverTimer))
  }
  document.addEventListener('DOMContentLoaded', warmLinks, { once: true })
}

startPortfolio("https://k8i.xyz", function createScene(canvas, dark) {
  const {width, height} = canvas
  const view = canvas.getContext('2d')
  const backdrop = document.createElement('canvas')
  backdrop.width = width
  backdrop.height = height
  const art = backdrop.getContext('2d')

  function random(seed) {
    return () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
      return seed / 4294967296
    }
  }

  function box(x, y, w, h, color) {
    art.fillStyle = color
    art.fillRect(Math.floor(x), Math.floor(y), Math.floor(w), Math.floor(h))
  }

  function disc(cx, cy, r, color) {
    for (let y = -r; y <= r; y++) {
      const dx = Math.floor(Math.sqrt(r*r - y*y))
      box(cx - dx, cy + y, dx * 2 + 1, 1, color)
    }
  }

  function windowScene() {
    const rand = random(72)
    const night = dark.matches
    const ink = night ? '#161323' : '#371c30'
    const roof = night ? '#382342' : '#693047'
    const frost = night ? '#a999b8' : '#e5aaa1'
    const snow = night ? '#e2dce7' : '#fff1d2'
    const glow = '#ffd083'
    const sky = night ? ['#201b3e','#322249','#462951','#5e2c57','#86405a','#b6575a']
                      : ['#79344a','#9d3e51','#c45452','#e57155','#f89961','#ffbf70']
    for (let i=0;i<6;i++) {
      box(0,12+i*13,width,14,sky[i])
      for (let j=0;j<20;j++) box(rand()*width,24+i*13+rand()*4,rand()*13,1,sky[i])
    }
    disc(74,47,19,snow)
    if (night) disc(81,41,17,sky[2])
    for (let i=0;i<30;i++) {
      const x=rand()*width, y=32+rand()*33
      box(x,y,rand()*27,1,sky[2])
      box(x+6,y+2,rand()*16,1,sky[3])
    }
    for (let i=0;i<65;i++) box(rand()*width,rand()*44+14,1,1,snow)
    for (let x=0;x<width;x+=3) {
      const y=76+Math.sin(x/17)*6-rand()*6
      box(x,y,3,68,sky[1])
    }
    // Lit windows and snow on the roofs.
    for (let layer=0;layer<2;layer++) {
      for (let x=-9; x<width;) {
        const w=12+Math.floor(rand()*20)
        const y=65+layer*31+Math.floor(rand()*23)
        const wall=layer ? roof : sky[0]
        box(x,y,w,144-y,wall)
        box(x+w-4,y,4,144-y,ink)
        box(x+3,y-5,6,6,wall)
        box(x+2,y-6,8,2,frost)
        box(x-1,y-2,w+2,3,layer ? snow : frost)
        for (let j=y+5;j<123;j+=8) {
          for (let k=x+3;k<x+w-6;k+=6) box(k,j,3,4,rand()<.4 ? glow : ink)
        }
        x+=w
      }
    }
    // The tabs form the top of the window.
    box(0,0,width,14,ink)
    for (let i=0;i<4;i++) {
      const x=5+i*55, fill=i===1 ? sky[0] : roof
      box(x+2,3,49,11,fill)
      box(x,5,53,9,fill)
      box(x+5,7,4,4,i===1 ? glow : frost)
      box(x+12,8,18+i*3,2,i===1 ? snow : frost)
      for (let d=0;d<5;d++) {
        box(x+43+d,6+d,1,1,frost)
        box(x+47-d,6+d,1,1,frost)
      }
    }
    box(230,6,1,7,snow)
    box(227,9,7,1,snow)
    box(0,124,width,20,ink)
    box(0,124,width,2,snow)
    box(0,126,width,3,frost)
    // Cat and curled tail on the sill.
    for (let i=0;i<42;i++) {
      const r=Math.floor(11+Math.min(i*.36,10)-Math.max(0,i-33)**2*.08)
      box(178-r,85+i,2*r+1,1,ink)
    }
    disc(177,79,18,ink)
    for (let i=0;i<17;i++) {
      box(159,52+i,2+i,1,ink)
      box(194-i,52+i,2+i,1,ink)
    }
    for (let i=0;i<10;i++) box(161,57+i,1+i*.7,1,roof)
    for (let i=0;i<47;i++) disc(194+i,122+Math.floor(Math.sin(i/11)*5),4,ink)
    for (let i=0;i<15;i++) disc(240+Math.floor(6*Math.sin(i/5)),118-i,4,ink)
    for (let i=0;i<12;i++) box(166-Math.floor(i/3),98+i,1,1,roof)
    for (let i=0;i<3;i++) box(151,79+i*3,10,1,ink)
    box(161,77,4,3,glow)
    box(169,94,20,4,'#c6473c')
    box(165,93,7,5,'#ef6a45')
    box(165,98,5,11,'#c6473c')
    box(165,104,5,2,glow)
  }
  const rand = random(230)
  const flakes = Array.from({length:163},()=>[rand()*width,rand()*height,5+rand()*15])
  function draw(t) {
    view.drawImage(backdrop,0,0)
    view.save()
    view.beginPath()
    view.rect(0,14,width,110)
    view.clip()
    view.fillStyle = '#fff4df'
    for (const [x,y,speed] of flakes) {
      const size = speed>18?2:1
      view.fillRect(Math.floor((x+width+t*speed*.19+2*Math.sin(y+t))%width),
        Math.floor((y+t*speed)%height),size,size)
    }
    view.restore()
  }

  windowScene();
  return { draw: draw, repaint: windowScene };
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
}
mountPortfolio()

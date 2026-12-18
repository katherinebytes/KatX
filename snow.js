const canvas = document.querySelector('#winter-scene')
const {width, height} = canvas
const view = canvas.getContext('2d')
const backdrop = document.createElement('canvas')
backdrop.width = width
backdrop.height = height
const art = backdrop.getContext('2d')
const dark = matchMedia('(prefers-color-scheme: dark)')
const still = matchMedia('(prefers-reduced-motion: reduce)')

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
let frame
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
function tick(ms) {
  draw(ms/1000)
  frame = requestAnimationFrame(tick)
}
function refresh() {
  cancelAnimationFrame(frame)
  windowScene()
  draw(0)
  if (!still.matches && !document.hidden) frame=requestAnimationFrame(tick)
}
dark.addEventListener('change',refresh)
still.addEventListener('change',refresh)
document.addEventListener('visibilitychange',refresh)
refresh()

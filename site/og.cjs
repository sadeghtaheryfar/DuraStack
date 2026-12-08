const { app, BrowserWindow, nativeImage } = require('electron')
const { mkdirSync, readFileSync, writeFileSync } = require('node:fs')
const { join } = require('node:path')
const { pathToFileURL } = require('node:url')

const root = join(__dirname, '..')
const out = join(root, 'docs')
const jobs = JSON.parse(readFileSync(join(root, 'node_modules', '.cache', 'og-jobs.json'), 'utf8'))
const icon = pathToFileURL(join(root, 'resources', 'icon.png')).href
const shot = pathToFileURL(join(out, 'screenshots', 'dashboard.png')).href

const FONTS =
  'https://fonts.googleapis.com/css2?family=Inter:wght@500;700;800&family=Vazirmatn:wght@500;700;900&display=block'

const page = ({ lang, title, kind }) => {
  const fa = lang === 'fa'
  const home = kind === 'home'
  const pill = home ? (fa ? 'رایگان · متن‌باز · ویندوز' : 'Free · Open source · Windows') : kind
  const tags = fa ? ['MariaDB', 'PHP', 'Apache', 'زمپ'] : ['MariaDB', 'PHP', 'Apache', 'XAMPP']
  return `<!doctype html><html lang="${lang}" dir="${fa ? 'rtl' : 'ltr'}"><head><meta charset="utf-8">
<link rel="stylesheet" href="${FONTS}">
<style>
*{box-sizing:border-box;margin:0}
html,body{width:1200px;height:630px;overflow:hidden}
body{font-family:${fa ? "'Vazirmatn'," : ''}'Inter',sans-serif;color:#eef1fb;background:#070a14;position:relative}
.bg{position:absolute;inset:0;background:
radial-gradient(700px 500px at ${fa ? '100%' : '0%'} 0%,rgba(79,70,229,.55),transparent 60%),
radial-gradient(600px 420px at ${fa ? '0%' : '100%'} 100%,rgba(13,148,136,.45),transparent 60%),#070a14}
.grid{position:absolute;inset:0;background-image:linear-gradient(rgba(255,255,255,.05) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.05) 1px,transparent 1px);background-size:48px 48px;-webkit-mask-image:radial-gradient(ellipse 80% 80% at 50% 40%,#000 30%,transparent 80%)}
.wrap{position:relative;height:100%;padding:64px 72px;display:flex;flex-direction:column}
.brand{display:flex;align-items:center;gap:16px;font:800 34px 'Inter';letter-spacing:-.02em;direction:ltr;${fa ? 'align-self:flex-start' : ''}}
.brand img{width:60px;height:60px;border-radius:15px;box-shadow:0 12px 30px -8px rgba(99,102,241,.8)}
.pill{align-self:flex-start;margin-top:40px;padding:8px 18px;border-radius:999px;border:1px solid rgba(255,255,255,.16);background:rgba(255,255,255,.05);font-size:22px;font-weight:700;color:#c7d2fe}
h1{margin-top:22px;font-size:${home ? 64 : title.length > 60 ? 50 : 58}px;line-height:${fa ? 1.45 : 1.12};font-weight:${fa ? 900 : 800};letter-spacing:${fa ? 0 : '-.03em'};max-width:${home ? 640 : 1000}px}
.grad{background:linear-gradient(120deg,#818cf8,#a78bfa 40%,#2dd4bf);-webkit-background-clip:text;color:transparent}
code{font-family:inherit}
.foot{margin-top:auto;display:flex;justify-content:space-between;align-items:center;font-size:22px;color:#98a2bd;font-weight:500}
.tags{display:flex;gap:10px}
.tags span{padding:6px 14px;border-radius:10px;background:rgba(99,102,241,.16);border:1px solid rgba(129,140,248,.28);color:#dbe1ff;font-weight:700;font-size:19px}
.shot{position:absolute;top:118px;${fa ? 'left' : 'right'}:-130px;width:600px;border-radius:14px;border:1px solid rgba(255,255,255,.16);box-shadow:0 40px 80px -20px rgba(0,0,0,.9),0 0 0 1px rgba(0,0,0,.5);transform:perspective(1400px) rotateY(${fa ? 14 : -14}deg) rotateX(4deg)}
</style></head><body><div class="bg"></div><div class="grid"></div>
${home ? `<img class="shot" src="${shot}">` : ''}
<div class="wrap">
<div class="brand"><img src="${icon}">DuraStack</div>
<div class="pill">${pill}</div>
<h1>${title}</h1>
<div class="foot"><span dir="ltr">sadeghtaheryfar.github.io/DuraStack</span><div class="tags">${tags.map((t) => `<span>${t}</span>`).join('')}</div></div>
</div></body></html>`
}

app.whenReady().then(async () => {
  mkdirSync(join(out, 'og'), { recursive: true })
  mkdirSync(join(out, 'icons'), { recursive: true })
  const base = nativeImage.createFromPath(join(root, 'resources', 'icon.png'))
  for (const size of [32, 180, 192, 512]) {
    writeFileSync(join(out, 'icons', `icon-${size}.png`), base.resize({ width: size, height: size, quality: 'best' }).toPNG())
  }
  const win = new BrowserWindow({ width: 1200, height: 630, show: false, useContentSize: true, webPreferences: { backgroundThrottling: false } })
  const tmp = join(root, 'node_modules', '.cache', 'og.html')
  for (const job of jobs) {
    writeFileSync(tmp, page(job))
    await win.loadFile(tmp)
    await win.webContents.executeJavaScript('document.fonts.ready.then(() => new Promise((r) => setTimeout(r, 300)))')
    const img = await win.webContents.capturePage({ x: 0, y: 0, width: 1200, height: 630 })
    writeFileSync(join(out, 'og', `${job.name}.png`), img.resize({ width: 1200, height: 630 }).toPNG())
  }
  console.log(`Rendered ${jobs.length} OG images`)
  app.exit(0)
})

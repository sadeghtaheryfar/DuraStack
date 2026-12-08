import { copyFileSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { GUIDES, SITE } from './content.mjs'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const out = join(root, 'docs')
const today = new Date().toISOString().slice(0, 10)

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const strip = (s) => s.replace(/<[^>]+>/g, '')

const T = {
  en: {
    dir: 'ltr',
    guides: 'Guides',
    download: 'Download',
    star: 'Star on GitHub',
    faq: 'Frequently asked questions',
    cta: 'Tired of fixing this by hand?',
    ctaText:
      'DuraStack is a free, open-source local stack for Windows. It stops MariaDB gracefully, detects reserved ports before starting, explains log errors in plain language and backs up your databases automatically.',
    ctaBtn: 'Get DuraStack',
    related: 'Related guides',
    other: 'فارسی',
    footer: 'DuraStack is an independent open-source project and is not affiliated with Apache Friends, XAMPP, Oracle or the MariaDB Foundation.',
    by: 'Built by'
  },
  fa: {
    dir: 'rtl',
    guides: 'راهنماها',
    download: 'دانلود',
    star: 'ستاره در گیت‌هاب',
    faq: 'سوال‌های متداول',
    cta: 'از رفع دستی این مشکل خسته شده‌اید؟',
    ctaText:
      'DuraStack یک استک محلی رایگان و متن‌باز برای ویندوز است. MariaDB را تمیز خاموش می‌کند، قبل از استارت پورت‌های رزرو‌شده را تشخیص می‌دهد، خطاهای لاگ را به زبان ساده توضیح می‌دهد و از دیتابیس‌ها بکاپ خودکار می‌گیرد.',
    ctaBtn: 'دریافت DuraStack',
    related: 'راهنماهای مرتبط',
    other: 'English',
    footer: 'DuraStack یک پروژه مستقل و متن‌باز است و هیچ ارتباطی با Apache Friends، XAMPP، Oracle یا بنیاد MariaDB ندارد.',
    by: 'ساخته شده توسط'
  }
}

const GH_ICON =
  '<svg viewBox="0 0 16 16" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z"/></svg>'

function layout({ lang, path, title, description, keywords, alternate, jsonld, body }) {
  const t = T[lang]
  const depth = path.split('/').length - 1
  const base = depth ? '../'.repeat(depth) : './'
  const url = `${SITE.url}/${path.replace(/index\.html$/, '')}`
  const alt = alternate
    ? `<link rel="alternate" hreflang="${lang}" href="${url}">\n<link rel="alternate" hreflang="${lang === 'en' ? 'fa' : 'en'}" href="${SITE.url}/${alternate}">`
    : ''
  return `<!doctype html>
<html lang="${lang}" dir="${t.dir}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
${keywords ? `<meta name="keywords" content="${esc(keywords)}">` : ''}
<meta name="author" content="${SITE.author}">
<meta name="robots" content="index, follow, max-image-preview:large">
<link rel="canonical" href="${url}">
${alt}
<meta property="og:type" content="article">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${SITE.url}/screenshots/dashboard.png">
<meta property="og:locale" content="${lang === 'fa' ? 'fa_IR' : 'en_US'}">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#0a0e1a">
<link rel="icon" href="${base}icon.png">
<link rel="stylesheet" href="${base}style.css">
${jsonld.map((j) => `<script type="application/ld+json">${JSON.stringify(j)}</script>`).join('\n')}
</head>
<body class="${lang}">
<header class="nav"><div class="wrap">
<a class="brand" href="${base}${lang === 'fa' ? 'fa/' : ''}index.html"><img src="${base}icon.png" alt="" width="32" height="32"> DuraStack</a>
<nav>
<a href="${base}${lang === 'fa' ? 'fa/' : ''}index.html#guides">${t.guides}</a>
<a href="${SITE.releases}">${t.download}</a>
<a class="gh" href="${SITE.repo}">${GH_ICON}<span>${t.star}</span></a>
</nav>
</div></header>
${body}
<footer><div class="wrap">
<p>${t.by} <a href="${SITE.authorUrl}">${SITE.author}</a> · <a href="${SITE.repo}">GitHub</a> · MIT License</p>
<p class="muted">${t.footer}</p>
</div></footer>
</body>
</html>
`
}

function guidePage(g) {
  const t = T[g.lang]
  const path = `${g.slug}.html`
  const related = GUIDES.filter((x) => x.lang === g.lang && x.slug !== g.slug)
  const base = g.lang === 'fa' ? '../' : './'
  const body = `<main class="wrap article">
<p class="crumb"><a href="${base}${g.lang === 'fa' ? 'fa/' : ''}index.html#guides">${t.guides}</a></p>
<h1>${g.h1}</h1>
<p class="lead">${g.lead}</p>
<p class="meta"><time datetime="${today}">${today}</time> · <a href="${base}${g.pair}.html" hreflang="${g.lang === 'en' ? 'fa' : 'en'}">${t.other}</a></p>
${g.steps
  .map(
    (s) => `<section class="step"><h2>${s.h}</h2><p>${s.p}</p>${s.code ? `<pre dir="ltr"><code>${esc(s.code)}</code></pre>` : ''}</section>`
  )
  .join('\n')}
<aside class="cta">
<h2>${t.cta}</h2>
<p>${t.ctaText}</p>
<img src="${base}screenshots/dashboard.png" alt="DuraStack dashboard" loading="lazy" width="1344" height="821">
<p><a class="btn" href="${SITE.releases}">${t.ctaBtn}</a> <a class="btn ghost" href="${SITE.repo}">${GH_ICON} ${t.star}</a></p>
</aside>
<section class="faq"><h2>${t.faq}</h2>
${g.faq.map((f) => `<details><summary>${f.q}</summary><p>${f.a}</p></details>`).join('\n')}
</section>
<section><h2>${t.related}</h2><ul class="related">
${related.map((r) => `<li><a href="${base}${r.slug}.html">${r.h1}</a></li>`).join('\n')}
</ul></section>
</main>`
  const jsonld = [
    {
      '@context': 'https://schema.org',
      '@type': 'HowTo',
      name: strip(g.h1),
      description: g.description,
      inLanguage: g.lang,
      step: g.steps.map((s, i) => ({ '@type': 'HowToStep', position: i + 1, name: strip(s.h), text: strip(s.p) }))
    },
    {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: g.faq.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } }))
    },
    {
      '@context': 'https://schema.org',
      '@type': 'TechArticle',
      headline: strip(g.h1),
      inLanguage: g.lang,
      dateModified: today,
      author: { '@type': 'Person', name: SITE.author, url: SITE.authorUrl }
    }
  ]
  return { path, html: layout({ lang: g.lang, path, title: g.title, description: g.description, keywords: g.keywords, alternate: `${g.pair}.html`, jsonld, body }) }
}

const FEATURES = {
  en: [
    ['Graceful shutdown, always', 'MariaDB is stopped with a real shutdown command and given time to flush. It stops cleanly when you quit, and when Windows logs off.'],
    ['Port preflight', 'Detects ports reserved by Hyper-V, WSL or Docker (WinNAT) before starting, then suggests a free port or the exact admin fix.'],
    ['Automatic backups', 'Daily and pre-stop dumps of every database (gzip, --single-transaction), with retention rules and one-click restore.'],
    ['Health checks in plain language', 'Checks every table and translates scary log lines like “LSN in the future” into causes and fixes.'],
    ['Verified official builds', 'Downloads MariaDB, PHP and Apache from their official sources and verifies SHA-256 before use. Nothing is bundled.'],
    ['Safe defaults', 'Buffer pool sized from your RAM, a 256M redo log, doublewrite, full durability and Aria auto-repair, out of the box.']
  ],
  fa: [
    ['خاموشی تمیز، همیشه', 'MariaDB با دستور shutdown واقعی متوقف می‌شود و فرصت دارد داده‌ها را روی دیسک بنویسد. موقع بستن برنامه و خروج از ویندوز هم تمیز خاموش می‌شود.'],
    ['بررسی پورت قبل از استارت', 'پورت‌هایی را که Hyper-V، WSL یا Docker رزرو کرده‌اند تشخیص می‌دهد و پورت آزاد یا دستور دقیق ادمین را پیشنهاد می‌کند.'],
    ['بکاپ خودکار', 'بکاپ روزانه و قبل از هر خاموشی از همه دیتابیس‌ها، با نگهداری خودکار نسخه‌ها و بازگردانی با یک کلیک.'],
    ['بررسی سلامت به زبان ساده', 'همه جدول‌ها را چک می‌کند و خطاهای ترسناک لاگ را به علت و راه حل ترجمه می‌کند.'],
    ['نسخه‌های رسمی و تاییدشده', 'MariaDB، PHP و Apache را از منبع رسمی دانلود و قبل از استفاده SHA-256 را بررسی می‌کند.'],
    ['تنظیمات امن پیش‌فرض', 'buffer pool متناسب با RAM، redo log ۲۵۶ مگابایتی، doublewrite و تعمیر خودکار Aria از همان اول.']
  ]
}

function landing(lang) {
  const t = T[lang]
  const fa = lang === 'fa'
  const path = fa ? 'fa/index.html' : 'index.html'
  const base = fa ? '../' : './'
  const guides = GUIDES.filter((g) => g.lang === lang)
  const title = fa
    ? 'DuraStack | جایگزین امن زمپ برای ویندوز با بکاپ خودکار و رفع مشکلات MySQL'
    : 'DuraStack: a crash-safe XAMPP alternative for Windows (Apache, PHP, MariaDB)'
  const description = fa
    ? 'استک محلی رایگان و متن‌باز برای ویندوز با Apache، PHP و MariaDB. خاموشی امن، تشخیص پورت‌های رزرو‌شده، بکاپ خودکار و راهنمای رفع ارورهای رایج زمپ.'
    : 'Free, open-source local development stack for Windows with Apache, PHP and MariaDB: graceful shutdown, reserved-port detection, health checks and automatic database backups.'
  const body = `<main>
<section class="hero"><div class="wrap">
<p class="eyebrow">${fa ? 'متن‌باز · رایگان · ویندوز' : 'Open source · Free · Windows'}</p>
<h1>${fa ? 'استک محلی‌ای که دیتابیس‌تان را<br><span>از دست نمی‌دهد</span>' : 'The local PHP stack that<br><span>doesn’t lose your data</span>'}</h1>
<p class="lead">${
    fa
      ? 'DuraStack برای Apache، PHP و MariaDB روی ویندوز ساخته شده و دقیقا دلایلی را هدف گرفته که باعث خرابی دیتابیس‌ها در زمپ می‌شوند: kill شدن سرور، پورت‌های رزرو‌شده ویندوز و نبودن بکاپ.'
      : 'DuraStack runs Apache, PHP and MariaDB on Windows, and it is built against the exact failures that corrupt local databases: killed servers, Windows-reserved ports and missing backups.'
  }</p>
<p class="actions"><a class="btn" href="${SITE.releases}">${t.download}</a> <a class="btn ghost" href="${SITE.repo}">${GH_ICON} ${t.star}</a></p>
<img class="shot" src="${base}screenshots/dashboard.png" alt="DuraStack dashboard" width="1344" height="821">
</div></section>
<section class="wrap features">
${FEATURES[lang].map(([h, p]) => `<div class="feature"><h3>${h}</h3><p>${p}</p></div>`).join('\n')}
</section>
<section class="wrap gallery">
<img src="${base}screenshots/backups.png" alt="Backups" loading="lazy" width="1344" height="821">
<img src="${base}screenshots/health.png" alt="Health check" loading="lazy" width="1344" height="821">
</section>
<section class="wrap" id="guides"><h2>${fa ? 'راهنمای رفع ارورهای MySQL و زمپ' : 'Fix common XAMPP and MySQL errors'}</h2>
<div class="cards">
${guides.map((g) => `<a class="card" href="${base}${g.slug}.html"><h3>${g.h1}</h3><p>${strip(g.lead).slice(0, 150)}…</p></a>`).join('\n')}
</div>
<p class="muted"><a href="${base}${fa ? 'index.html' : 'fa/index.html'}">${t.other}</a></p>
</section>
</main>`
  const jsonld = [
    {
      '@context': 'https://schema.org',
      '@type': 'SoftwareApplication',
      name: 'DuraStack',
      operatingSystem: 'Windows 10, Windows 11',
      applicationCategory: 'DeveloperApplication',
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
      description,
      url: SITE.url,
      downloadUrl: SITE.releases,
      author: { '@type': 'Person', name: SITE.author, url: SITE.authorUrl },
      license: 'https://opensource.org/licenses/MIT'
    }
  ]
  return { path, html: layout({ lang, path, title, description, alternate: fa ? '' : 'fa/', jsonld, body }) }
}

const pages = [landing('en'), landing('fa'), ...GUIDES.map(guidePage)]
for (const p of pages) {
  const file = join(out, p.path)
  mkdirSync(dirname(file), { recursive: true })
  writeFileSync(file, p.html)
}
copyFileSync(join(root, 'resources', 'icon.png'), join(out, 'icon.png'))
copyFileSync(join(root, 'site', 'style.css'), join(out, 'style.css'))
writeFileSync(join(out, '.nojekyll'), '')
writeFileSync(join(out, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${SITE.url}/sitemap.xml\n`)
writeFileSync(
  join(out, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pages
    .map((p) => `  <url><loc>${SITE.url}/${p.path.replace(/index\.html$/, '')}</loc><lastmod>${today}</lastmod></url>`)
    .join('\n')}\n</urlset>\n`
)
console.log(`Built ${pages.length} pages, ${readdirSync(join(out, 'screenshots')).length} screenshots`)

import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { siGithub } from 'simple-icons'
import { GUIDES as BASE_GUIDES, SITE } from './content.mjs'
import { MORE_GUIDES } from './guides-more.mjs'

const GUIDES = [...BASE_GUIDES, ...MORE_GUIDES]

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const out = join(root, 'docs')
const today = new Date().toISOString().slice(0, 10)
const VERSION = '0.1.0'
const SHOT_W = 1224
const SHOT_H = 761

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const strip = (s) => s.replace(/<[^>]+>/g, '')

const LUCIDE = join(root, 'node_modules', 'lucide-react', 'dist', 'esm', 'icons')

function lucide(name, size = 22) {
  const src = readFileSync(join(LUCIDE, `${name}.mjs`), 'utf8')
  const alias = src.match(/from '\.\/([\w-]+)\.mjs'/)
  if (alias) return lucide(alias[1], size)
  const { node } = new Function(`return ${src.match(/const __iconData = (\{[\s\S]*?\n\});/)[1]}`)()
  const inner = node
    .map(([tag, attrs]) => `<${tag} ${Object.entries(attrs).filter(([k]) => k !== 'key').map(([k, v]) => `${k}="${v}"`).join(' ')}/>`)
    .join('')
  return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${inner}</svg>`
}

const brand = (icon, size = 18) =>
  `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="currentColor" aria-hidden="true"><path d="${icon.path}"/></svg>`

const ICONS = {
  power: lucide('power'),
  radar: lucide('radar'),
  archive: lucide('database-backup'),
  pulse: lucide('activity'),
  shield: lucide('shield-check'),
  sliders: lucide('sliders-horizontal'),
  download: lucide('download', 18),
  arrow: lucide('arrow-right', 18),
  check: lucide('check', 18),
  x: lucide('x', 18),
  menu: lucide('menu'),
  globe: lucide('globe', 18),
  rocket: lucide('rocket'),
  cpu: lucide('cpu'),
  history: lucide('history'),
  windows:
    '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M3 5.5l7.5-1v7H3zM11.5 4.4L21 3v8.5h-9.5zM3 12.5h7.5v7L3 18.5zM11.5 12.5H21V21l-9.5-1.4z"/></svg>'
}

const GUIDE_ICONS = {
  'xampp-mysql-shutdown-unexpectedly': 'server-crash',
  'mysql-port-3306-error-10013': 'plug-zap',
  'innodb-log-sequence-number-in-the-future': 'history',
  'cant-open-and-lock-privilege-tables': 'lock-keyhole',
  'xampp-apache-port-80-in-use': 'power-off',
  'phpmyadmin-1045-access-denied-root': 'key-round',
  'table-is-marked-as-crashed-and-should-be-repaired': 'wrench'
}

const guideIcon = (g) => lucide(GUIDE_ICONS[g.slug.replace(/^fa\//, '')] ?? 'file-warning')

const GH_ICON = brand(siGithub)

const T = {
  en: {
    dir: 'ltr',
    nav: { features: 'Features', screens: 'Screenshots', guides: 'Guides', faq: 'FAQ' },
    download: 'Download for Windows',
    downloadShort: 'Download',
    star: 'Star on GitHub',
    menu: 'Menu',
    skip: 'Skip to content',
    tagline: 'The crash-safe local PHP stack for Windows. Free and open source.',
    faq: 'Frequently asked questions',
    cta: 'Tired of fixing this by hand?',
    ctaText:
      'DuraStack is a free, open-source local stack for Windows. It stops MariaDB gracefully, detects reserved ports before starting, explains log errors in plain language and backs up your databases automatically.',
    ctaBtn: 'Get DuraStack',
    related: 'Related guides',
    onThisPage: 'On this page',
    steps: 'steps',
    other: 'فارسی',
    otherLang: 'fa',
    copy: 'Copy',
    copied: 'Copied',
    footer:
      'DuraStack is an independent open-source project and is not affiliated with Apache Friends, XAMPP, Oracle or the MariaDB Foundation.',
    product: 'Product',
    resources: 'Guides',
    author: 'Author',
    releases: 'Releases',
    source: 'Source code',
    issues: 'Report an issue',
    license: 'MIT License',
    readGuide: 'Read the guide'
  },
  fa: {
    dir: 'rtl',
    nav: { features: 'امکانات', screens: 'تصاویر', guides: 'راهنماها', faq: 'سوالات' },
    download: 'دانلود برای ویندوز',
    downloadShort: 'دانلود',
    star: 'ستاره در گیت‌هاب',
    menu: 'منو',
    skip: 'رفتن به محتوا',
    tagline: 'استک محلی امن برای PHP روی ویندوز. رایگان و متن‌باز.',
    faq: 'سوال‌های متداول',
    cta: 'از رفع دستی این مشکل خسته شده‌اید؟',
    ctaText:
      'DuraStack یک استک محلی رایگان و متن‌باز برای ویندوز است. MariaDB را تمیز خاموش می‌کند، قبل از استارت پورت‌های رزرو‌شده را تشخیص می‌دهد، خطاهای لاگ را به زبان ساده توضیح می‌دهد و از دیتابیس‌ها بکاپ خودکار می‌گیرد.',
    ctaBtn: 'دریافت DuraStack',
    related: 'راهنماهای مرتبط',
    onThisPage: 'در این صفحه',
    steps: 'مرحله',
    other: 'English',
    otherLang: 'en',
    copy: 'کپی',
    copied: 'کپی شد',
    footer: 'DuraStack یک پروژه مستقل و متن‌باز است و هیچ ارتباطی با Apache Friends، XAMPP، Oracle یا بنیاد MariaDB ندارد.',
    product: 'محصول',
    resources: 'راهنماها',
    author: 'سازنده',
    releases: 'نسخه‌ها',
    source: 'کد منبع',
    issues: 'گزارش مشکل',
    license: 'مجوز MIT',
    readGuide: 'خواندن راهنما'
  }
}

const FONTS =
  'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;600&family=Vazirmatn:wght@400;500;700;800;900&display=swap'

const OG_JOBS = []
const ogName = (path) => path.replace(/\.html$/, '').replace(/\//g, '-')

function layout({ lang, path, title, description, keywords, alternate, jsonld, body, ogTitle, ogKind, type = 'article' }) {
  const t = T[lang]
  const og = ogName(path)
  OG_JOBS.push({ name: og, lang, title: ogTitle, kind: ogKind })
  const depth = path.split('/').length - 1
  const base = depth ? '../'.repeat(depth) : './'
  const home = `${base}${lang === 'fa' ? 'fa/' : ''}index.html`
  const url = `${SITE.url}/${path.replace(/index\.html$/, '')}`
  const otherUrl = `${SITE.url}/${alternate}`
  const otherHref = `${base}${alternate}`.replace(/\/$/, '/index.html').replace(/^\.\.\/$|^\.\/$/, (m) => `${m}index.html`)
  const enUrl = lang === 'en' ? url : otherUrl
  return `<!doctype html>
<html lang="${lang}" dir="${t.dir}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
${keywords ? `<meta name="keywords" content="${esc(keywords)}">\n` : ''}<meta name="author" content="${SITE.author}">
<meta name="robots" content="index, follow, max-image-preview:large">
<link rel="canonical" href="${url}">
<link rel="alternate" hreflang="${lang}" href="${url}">
<link rel="alternate" hreflang="${t.otherLang}" href="${otherUrl}">
<link rel="alternate" hreflang="x-default" href="${enUrl}">
<meta property="og:type" content="${type}">
<meta property="og:site_name" content="DuraStack">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${SITE.url}/og/${og}.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(strip(ogTitle))}">
<meta property="og:locale" content="${lang === 'fa' ? 'fa_IR' : 'en_US'}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(description)}">
<meta name="twitter:image" content="${SITE.url}/og/${og}.png">
<meta name="theme-color" content="#070a14">
<link rel="icon" type="image/png" sizes="32x32" href="${base}icons/icon-32.png">
<link rel="icon" type="image/png" sizes="192x192" href="${base}icons/icon-192.png">
<link rel="apple-touch-icon" sizes="180x180" href="${base}icons/icon-180.png">
<link rel="manifest" href="${base}site.webmanifest">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="${FONTS}">
<link rel="stylesheet" href="${base}style.css">
<script>document.documentElement.classList.add('js')</script>
<script src="${base}site.js" defer></script>
${jsonld.map((j) => `<script type="application/ld+json">${JSON.stringify(j)}</script>`).join('\n')}
</head>
<body class="${lang}" data-copy="${t.copy}" data-copied="${t.copied}">
<a class="skip" href="#main">${t.skip}</a>
<header class="nav"><div class="wrap nav-inner">
<a class="brand" href="${home}"><img src="${base}icon.png" alt="" width="30" height="30"><span>DuraStack</span></a>
<nav class="links" aria-label="Main">
<a href="${home}#features">${t.nav.features}</a>
<a href="${home}#screens">${t.nav.screens}</a>
<a href="${home}#guides">${t.nav.guides}</a>
<a href="${home}#faq">${t.nav.faq}</a>
<a class="lang" href="${otherHref}" hreflang="${t.otherLang}">${ICONS.globe}<span>${t.other}</span></a>
<a class="btn sm ghost gh" href="${SITE.repo}">${GH_ICON}<span>${t.star}</span></a>
<a class="btn sm" href="${SITE.releases}">${t.downloadShort}</a>
</nav>
<button class="menu" type="button" aria-label="${t.menu}" aria-expanded="false">${ICONS.menu}</button>
</div></header>
<main id="main">
${body}
</main>
<footer class="footer"><div class="wrap">
<div class="foot-grid">
<div class="foot-brand">
<a class="brand" href="${home}"><img src="${base}icon.png" alt="" width="30" height="30"><span>DuraStack</span></a>
<p>${t.tagline}</p>
</div>
<div><h4>${t.product}</h4>
<a href="${SITE.releases}">${t.releases}</a>
<a href="${SITE.repo}">${t.source}</a>
<a href="${SITE.repo}/issues">${t.issues}</a>
</div>
<div><h4>${t.resources}</h4>
${GUIDES.filter((g) => g.lang === lang)
  .map((g) => `<a href="${base}${g.slug}.html">${strip(g.h1)}</a>`)
  .join('\n')}
</div>
<div><h4>${t.author}</h4>
<a href="${SITE.authorUrl}">${SITE.author}</a>
<a href="${SITE.repo}/blob/main/LICENSE">${t.license}</a>
</div>
</div>
<p class="foot-note">${t.footer}</p>
<p class="foot-note">© ${new Date().getFullYear()} ${SITE.author}</p>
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
  const home = `${base}${g.lang === 'fa' ? 'fa/' : ''}index.html`
  const steps = g.steps.map((s, i) => ({ ...s, id: `step-${i + 1}` }))
  const body = `<section class="article-hero">
<div class="hero-bg" aria-hidden="true"><div class="grid"></div><div class="orb o1"></div><div class="orb o2"></div></div>
<div class="wrap narrow">
<nav class="crumb" aria-label="Breadcrumb"><a href="${home}">DuraStack</a><span>/</span><a href="${home}#guides">${t.nav.guides}</a></nav>
<h1>${g.h1}</h1>
<p class="lead">${g.lead}</p>
<p class="meta"><time datetime="${today}">${today}</time><span>·</span><span>${steps.length} ${t.steps}</span><span>·</span><a href="${base}${g.pair}.html" hreflang="${t.otherLang}">${t.other}</a></p>
</div></section>
<div class="wrap article-layout">
<aside class="toc" aria-label="${t.onThisPage}"><div class="toc-inner">
<p class="toc-title">${t.onThisPage}</p>
${steps.map((s, i) => `<a href="#${s.id}"><b>${i + 1}</b><span>${strip(s.h)}</span></a>`).join('\n')}
<a href="#faq"><b>?</b><span>${t.faq}</span></a>
</div></aside>
<article class="article">
${steps
  .map(
    (s, i) =>
      `<section class="step reveal" id="${s.id}"><div class="step-num">${i + 1}</div><div class="step-body"><h2>${s.h}</h2><p>${s.p}</p>${s.code ? `<div class="code"><pre dir="ltr"><code>${esc(s.code)}</code></pre></div>` : ''}</div></section>`
  )
  .join('\n')}
<aside class="cta-card reveal">
<div class="cta-text"><h2>${t.cta}</h2><p>${t.ctaText}</p>
<div class="actions"><a class="btn" href="${SITE.releases}">${ICONS.download}${t.ctaBtn}</a><a class="btn ghost" href="${SITE.repo}">${GH_ICON}${t.star}</a></div></div>
<img src="${base}screenshots/dashboard.png" alt="DuraStack dashboard" loading="lazy" width="${SHOT_W}" height="${SHOT_H}">
</aside>
<section class="faq" id="faq"><h2>${t.faq}</h2>
${g.faq.map((f) => `<details class="reveal"><summary>${f.q}</summary><div class="ans"><p>${f.a}</p></div></details>`).join('\n')}
</section>
<section class="related"><h2>${t.related}</h2><div class="cards">
${related.map((r) => `<a class="card reveal" href="${base}${r.slug}.html"><span class="card-ico">${guideIcon(r)}</span><h3>${r.h1}</h3><span class="more">${t.readGuide}${ICONS.arrow}</span></a>`).join('\n')}
</div></section>
</article>
</div>`
  const jsonld = [
    {
      '@context': 'https://schema.org',
      '@type': 'HowTo',
      name: strip(g.h1),
      description: g.description,
      inLanguage: g.lang,
      step: g.steps.map((s, i) => ({ '@type': 'HowToStep', position: i + 1, name: strip(s.h), text: strip(s.p), url: `${SITE.url}/${path}#step-${i + 1}` }))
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
      description: g.description,
      inLanguage: g.lang,
      image: `${SITE.url}/screenshots/dashboard.png`,
      datePublished: '2026-12-08',
      dateModified: today,
      author: { '@type': 'Person', name: SITE.author, url: SITE.authorUrl },
      mainEntityOfPage: `${SITE.url}/${path}`
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'DuraStack', item: `${SITE.url}/${g.lang === 'fa' ? 'fa/' : ''}` },
        { '@type': 'ListItem', position: 2, name: strip(g.h1), item: `${SITE.url}/${path}` }
      ]
    }
  ]
  return {
    path,
    html: layout({ lang: g.lang, path, title: g.title, description: g.description, keywords: g.keywords, alternate: `${g.pair}.html`, jsonld, body, ogTitle: g.h1, ogKind: g.lang === 'fa' ? 'راهنما' : 'Guide' })
  }
}

const COPY = {
  en: {
    title: 'DuraStack: a crash-safe XAMPP alternative for Windows (Apache, PHP, MariaDB)',
    description:
      'Free, open-source local development stack for Windows with Apache, PHP and MariaDB: graceful shutdown, reserved-port detection, health checks and automatic database backups.',
    badge: `v${VERSION} is out · Free and open source`,
    h1: 'The local PHP stack that <span class="grad">doesn’t lose your data</span>',
    lead: 'DuraStack runs Apache, PHP and MariaDB on Windows, built against the exact failures that corrupt local databases: killed servers, power cuts, reserved ports and missing backups.',
    meta: ['Windows 10 and 11', 'MIT licensed', 'No telemetry'],
    chips: ['Shutdown complete', 'Backup saved · 4 databases', 'Port 3307 is free'],
    shotAlt: 'DuraStack dashboard with MariaDB running',
    problemEyebrow: 'Why it exists',
    problemTitle: 'Most “MySQL shutdown unexpectedly” errors have five causes',
    problemLead: 'DuraStack handles each one, so you never have to copy data folders around or delete ibdata1 on a forum’s advice.',
    before: 'Usually',
    after: 'With DuraStack',
    problems: [
      ['The server is killed instead of stopped', 'Redo and Aria logs are left half-written and tables crash.', 'Graceful shutdown that waits for “Shutdown complete” and only force-stops after a timeout.'],
      ['Windows shuts down with the server running', 'The same corruption, every time the PC turns off.', 'Windows shutdown is held back until every database is flushed to disk.'],
      ['Port 3306 is reserved by Hyper-V or WSL', '“Bind on TCP/IP port. Got error: 10013.”', 'Port preflight finds the reservation, names the owner and gives the exact fix.'],
      ['There is no backup', 'One bad crash and the data is gone.', 'Daily and before-stop backups with retention and one-click restore.'],
      ['Fragile defaults', 'Small redo logs and weak recovery settings.', 'A config built for durability: doublewrite, full flush on commit, Aria auto-repair.']
    ],
    featEyebrow: 'Features',
    featTitle: 'Everything a local stack should have done from the start',
    features: [
      ['power', 'Graceful shutdown, always', 'MariaDB is stopped with a real shutdown command and given time to flush, when you quit and when Windows logs off.'],
      ['radar', 'Port preflight', 'Detects ports reserved by Hyper-V, WSL or Docker before starting, then suggests a free port or the exact admin command.'],
      ['archive', 'Automatic backups', 'Compressed per-database dumps every day and before every stop. Manual backups are kept forever.'],
      ['pulse', 'Health checks in plain language', 'Checks every table and turns scary log lines like “LSN in the future” into causes and fixes.'],
      ['shield', 'Verified official builds', 'MariaDB, PHP and Apache come from their official sources and are checked against SHA-256 before use.'],
      ['sliders', 'Safe by default', 'Buffer pool sized from your RAM, localhost-only binding and a 256 MB redo log, out of the box.']
    ],
    stats: [
      ['SHA-256', 'every runtime verified'],
      ['127.0.0.1', 'localhost-only by default'],
      ['7 + 4', 'daily and weekly backups kept'],
      ['0', 'Windows services installed']
    ],
    screensEyebrow: 'A closer look',
    screensTitle: 'Clear, fast and built for daily use',
    tabs: [
      ['dashboard', 'Dashboard'],
      ['databases', 'Databases'],
      ['backups', 'Backups'],
      ['health', 'Health'],
      ['logs', 'Logs'],
      ['settings', 'Settings'],
      ['dashboard-light', 'Light mode']
    ],
    stepsEyebrow: 'Get started',
    stepsTitle: 'Up and running in three steps',
    steps: [
      ['Install DuraStack', 'Download the installer or the portable build from GitHub Releases.'],
      ['Add the runtimes', 'One click installs verified MariaDB and PHP. Import an Apache ZIP from Apache Lounge.'],
      ['Start and forget', 'Press Start. Backups, safe shutdown and health checks run on their own.']
    ],
    guidesEyebrow: 'Free guides',
    guidesTitle: 'Fix common XAMPP and MySQL errors',
    guidesLead: 'Step-by-step fixes that work with or without DuraStack.',
    faq: [
      ['Is DuraStack a fork of XAMPP?', 'No. It is written from scratch and is not affiliated with XAMPP or Apache Friends. It uses the official upstream builds of Apache, PHP and MariaDB.'],
      ['Can I run it next to XAMPP?', 'Yes. It uses its own ports (3307 for MariaDB, 8080 for Apache) and its own data folder, so both can be installed at the same time.'],
      ['Where is my data stored?', 'In %LOCALAPPDATA%\\DuraStack\\data, with backups in %LOCALAPPDATA%\\DuraStack\\backups.'],
      ['What happens if the power goes out?', 'No software can stop a power cut, but the MariaDB config favors durability, so InnoDB recovers on the next start. The health check confirms it, and the latest backup is one click away.'],
      ['Why does Windows show a SmartScreen warning?', 'The build is not code-signed yet. Click “More info” and then “Run anyway”. The full source code is on GitHub.']
    ],
    finalTitle: 'Stop losing local databases',
    finalText: 'Free, open source and built for Windows developers.'
  },
  fa: {
    title: 'DuraStack | جایگزین امن زمپ برای ویندوز با بکاپ خودکار و رفع مشکلات MySQL',
    description:
      'استک محلی رایگان و متن‌باز برای ویندوز با Apache، PHP و MariaDB. خاموشی امن، تشخیص پورت‌های رزرو‌شده، بکاپ خودکار و راهنمای رفع ارورهای رایج زمپ.',
    badge: `نسخه ${VERSION} منتشر شد · رایگان و متن‌باز`,
    h1: 'استک محلی‌ای که دیتابیس‌تان را <span class="grad">از دست نمی‌دهد</span>',
    lead: 'DuraStack، Apache و PHP و MariaDB را روی ویندوز اجرا می‌کند و دقیقا دلایلی را هدف گرفته که دیتابیس‌ها را در زمپ خراب می‌کنند: kill شدن سرور، قطع برق، پورت‌های رزرو‌شده و نبودن بکاپ.',
    meta: ['ویندوز ۱۰ و ۱۱', 'مجوز MIT', 'بدون جمع‌آوری اطلاعات'],
    chips: ['خاموشی کامل شد', 'بکاپ ذخیره شد · ۴ دیتابیس', 'پورت 3307 آزاد است'],
    shotAlt: 'داشبورد DuraStack با MariaDB در حال اجرا',
    problemEyebrow: 'چرا ساخته شد',
    problemTitle: 'بیشتر ارورهای «MySQL shutdown unexpectedly» پنج علت دارند',
    problemLead: 'DuraStack هر پنج مورد را مدیریت می‌کند تا دیگر لازم نباشد پوشه data را جابه‌جا کنید یا به توصیه یک فروم ibdata1 را پاک کنید.',
    before: 'معمولا',
    after: 'با DuraStack',
    problems: [
      ['سرور به جای خاموش شدن kill می‌شود', 'لاگ‌های InnoDB و Aria نیمه‌کاره می‌مانند و جدول‌ها خراب می‌شوند.', 'خاموشی تمیز که منتظر «Shutdown complete» می‌ماند و فقط بعد از مهلت، اجباری متوقف می‌کند.'],
      ['ویندوز با سرور روشن خاموش می‌شود', 'همان خرابی، هر بار که سیستم خاموش شود.', 'خاموشی ویندوز تا نوشته شدن کامل همه دیتابیس‌ها روی دیسک عقب می‌افتد.'],
      ['پورت 3306 را Hyper-V یا WSL رزرو کرده', '«Bind on TCP/IP port. Got error: 10013»', 'بررسی پورت، رزرو را پیدا می‌کند، عامل را نشان می‌دهد و دستور دقیق رفع را می‌دهد.'],
      ['بکاپی وجود ندارد', 'یک خرابی بد و همه داده‌ها از دست می‌رود.', 'بکاپ روزانه و قبل از هر خاموشی، با نگهداری نسخه‌ها و بازگردانی با یک کلیک.'],
      ['تنظیمات پیش‌فرض شکننده', 'redo log کوچک و تنظیمات بازیابی ضعیف.', 'کانفیگی که برای ماندگاری ساخته شده: doublewrite، flush کامل و تعمیر خودکار Aria.']
    ],
    featEyebrow: 'امکانات',
    featTitle: 'همه چیزی که یک استک محلی باید از اول می‌داشت',
    features: [
      ['power', 'خاموشی تمیز، همیشه', 'MariaDB با دستور shutdown واقعی متوقف می‌شود و فرصت نوشتن داده‌ها را دارد، هم موقع بستن برنامه و هم موقع خروج از ویندوز.'],
      ['radar', 'بررسی پورت قبل از استارت', 'پورت‌هایی را که Hyper-V، WSL یا Docker رزرو کرده‌اند تشخیص می‌دهد و پورت آزاد یا دستور دقیق ادمین را پیشنهاد می‌کند.'],
      ['archive', 'بکاپ خودکار', 'بکاپ فشرده جداگانه از هر دیتابیس، هر روز و قبل از هر خاموشی. بکاپ‌های دستی هیچ‌وقت پاک نمی‌شوند.'],
      ['pulse', 'بررسی سلامت به زبان ساده', 'همه جدول‌ها را چک می‌کند و خطاهای ترسناک لاگ مثل «LSN in the future» را به علت و راه‌حل ترجمه می‌کند.'],
      ['shield', 'نسخه‌های رسمی و تاییدشده', 'MariaDB، PHP و Apache از منبع رسمی می‌آیند و قبل از استفاده با SHA-256 بررسی می‌شوند.'],
      ['sliders', 'امن به صورت پیش‌فرض', 'buffer pool متناسب با RAM، اتصال فقط از localhost و redo log ۲۵۶ مگابایتی از همان ابتدا.']
    ],
    stats: [
      ['SHA-256', 'بررسی همه runtimeها'],
      ['127.0.0.1', 'فقط localhost به صورت پیش‌فرض'],
      ['7 + 4', 'بکاپ روزانه و هفتگی نگهداری می‌شود'],
      ['0', 'سرویس ویندوزی نصب نمی‌شود']
    ],
    screensEyebrow: 'از نزدیک',
    screensTitle: 'شفاف، سریع و ساخته‌شده برای استفاده روزانه',
    tabs: [
      ['dashboard', 'داشبورد'],
      ['databases', 'دیتابیس‌ها'],
      ['backups', 'بکاپ‌ها'],
      ['health', 'سلامت'],
      ['logs', 'لاگ‌ها'],
      ['settings', 'تنظیمات'],
      ['dashboard-light', 'حالت روشن']
    ],
    stepsEyebrow: 'شروع کار',
    stepsTitle: 'در سه قدم آماده کار',
    steps: [
      ['نصب DuraStack', 'نصب‌کننده یا نسخه پرتابل را از بخش Releases گیت‌هاب دانلود کنید.'],
      ['افزودن runtimeها', 'با یک کلیک MariaDB و PHP تاییدشده نصب می‌شوند. فایل ZIP آپاچی را از Apache Lounge وارد کنید.'],
      ['استارت و خیال راحت', 'Start را بزنید. بکاپ، خاموشی امن و بررسی سلامت خودکار انجام می‌شوند.']
    ],
    guidesEyebrow: 'راهنماهای رایگان',
    guidesTitle: 'رفع ارورهای رایج MySQL و زمپ',
    guidesLead: 'راه‌حل‌های قدم به قدم که با DuraStack و بدون آن کار می‌کنند.',
    faq: [
      ['آیا DuraStack نسخه تغییریافته زمپ است؟', 'نه. از صفر نوشته شده و هیچ ارتباطی با XAMPP یا Apache Friends ندارد. از نسخه‌های رسمی Apache، PHP و MariaDB استفاده می‌کند.'],
      ['می‌شود کنار زمپ نصبش کرد؟', 'بله. پورت‌های خودش (3307 برای MariaDB و 8080 برای Apache) و پوشه داده خودش را دارد، پس هر دو هم‌زمان نصب می‌شوند.'],
      ['داده‌ها کجا ذخیره می‌شوند؟', 'در پوشه %LOCALAPPDATA%\\DuraStack\\data و بکاپ‌ها در %LOCALAPPDATA%\\DuraStack\\backups.'],
      ['اگر برق برود چه می‌شود؟', 'هیچ نرم‌افزاری جلوی قطع برق را نمی‌گیرد، اما کانفیگ MariaDB ماندگاری را در اولویت گذاشته و InnoDB در استارت بعدی بازیابی می‌شود. بررسی سلامت این را تایید می‌کند و آخرین بکاپ هم یک کلیک فاصله دارد.'],
      ['چرا ویندوز هشدار SmartScreen می‌دهد؟', 'نسخه فعلی هنوز امضای دیجیتال ندارد. روی «More info» و بعد «Run anyway» بزنید. کد کامل برنامه روی گیت‌هاب است.']
    ],
    finalTitle: 'دیگر دیتابیس محلی از دست ندهید',
    finalText: 'رایگان، متن‌باز و ساخته‌شده برای برنامه‌نویس‌های ویندوز.'
  }
}

function landing(lang) {
  const t = T[lang]
  const c = COPY[lang]
  const fa = lang === 'fa'
  const path = fa ? 'fa/index.html' : 'index.html'
  const base = fa ? '../' : './'
  const guides = GUIDES.filter((g) => g.lang === lang)
  const shot = (name) => `${base}screenshots/${name}.png`
  const body = `<section class="hero">
<div class="hero-bg" aria-hidden="true"><div class="grid"></div><div class="orb o1"></div><div class="orb o2"></div><div class="orb o3"></div></div>
<div class="wrap hero-inner">
<a class="badge reveal" href="${SITE.releases}"><span class="dot"></span><span>${c.badge}</span>${ICONS.arrow}</a>
<h1 class="reveal">${c.h1}</h1>
<p class="lead reveal">${c.lead}</p>
<div class="actions reveal">
<a class="btn lg" href="${SITE.releases}">${ICONS.windows}${t.download}</a>
<a class="btn lg ghost" href="${SITE.repo}">${GH_ICON}${t.star}</a>
</div>
<ul class="hero-meta reveal">${c.meta.map((m) => `<li>${ICONS.check}${m}</li>`).join('')}</ul>
<div class="showcase reveal">
<div class="window tilt">
<div class="window-bar" aria-hidden="true"><i></i><i></i><i></i><span>DuraStack</span></div>
<img src="${shot('dashboard')}" alt="${c.shotAlt}" width="${SHOT_W}" height="${SHOT_H}" fetchpriority="high" decoding="async">
</div>
<div class="chip c1"><span>${ICONS.check}</span>${c.chips[0]}</div>
<div class="chip c2"><span>${ICONS.archive}</span>${c.chips[1]}</div>
<div class="chip c3"><span>${ICONS.radar}</span>${c.chips[2]}</div>
</div>
</div>
</section>

<section class="section" id="why"><div class="wrap">
<div class="head reveal"><p class="eyebrow">${c.problemEyebrow}</p><h2>${c.problemTitle}</h2><p class="sub">${c.problemLead}</p></div>
<div class="problems">
${c.problems
  .map(
    ([h, bad, good], i) => `<div class="problem reveal" style="--d:${i * 60}ms">
<h3><span class="n">0${i + 1}</span>${h}</h3>
<div class="pair"><p class="bad"><span class="i">${ICONS.x}</span><span><b>${c.before}</b>${bad}</span></p><p class="good"><span class="i">${ICONS.check}</span><span><b>${c.after}</b>${good}</span></p></div>
</div>`
  )
  .join('\n')}
</div>
</div></section>

<section class="section alt" id="features"><div class="wrap">
<div class="head reveal"><p class="eyebrow">${c.featEyebrow}</p><h2>${c.featTitle}</h2></div>
<div class="features">
${c.features.map(([icon, h, p], i) => `<div class="feature reveal" style="--d:${i * 70}ms"><div class="ico">${ICONS[icon]}</div><h3>${h}</h3><p>${p}</p></div>`).join('\n')}
</div>
<div class="stats reveal">
${c.stats.map(([v, l]) => `<div><b dir="ltr">${v}</b><span>${l}</span></div>`).join('\n')}
</div>
</div></section>

<section class="section" id="screens"><div class="wrap">
<div class="head reveal"><p class="eyebrow">${c.screensEyebrow}</p><h2>${c.screensTitle}</h2></div>
<div class="tabs reveal" data-tabs>
<div class="tablist" role="tablist">
${c.tabs.map(([id, label], i) => `<button type="button" role="tab" aria-selected="${i === 0}" data-src="${shot(id)}" data-alt="DuraStack ${label}">${label}</button>`).join('\n')}
</div>
<div class="window">
<div class="window-bar" aria-hidden="true"><i></i><i></i><i></i><span>DuraStack</span></div>
<img class="tab-img" src="${shot(c.tabs[0][0])}" alt="DuraStack ${c.tabs[0][1]}" width="${SHOT_W}" height="${SHOT_H}" loading="lazy">
</div>
</div>
</div></section>

<section class="section alt" id="start"><div class="wrap">
<div class="head reveal"><p class="eyebrow">${c.stepsEyebrow}</p><h2>${c.stepsTitle}</h2></div>
<ol class="steps">
${c.steps.map(([h, p], i) => `<li class="reveal" style="--d:${i * 90}ms"><span class="num">${i + 1}</span><h3>${h}</h3><p>${p}</p></li>`).join('\n')}
</ol>
</div></section>

<section class="section" id="guides"><div class="wrap">
<div class="head reveal"><p class="eyebrow">${c.guidesEyebrow}</p><h2>${c.guidesTitle}</h2><p class="sub">${c.guidesLead}</p></div>
<div class="cards">
${guides
  .map(
    (g, i) =>
      `<a class="card reveal" style="--d:${i * 60}ms" href="${base}${g.slug}.html"><span class="card-ico">${guideIcon(g)}</span><h3>${g.h1}</h3><p>${strip(g.lead).slice(0, 140)}…</p><span class="more">${t.readGuide}${ICONS.arrow}</span></a>`
  )
  .join('\n')}
</div>
</div></section>

<section class="section alt" id="faq"><div class="wrap narrow">
<div class="head reveal"><h2>${t.faq}</h2></div>
<div class="faq">
${c.faq.map(([q, a]) => `<details class="reveal"><summary>${q}</summary><div class="ans"><p>${esc(a)}</p></div></details>`).join('\n')}
</div>
</div></section>

<section class="final"><div class="wrap">
<div class="final-card reveal">
<img src="${base}icon.png" alt="" width="64" height="64">
<h2>${c.finalTitle}</h2>
<p>${c.finalText}</p>
<div class="actions"><a class="btn lg" href="${SITE.releases}">${ICONS.windows}${t.download}</a><a class="btn lg ghost" href="${SITE.repo}">${GH_ICON}${t.star}</a></div>
</div>
</div></section>`
  const jsonld = [
    {
      '@context': 'https://schema.org',
      '@type': 'SoftwareApplication',
      name: 'DuraStack',
      softwareVersion: VERSION,
      operatingSystem: 'Windows 10, Windows 11',
      applicationCategory: 'DeveloperApplication',
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
      description: c.description,
      url: SITE.url,
      downloadUrl: SITE.releases,
      screenshot: `${SITE.url}/screenshots/dashboard.png`,
      author: { '@type': 'Person', name: SITE.author, url: SITE.authorUrl },
      license: 'https://opensource.org/licenses/MIT'
    },
    {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: c.faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } }))
    },
    { '@context': 'https://schema.org', '@type': 'WebSite', name: 'DuraStack', url: `${SITE.url}/`, inLanguage: lang }
  ]
  return { path, html: layout({ lang, path, title: c.title, description: c.description, alternate: fa ? '' : 'fa/', jsonld, body, type: 'website', ogTitle: c.h1, ogKind: 'home' }) }
}

const pages = [landing('en'), landing('fa'), ...GUIDES.map(guidePage)]
for (const p of pages) {
  const file = join(out, p.path)
  mkdirSync(dirname(file), { recursive: true })
  writeFileSync(file, p.html)
}
copyFileSync(join(root, 'resources', 'icon.png'), join(out, 'icon.png'))
copyFileSync(join(root, 'site', 'style.css'), join(out, 'style.css'))
copyFileSync(join(root, 'site', 'site.js'), join(out, 'site.js'))
copyFileSync(join(root, 'site', 'google2230c93ef11bc657.html'), join(out, 'google2230c93ef11bc657.html'))
writeFileSync(join(out, '.nojekyll'), '')
writeFileSync(join(out, 'robots.txt'), `User-agent: *
Allow: /

Sitemap: ${SITE.url}/sitemap.xml
`)

const loc = (path) => `${SITE.url}/${path.replace(/index\.html$/, '')}`
const pairOf = (path) => (path.startsWith('fa/') ? path.slice(3) : `fa/${path}`)
const sitemapEntry = (p) => {
  const en = p.path.startsWith('fa/') ? pairOf(p.path) : p.path
  const fa = p.path.startsWith('fa/') ? p.path : pairOf(p.path)
  const priority = p.path.endsWith('index.html') ? '1.0' : '0.8'
  return `  <url>
    <loc>${loc(p.path)}</loc>
    <lastmod>${today}</lastmod>
    <priority>${priority}</priority>
    <xhtml:link rel="alternate" hreflang="en" href="${loc(en)}"/>
    <xhtml:link rel="alternate" hreflang="fa" href="${loc(fa)}"/>
    <xhtml:link rel="alternate" hreflang="x-default" href="${loc(en)}"/>
    <image:image><image:loc>${SITE.url}/og/${ogName(p.path)}.png</image:loc></image:image>
  </url>`
}
writeFileSync(
  join(out, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${pages.map(sitemapEntry).join('\n')}
</urlset>
`
)

writeFileSync(
  join(out, 'site.webmanifest'),
  JSON.stringify(
    {
      name: 'DuraStack',
      short_name: 'DuraStack',
      description: COPY.en.description,
      start_url: './',
      display: 'standalone',
      background_color: '#070a14',
      theme_color: '#070a14',
      icons: [
        { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
        { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' }
      ]
    },
    null,
    2
  )
)

writeFileSync(
  join(out, '404.html'),
  `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Page not found | DuraStack</title>
<meta name="robots" content="noindex">
<link rel="icon" type="image/png" sizes="32x32" href="/DuraStack/icons/icon-32.png">
<link rel="stylesheet" href="/DuraStack/style.css">
</head>
<body class="en">
<main class="notfound">
<div class="hero-bg" aria-hidden="true"><div class="grid"></div><div class="orb o1"></div><div class="orb o2"></div></div>
<p class="eyebrow">404</p>
<h1>This page does not exist</h1>
<p class="lead">The link may be old, or the page has moved.</p>
<div class="actions"><a class="btn lg" href="/DuraStack/">${ICONS.arrow}Go to the home page</a><a class="btn lg ghost" href="/DuraStack/#guides">Browse the guides</a></div>
</main>
</body>
</html>
`
)

mkdirSync(join(root, 'node_modules', '.cache'), { recursive: true })
writeFileSync(join(root, 'node_modules', '.cache', 'og-jobs.json'), JSON.stringify(OG_JOBS, null, 2))
console.log(`Built ${pages.length} pages, ${OG_JOBS.length} OG jobs`)

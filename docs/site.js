;(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
  const nav = document.querySelector('.nav')
  const menu = document.querySelector('.menu')

  const onScroll = () => nav.classList.toggle('scrolled', scrollY > 8)
  addEventListener('scroll', onScroll, { passive: true })
  onScroll()

  menu?.addEventListener('click', () => {
    const open = nav.classList.toggle('open')
    menu.setAttribute('aria-expanded', String(open))
  })
  nav.querySelectorAll('.links a').forEach((a) => a.addEventListener('click', () => nav.classList.remove('open')))

  const reveal = new IntersectionObserver(
    (entries) =>
      entries.forEach((e) => {
        if (!e.isIntersecting) return
        e.target.classList.add('in')
        reveal.unobserve(e.target)
      }),
    { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
  )
  document.querySelectorAll('.reveal').forEach((el) => reveal.observe(el))
  addEventListener('load', () => setTimeout(() => document.querySelectorAll('.reveal:not(.in)').forEach((el) => el.getBoundingClientRect().top < innerHeight && el.classList.add('in')), 400))

  document.querySelectorAll('[data-tabs]').forEach((root) => {
    const buttons = [...root.querySelectorAll('[role="tab"]')]
    const img = root.querySelector('.tab-img')
    buttons.forEach((btn) => {
      const pre = new Image()
      btn.addEventListener('pointerenter', () => (pre.src = btn.dataset.src), { once: true })
      btn.addEventListener('click', () => {
        if (btn.getAttribute('aria-selected') === 'true') return
        buttons.forEach((b) => b.setAttribute('aria-selected', String(b === btn)))
        img.classList.add('swap')
        setTimeout(
          () => {
            img.src = btn.dataset.src
            img.alt = btn.dataset.alt
            img.decode().catch(() => undefined).finally(() => img.classList.remove('swap'))
          },
          reduce ? 0 : 180
        )
      })
    })
  })

  const tilt = document.querySelector('.tilt')
  if (tilt && !reduce && matchMedia('(pointer: fine)').matches) {
    const hero = document.querySelector('.hero')
    hero.addEventListener('pointermove', (e) => {
      const r = hero.getBoundingClientRect()
      const x = (e.clientX - r.left) / r.width - 0.5
      const y = (e.clientY - r.top) / r.height - 0.5
      tilt.style.setProperty('--rx', `${(-y * 5).toFixed(2)}deg`)
      tilt.style.setProperty('--ry', `${(x * 7).toFixed(2)}deg`)
    })
    hero.addEventListener('pointerleave', () => {
      tilt.style.setProperty('--rx', '0deg')
      tilt.style.setProperty('--ry', '0deg')
    })
  }

  const { copy, copied } = document.body.dataset
  document.querySelectorAll('.code').forEach((box) => {
    const btn = document.createElement('button')
    btn.type = 'button'
    btn.className = 'copy'
    btn.textContent = copy
    btn.addEventListener('click', async () => {
      await navigator.clipboard.writeText(box.querySelector('code').innerText)
      btn.textContent = copied
      btn.classList.add('done')
      setTimeout(() => {
        btn.textContent = copy
        btn.classList.remove('done')
      }, 1600)
    })
    box.append(btn)
  })

  const tocLinks = [...document.querySelectorAll('.toc a')]
  if (tocLinks.length) {
    const map = new Map(tocLinks.map((a) => [a.getAttribute('href').slice(1), a]))
    const spy = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (!e.isIntersecting) return
          tocLinks.forEach((a) => a.classList.remove('active'))
          map.get(e.target.id)?.classList.add('active')
        }),
      { rootMargin: '-30% 0px -60% 0px' }
    )
    map.forEach((_, id) => {
      const el = document.getElementById(id)
      if (el) spy.observe(el)
    })
  }
})()

(() => {
  'use strict'
  const $ = selector => document.querySelector(selector)
  // Keep local previews connected to the published projects.
  if (location.protocol === 'file:' || ['localhost', '127.0.0.1'].includes(location.hostname)) {
    for (const attr of ['href', 'data-link']) {
      for (const node of document.querySelectorAll('[' + attr + '^="/"]')) {
        node.setAttribute(attr, 'https://fuya0.cn' + node.getAttribute(attr))
      }
    }
  }
  const root = document.documentElement
  const bar = $('#topbar')
  const menu = $('#menu')
  const theme = $('#theme')
  const nav = [...document.querySelectorAll('nav a')]
  const sections = nav.map(a => $(a.hash))
  const detail = $('#detail')
  const links = $('#visit')
  const more = $('#more')
  const extras = $('#extras')
  const sky = $('#sky')
  const home = $('#home')

  // All positions use a fixed seed so changing the theme never moves the sky.
  function paint() {
    const w = home.clientWidth, h = home.clientHeight
    const scale = Math.min(2, window.devicePixelRatio || 1)
    sky.width = Math.round(w * scale)
    sky.height = Math.round(h * scale)
    const pen = sky.getContext('2d')
    if (!pen) return
    pen.scale(scale, scale)
    const light = root.dataset.theme === 'light'
    let seed = 302
    const rng = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
    const tints = light ? ['#0a4ab7','#005cb5','#4654ec'] : ['#bee2ff','#7de7ff','#c9bfff','#8aabff']
    function star(x, y, r, a, flare = false) {
      const color = tints[Math.floor(rng() * tints.length)]
      pen.globalAlpha = light ? a*.62 : a
      pen.fillStyle = color
      pen.beginPath()
      pen.arc(x, y, r, 0, Math.PI*2)
      pen.fill()
      if (!flare) return
      const size = r*11
      const g = pen.createRadialGradient(x,y,0,x,y,size)
      g.addColorStop(0,color+'cf')
      g.addColorStop(.27,color+'42')
      g.addColorStop(1,color+'00')
      pen.fillStyle = g
      pen.fillRect(x-size,y-size,size*2,size*2)
      pen.save()
      pen.translate(x,y)
      pen.scale(r,r)
      pen.fillStyle = light ? color : '#efffff'
      pen.fill(new Path2D('M0 -5 Q.3 -.4 4.1 0 Q.3 .4 0 5 Q-.3 .4 -4.1 0 Q-.3 -.4 0 -5Z'))
      pen.restore()
    }
    for (let i=0; i < w*h/1480; i++) {
      const x = rng()*w, y = rng()*h, r = rng()**4
      const dim = w <= 740 ? (y < h*.58 ? .4 : 1) : (x < w*.38 ? .41 : 1)
      const opacity = Math.min(1, (h-y)/(h*.2), y/100)*dim
      star(x,y,.35+r*.91,(.25+rng()*.69)*opacity)
    }
    const mainStars = w>740 ? [[.058,.36,.87],[.35,.23,1.16],[.49,.34,1.4],[.59,.19,.95],[.85,.27,1.6],[.938,.55,1.08],[.38,.81,.99],[.193,.891,.92],[.76,.15,.91],[.52,.7,1.42]] : [[.1,.22,1],[.91,.43,.97],[.813,.63,1.3],[.18,.65,.95]]
    for (const [x,y,s] of mainStars) star(x*w,y*h,s,.96,true)
    for (const [x,y,s] of [[.933,.21,1.1],[.449,.37,.65],[.33,.9,.45]]) {
      const x1=x*w, y1=y*h, dx=s*Math.min(145,w*.13)
      const streak=pen.createLinearGradient(x1,y1,x1-dx,y1+dx*.37)
      streak.addColorStop(0,'#699bff00')
      streak.addColorStop(.78,'#9999ff66')
      streak.addColorStop(1,'#c0e5ff')
      pen.strokeStyle=streak;pen.lineWidth=.9;pen.globalAlpha=light?.48:.82
      pen.beginPath();pen.moveTo(x1,y1);pen.lineTo(x1-dx,y1+dx*.37);pen.stroke()
      star(x1-dx,y1+dx*.37,.85,.91)
    }
    // Echo the relief's lines at the two edges of the sky.
    const bend=Math.min(w/1440,1.18)
    pen.lineWidth=.85
    pen.strokeStyle=light?'#328bd4':'#459aff'
    for(let i=0;i<14;i++){
      const t=i/13
      pen.globalAlpha=(light?.19:.27)*(1-t*.75)
      pen.beginPath()
      pen.moveTo(-3,bend*(172-106*t))
      pen.bezierCurveTo(bend*43,bend*(31-40*t),bend*(198-155*t),bend*33,bend*(282-190*t),-5)
      pen.stroke()
    }
    const gradient = pen.createLinearGradient(0,0,w,0)
    for (const [stop,color] of [[0,'#22b9e2'],[.22,'#0b8bb993'],[.41,'#3899ff'],[.65,'#686bed68'],[.93,'#875aff'],[1,'#8d49fe']]) gradient.addColorStop(stop,color)
    pen.strokeStyle = gradient
    pen.lineWidth = .84
    const sy = Math.min(1,w/1140,h/605)
    for (let i=0; i<29; i++) {
      const f=i/28
      pen.globalAlpha = (light?.29:.49)*(1-f*.78)
      pen.beginPath()
      pen.moveTo(-5,h-sy*(129-171*f))
      pen.bezierCurveTo(.17*w,h-sy*(-42+96*f),.33*w,h-sy*(22-80*f),.45*w,h-sy*(86-59*f))
      pen.bezierCurveTo(.61*w,h-sy*(174-167*f),.73*w,h-sy*(-93+59*f),w+10,h-sy*(184-212*f))
      pen.stroke()
    }
    pen.globalAlpha=1
    pen.globalCompositeOperation='destination-out'
    const fog = pen.createLinearGradient(0,h*.9,0,h)
    fog.addColorStop(0,'#0000'); fog.addColorStop(1,'#000')
    pen.fillStyle=fog;pen.fillRect(0,h*.9,w,h*.1+1)
  }

  function applyTheme(mode) {
    root.dataset.theme = mode
    const label = mode==='dark' ? '切换到浅色模式' : '切换到深色模式'
    theme.setAttribute('aria-label',label)
    theme.title=label
    paint()
  }
  let initial='dark'
  try { if (localStorage.getItem('fuyao.home.theme')==='light') initial='light' } catch {}
  applyTheme(initial)
  theme.addEventListener('click', () => {
    const next = root.dataset.theme==='dark'?'light':'dark'
    applyTheme(next)
    try { localStorage.setItem('fuyao.home.theme',next) } catch {}
  })

  function openMenu(open) {
    bar.classList.toggle('open',open)
    menu.setAttribute('aria-expanded',String(open))
    menu.setAttribute('aria-label',open?'关闭菜单':'打开菜单')
  }
  menu.addEventListener('click',event=>{
    const open=!bar.classList.contains('open')
    openMenu(open)
    // The links precede the toggle in tab order.
    if(open && event.detail===0) nav[0].focus({preventScroll:true})
  })
  document.addEventListener('click',e=>{if(!menu.contains(e.target)) openMenu(false)})
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape' && bar.classList.contains('open')){ openMenu(false);menu.focus() }
  })
  bar.addEventListener('focusout',e=>{if(!bar.contains(e.relatedTarget)) openMenu(false)})
  let last=-1
  function track() {
    bar.classList.toggle('scrolled',scrollY>8)
    const top=bar.offsetHeight+30
    let active=sections.findLastIndex(s=>s.getBoundingClientRect().top<=top+14)
    const bottom=scrollY+innerHeight>=root.scrollHeight-3
    if(bottom) {
      const chosen=nav.findIndex(a=>a.hash===location.hash)
      active=chosen>=0 && sections[chosen].getBoundingClientRect().top>=top-14 ? chosen : nav.length-1
    }
    active=Math.max(active,0)
    if (active===last) return
    nav.forEach((a,i)=>i===active?a.setAttribute('aria-current','location'):a.removeAttribute('aria-current'))
    last=active
  }
  addEventListener('scroll',track,{passive:true})
  addEventListener('hashchange',track)
  addEventListener('resize',()=>{if(innerWidth>740) openMenu(false);track()})
  new ResizeObserver(paint).observe(home)
  track()

  more.addEventListener('click',()=>{
    const open=extras.hidden
    extras.hidden=!open
    more.setAttribute('aria-expanded',String(open))
    more.querySelector('span').textContent=open?'收起项目':'更多项目'
    track()
  })
  for (const el of document.querySelectorAll('.project')) {
    el.addEventListener('click',()=>{
      const {repo,link,text}=el.dataset
      const image=el.querySelector('img')
      $('#project-name').textContent=el.querySelector('strong').textContent
      $('#project-intro').textContent=el.parentNode.querySelector('p').textContent
      $('#tech').textContent=el.parentNode.querySelector('small').textContent
      $('#repo').href='https://github.com/Fuya0/'+repo
      const preview=$('.detail-image img')
      preview.sizes='(max-width:555px) 92vw, 510px'
      preview.srcset=image.srcset
      preview.src=image.src
      links.hidden=!link
      if(link){
        links.querySelector('span').textContent=text
        links.href=link
        links.target=link.startsWith('#')?'_self':'_blank'
      }
      detail.showModal()
      detail.scrollTop=0
    })
  }
  links.addEventListener('click',()=>{if(links.target==='_self')detail.close()})
  detail.addEventListener('click',event=>{
    if(event.target!==detail)return
    const rect=detail.getBoundingClientRect()
    if(event.clientX<rect.left || event.clientX>rect.right || event.clientY<rect.top || event.clientY>rect.bottom) detail.close()
  })

  // Start the first verse when the visitor reaches About.
  function setupVerses() {
    const box = $('.verse')
    const lines = $('.verses')
    const slides = [...lines.children]
    const toggle = box.querySelector('[data-verse="play"]')
    const motion = matchMedia('(prefers-reduced-motion: reduce)')
    let paused = motion.matches
    let index = 0, inView = false, timer, startTouch

    function schedule() {
      clearTimeout(timer)
      if (!paused && inView && !document.hidden) {
        timer = setTimeout(() => show(1), 8000)
      }
    }
    function show(step) {
      slides[index].classList.remove('writing')
      slides[index].hidden = true
      index = (index + step + slides.length) % slides.length
      slides[index].hidden = false
      slides[index].classList.toggle('writing', !paused && !motion.matches)
      $('.verse-count span').textContent = String(index + 1).padStart(2,'0')
      schedule()
    }
    function setPaused(value) {
      paused = value
      toggle.classList.toggle('paused', paused)
      toggle.title = paused ? '播放轮播' : '暂停轮播'
      toggle.setAttribute('aria-label', toggle.title)
      lines.setAttribute('aria-live', paused ? 'polite' : 'off')
      if (paused) slides[index].classList.remove('writing')
      schedule()
    }
    box.querySelector('[data-verse="prev"]').addEventListener('click', () => show(-1))
    box.querySelector('[data-verse="next"]').addEventListener('click', () => show(1))
    toggle.addEventListener('click', () => setPaused(!paused))
    box.addEventListener('keydown', e => {
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault()
        show(e.key === 'ArrowLeft' ? -1 : 1)
      }
    })
    lines.addEventListener('touchstart', e => {
      startTouch = e.touches.length === 1 ? e.touches[0] : null
    }, {passive:true})
    lines.addEventListener('touchend', e => {
      if (!startTouch) return
      const dx = e.changedTouches[0].clientX - startTouch.clientX
      const dy = e.changedTouches[0].clientY - startTouch.clientY
      if (Math.abs(dx) > Math.max(42, 1.5*Math.abs(dy))) show(dx < 0 ? 1 : -1)
      startTouch = null
    }, {passive:true})
    motion.addEventListener('change', () => { if (motion.matches) setPaused(true) })
    document.addEventListener('visibilitychange', schedule)
    setPaused(paused)
    $('.verse-controls').hidden = false
    new IntersectionObserver(([entry]) => {
      inView = entry.intersectionRatio >= .25
      if (inView) show(0)
      else schedule()
    }, {threshold:.25}).observe(box)
  }
  setupVerses()

  let reset
  $('#copy').addEventListener('click',async()=>{
    const mail=$('.contact a')
    const feedback=$('.feedback')
    try {
      await navigator.clipboard.writeText(mail.textContent.trim())
      feedback.textContent='邮箱已复制'
    } catch {
      const range=document.createRange()
      range.selectNodeContents(mail)
      const selection=getSelection()
      selection.removeAllRanges()
      selection.addRange(range)
      feedback.textContent='已选中邮箱，请手动复制'
    }
    clearTimeout(reset)
    reset=setTimeout(()=>{feedback.textContent=''},3000)
  })
})()

// Home page: the castle outside, the courtyard inside, and the visitor's own settings
{
  const $ = id => document.getElementById(id)
  const root = document.documentElement, castle = $('castle'), inside = $('inside'), light = $('light')
  const calm = matchMedia('(prefers-reduced-motion: reduce)')
  const read = k => { try { return localStorage.getItem(k) } catch { return null } }
  const save = (k, v) => { try { localStorage.setItem(k, v) } catch {} }

  // ---------- the gate ----------
  // The address decides where you are, so Back, bookmarks and "PlayRealm home" in the games all work.
  let timers = [], moving = false
  const later = (ms, fn) => timers.push(setTimeout(fn, ms))
  const isIn = () => location.hash.length > 1
  function settle() { // no animation: show the side of the gate that the address names
    timers.forEach(clearTimeout); timers = []; moving = false
    castle.classList.remove('opening'); light.className = ''
    root.classList.toggle('inside', isIn()); root.classList.toggle('outside', !isIn()); root.classList.remove('through')
  }
  function enter() {
    if (moving) return
    history.pushState(null, '', '#games')
    if (calm.matches) { settle(); scrollTo(0, 0); $('games').querySelector('h1').focus(); return }
    moving = true
    castle.classList.add('opening')              // doors swing and the view moves forward
    later(850, () => { light.className = 'on' }) // warm light fills the screen
    later(1400, () => { root.classList.replace('outside', 'inside'); root.classList.add('through'); scrollTo(0, 0); light.className = 'off' })
    later(2300, () => { settle(); $('games').querySelector('h1').focus({ preventScroll: true }) })
  }
  $('open').onclick = e => { e.preventDefault(); enter() }
  castle.querySelector('.gate').onclick = enter
  $('leave').onclick = e => {
    e.preventDefault()
    history.pushState(null, '', location.pathname + location.search)
    settle(); scrollTo(0, 0); $('open').focus({ preventScroll: true })
  }
  addEventListener('popstate', settle)
  // The gate opens a little when pointed at
  for (const el of [$('open'), castle.querySelector('.gate')]) {
    el.addEventListener('pointerenter', () => castle.classList.add('ajar'))
    el.addEventListener('pointerleave', () => castle.classList.remove('ajar'))
  }

  // ---------- depth: nearer layers move more when the pointer moves ----------
  let frame = 0
  castle.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse' || calm.matches || frame) return
    frame = requestAnimationFrame(() => {
      frame = 0
      castle.style.setProperty('--mx', (e.clientX / innerWidth * 2 - 1).toFixed(3))
      castle.style.setProperty('--my', (e.clientY / innerHeight * 2 - 1).toFixed(3))
    })
  })

  // ---------- larger text ----------
  const text = $('text')
  const showText = () => text.setAttribute('aria-pressed', root.classList.contains('big'))
  text.onclick = () => { save('playrealm.text', root.classList.toggle('big') ? 'big' : ''); showText() }
  showText()

  // ---------- seated or standing: handed to each game in its address ----------
  let pose = read('playrealm.pose') === 'standing' ? 'standing' : 'seated', game = ''
  function showPose() {
    document.querySelectorAll('[data-pose]').forEach(b => b.setAttribute('aria-pressed', b.dataset.pose === pose))
    $('start').classList.toggle('standing', pose === 'standing')
    if (game) $('go').href = `play/${game}/index.html?pose=${pose}`
  }
  document.querySelectorAll('[data-pose]').forEach(b => { b.onclick = () => { pose = b.dataset.pose; save('playrealm.pose', pose); showPose() } })
  showPose()

  // ---------- days played this week, Sunday to Saturday, kept in this browser only ----------
  const key = d => [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-')
  function week() {
    const now = new Date(), today = key(now)
    const days = [...Array(7)].map((_, i) => new Date(now.getFullYear(), now.getMonth(), now.getDate() - now.getDay() + i))
    let done = []
    try { done = JSON.parse(read('playrealm.days')) || [] } catch {}
    done = days.map(key).filter(d => done.includes(d))
    return { today, days, done }
  }
  function mark(day, on) { const { done } = week(); save('playrealm.days', JSON.stringify(on ? [...new Set([...done, day])] : done.filter(d => d !== day))) }
  function showWeek() {
    const { today, days, done } = week(), box = $('week')
    const label = document.createElement('span'); label.textContent = 'This week'
    const count = document.createElement('b'); count.textContent = `${done.length} of 7`
    box.replaceChildren(label, ...days.map(d => {
      const k = key(d), b = document.createElement('button'), on = done.includes(k), name = d.toLocaleDateString('en-US', { weekday: 'long' })
      b.type = 'button'; b.textContent = name[0]; b.disabled = k > today
      b.setAttribute('aria-pressed', on); b.setAttribute('aria-label', name + (k === today ? ', today' : '')); b.classList.toggle('today', k === today)
      b.onclick = () => { mark(k, !on); showWeek(); box.querySelectorAll('button')[d.getDay()].focus() }
      return b
    }), count)
  }
  showWeek()
  addEventListener('pageshow', showWeek) // also after coming back from a game
  document.addEventListener('click', e => { if (e.target.closest('a[href*="play/"]:not([data-play])')) mark(week().today, true) })

  // ---------- before a game starts ----------
  const box = $('start')
  document.querySelectorAll('[data-play]').forEach(a => {
    a.onclick = e => {
      if (e.ctrlKey || e.metaKey || e.shiftKey || !box.showModal) return
      e.preventDefault(); game = a.dataset.play
      const door = a.closest('.door')
      $('start-name').textContent = door.querySelector('h2').textContent
      $('start-text').textContent = door.querySelector('p').textContent
      showPose(); box.showModal(); $('go').focus()
    }
  })
  $('later').onclick = () => box.close()
  box.onclick = e => { if (e.target === box) box.close() }
  addEventListener('pageshow', () => { if (box.open) box.close() })
}

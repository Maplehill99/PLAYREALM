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

  // ---------- days played this week, Sunday to Saturday, kept for each player ----------
  const key = d => [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-')
  function week() {
    const now = new Date(), today = key(now)
    const days = [...Array(7)].map((_, i) => new Date(now.getFullYear(), now.getMonth(), now.getDate() - now.getDay() + i))
    const saved = Players.days(), done = days.map(key).filter(d => saved.includes(d))
    return { today, days, done }
  }
  function mark(day, on) { const { done } = week(); Players.setDays(on ? [...new Set([...done, day])] : done.filter(d => d !== day)) }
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
  document.addEventListener('click', e => { if (e.target.closest('a[href*="play/"]:not([data-play])')) mark(week().today, true) })

  // ---------- players ----------
  const board = $('board'), box = $('start'), nameField = $('name-field'), nameBox = $('name')
  const el = (tag, text, cls) => { const e = document.createElement(tag); if (text) e.textContent = text; if (cls) e.className = cls; return e }
  const button = (text, act, cls) => { const b = el('button', text, cls); b.type = 'button'; b.onclick = act; return b }
  const games = {}
  document.querySelectorAll('[data-play]').forEach(a => { games[a.dataset.play] = a.closest('.door').querySelector('h2').textContent })
  let typing = false, asking = '' // a new name is being typed; the player whose removal is being confirmed

  function showPlayers() {
    const now = Players.current(), all = Players.all(), who = $('who')
    who.replaceChildren(...(now ? [el('span', now.name), el('b', Players.num(Players.total(now)) + ' points')] : [el('span', all.length ? 'Choose a player' : 'Add your name')]))
    // the list of points
    $('list').replaceChildren(...all.map((p, i) => {
      const li = el('li'), on = now?.id === p.id
      const pick = button('', () => { Players.pick(on ? null : p.id); asking = ''; showPlayers(); $('list').children[i].querySelector('button').focus() }, 'pick')
      const each = Object.entries(games).filter(([k]) => p.points[k]).map(([k, n]) => `${n} ${Players.num(p.points[k])}`).join(' · ')
      const name = el('span', p.name, 'name'); if (on) name.append(el('i', 'Playing now'))
      pick.append(el('span', String(i + 1), 'rank'), name, el('b', Players.num(Players.total(p))), el('small', each || 'No points yet'))
      pick.setAttribute('aria-pressed', on)
      li.append(pick)
      if (asking === p.id) {
        const sure = el('div', '', 'sure')
        const yes = button('Remove', () => { Players.remove(p.id); asking = ''; showPlayers(); $('new-name').focus() })
        sure.append(el('span', `Remove ${p.name} and their points?`), yes, button('Keep', () => { asking = ''; showPlayers() }))
        li.append(sure)
      } else {
        const x = button('×', () => { asking = p.id; showPlayers(); $('list').querySelector('.sure button').focus() }, 'x')
        x.setAttribute('aria-label', 'Remove ' + p.name); li.append(x)
      }
      return li
    }))
    // the same choice, just before a game
    $('chips').replaceChildren(...all.map(p => {
      const b = button(p.name, () => { typing = false; nameBox.value = ''; Players.pick(now?.id === p.id ? null : p.id); showPlayers() })
      b.setAttribute('aria-pressed', !typing && now?.id === p.id); return b
    }))
    if (all.length && all.length < Players.MAX) {
      const b = button('New name', () => { typing = !typing; nameBox.value = ''; showPlayers(); if (typing) nameBox.focus() })
      b.setAttribute('aria-pressed', typing); $('chips').append(b)
    }
    nameField.hidden = all.length > 0 && !typing
    showWeek()
  }
  $('who').onclick = () => { asking = ''; $('full').textContent = ''; showPlayers(); board.showModal(); if (!Players.all().length) $('new-name').focus() }
  $('add').onsubmit = e => {
    e.preventDefault()
    const box = $('new-name'), made = Players.add(box.value)
    $('full').textContent = made || !box.value.trim() ? '' : `There is room for ${Players.MAX} players. Remove one to add another.`
    if (made) box.value = ''
    showPlayers(); box.focus()
  }
  $('close').onclick = () => board.close()
  board.onclick = e => { if (e.target === board) board.close() }
  $('go').addEventListener('click', () => { if (!nameField.hidden) Players.add(nameBox.value) }) // before the day is ticked below
  nameBox.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); $('go').click() } }
  showPlayers()
  addEventListener('pageshow', showPlayers) // also after coming back from a game

  // ---------- before a game starts ----------
  document.querySelectorAll('[data-play]').forEach(a => {
    a.onclick = e => {
      if (e.ctrlKey || e.metaKey || e.shiftKey || !box.showModal) return
      e.preventDefault(); game = a.dataset.play
      const door = a.closest('.door')
      $('start-name').textContent = door.querySelector('h2').textContent
      $('start-text').textContent = door.querySelector('p').textContent
      typing = false; nameBox.value = ''; showPlayers()
      showPose(); box.showModal(); $('go').focus()
    }
  })
  $('later').onclick = () => box.close()
  box.onclick = e => { if (e.target === box) box.close() }
  addEventListener('pageshow', () => { if (box.open) box.close() })
}

{
  const C = window.PLAYREALM
  const $ = id => document.getElementById(id)
  const https = u => { try { return new URL(u).protocol === 'https:' } catch { return false } }
  const all = (sel, fn) => document.querySelectorAll(sel).forEach(fn)

  // Links to sections of the old home page now lead to the classic games
  if ($('orchard') && ['#adrenaline', '#wellness'].includes(location.hash)) location.replace('games.html' + location.hash)

  // Draft bar, for the site owner only
  if (C.draft) {
    const bar = document.createElement('div'); bar.id = 'draft'
    const text = document.createElement('span')
    const todo = [!https(C.stripePaymentLink) && 'Stripe 付款链接', !https(C.stripePortalLink) && '管理会员链接', !C.supportEmail && '客服邮箱', !C.companyName && '公司名称'].filter(Boolean)
    text.textContent = '初稿' + (todo.length ? '，还缺：' + todo.join('、') : '，资料已填齐')
    bar.append(text)
    const reset = document.createElement('button')
    reset.type = 'button'; reset.id = 'reset-trial'; reset.textContent = '重置 Tai Chi 免费体验'
    reset.onclick = () => { try { localStorage.removeItem('playrealm.taichi.free'); localStorage.removeItem('playrealm.member') } catch {} reset.textContent = '已重置' }
    bar.append(reset)
    document.body.prepend(bar)
  }

  // Games menu: opens on click, tap or Enter; closes on Escape, on a click elsewhere, or when focus moves on
  const menu = $('games-menu'), opener = $('games-button')
  const showMenu = open => { menu.hidden = !open; opener.setAttribute('aria-expanded', open) }
  opener.onclick = () => showMenu(menu.hidden)
  document.addEventListener('click', e => { if (!opener.parentElement.contains(e.target)) showMenu(false) })
  opener.parentElement.addEventListener('focusout', e => { if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) showMenu(false) })
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !menu.hidden) { showMenu(false); opener.focus() } })

  // Payment and account links. Without a link the button explains itself and charges nothing.
  if ($('join')) {
    if (https(C.stripePaymentLink)) $('join').href = C.stripePaymentLink
    else $('join').onclick = e => { e.preventDefault(); $('soon').hidden = false }
  }
  all('[data-portal]', a => {
    if (https(C.stripePortalLink)) { a.href = C.stripePortalLink; return }
    if ($('portal-soon')) { a.href = '#members'; a.addEventListener('click', () => { $('portal-soon').hidden = false }) }
    else a.href = 'index.html#members'
  })
  // Opening the member page lets this browser play Tai Chi Flow without the free-session limit
  if ($('member-page')) { try { localStorage.setItem('playrealm.member', 'yes') } catch {} }
  all('[data-email]', el => {
    if (C.supportEmail) {
      const a = document.createElement('a'); a.href = 'mailto:' + C.supportEmail; a.textContent = C.supportEmail; el.replaceChildren(a)
    } else { el.textContent = 'support email to be added'; el.className = 'fill' }
  })
  all('[data-company]', el => { if (C.companyName) el.textContent = C.companyName; else { el.textContent = 'company name to be added'; el.className = 'fill' } })
  all('[data-year]', el => { el.textContent = new Date().getFullYear() })

  // The three apples in the picture can be picked
  const orchard = $('orchard')
  if (orchard) {
    // Touch screens tap, computers click
    const invite = `Try it! ${matchMedia('(hover: none)').matches ? 'Tap' : 'Click'} an apple to pick it.`
    $('count').textContent = invite
    const apple = id => `<svg viewBox="0 0 100 100" aria-hidden="true"><radialGradient id="${id}" cx="33%" cy="27%" r="76%"><stop stop-color="#ff9f67"/><stop offset=".55" stop-color="#ed3122"/><stop offset="1" stop-color="#9f0e18"/></radialGradient><path fill="url(#${id})" d="M50 30C14 11 -3 50 22 85Q32 99 50 93Q69 99 79 84C103 45 84 12 50 30"/><path d="M50 32Q51 17 40 9" stroke="#704222" fill="none" stroke-width="6" stroke-linecap="round"/><path d="M51 28Q56 2 86 7Q78 34 51 28" fill="#448a2b"/><path d="M23 52Q24 42 33 39" stroke="#fff" opacity=".65" stroke-width="6" fill="none" stroke-linecap="round"/></svg>`
    const spots = [[20, 42], [46, 22], [66, 45]]
    let picked = 0
    spots.forEach(([x, y], i) => {
      const b = document.createElement('button')
      b.type = 'button'; b.className = 'apple'; b.setAttribute('aria-label', 'Pick an apple'); b.innerHTML = apple('ap' + i)
      b.style.left = x + '%'; b.style.top = y + '%'
      b.onclick = () => {
        if (b.disabled) return
        b.disabled = true; b.classList.add('in-basket'); picked++
        $('count').textContent = picked + ' of 3 picked'
        if (picked === 3) setTimeout(() => { $('count').hidden = true; $('cheer').hidden = false }, 750)
      }
      orchard.append(b)
    })
    $('again').onclick = () => {
      picked = 0; $('cheer').hidden = true; $('count').hidden = false; $('count').textContent = invite
      all('#orchard .in-basket', q => { q.disabled = false; q.classList.remove('in-basket') })
    }
  }
}

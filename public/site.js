// Shared by every page of the site (not by the games)
{
  const C = window.PLAYREALM
  const $ = id => document.getElementById(id)
  const all = (sel, fn) => document.querySelectorAll(sel).forEach(fn)

  // Links to sections of the old home page now lead to the classic games
  if ($('castle') && ['#adrenaline', '#wellness'].includes(location.hash)) location.replace('games.html' + location.hash)

  // Larger text, chosen on the home page
  try { document.documentElement.classList.toggle('big', localStorage.getItem('playrealm.text') === 'big') } catch {}

  // Games menu: opens on click, tap or Enter; closes on Escape, on a click elsewhere, or when focus moves on
  const menu = $('games-menu'), opener = $('games-button')
  const showMenu = open => { menu.hidden = !open; opener.setAttribute('aria-expanded', open) }
  opener.onclick = () => showMenu(menu.hidden)
  document.addEventListener('click', e => { if (!opener.parentElement.contains(e.target)) showMenu(false) })
  opener.parentElement.addEventListener('focusout', e => { if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) showMenu(false) })
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !menu.hidden) { showMenu(false); opener.focus() } })

  all('[data-email]', el => {
    const a = document.createElement('a'); a.href = 'mailto:' + C.supportEmail; a.textContent = C.supportEmail; el.replaceChildren(a)
  })
  all('[data-company]', el => { el.textContent = C.companyName })
  all('[data-year]', el => { el.textContent = new Date().getFullYear() })
}

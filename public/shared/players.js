// Player names, points and days played. Everything is kept in this browser; nothing is sent anywhere.
window.Players = (() => {
  const KEY = 'playrealm.players', MAX = 12
  const load = () => {
    try { const d = JSON.parse(localStorage.getItem(KEY)); if (d && Array.isArray(d.list)) return d } catch {}
    return { now: null, list: [] }
  }
  const save = d => { try { localStorage.setItem(KEY, JSON.stringify(d)); return true } catch { return false } }
  const total = p => Object.values(p.points).reduce((a, b) => a + b, 0)
  const find = (d, id) => d.list.find(p => p.id === id) || null
  const num = n => n.toLocaleString('en-US')
  const esc = s => s.replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';')
  const guestDays = () => { try { return JSON.parse(localStorage.getItem('playrealm.days')) || [] } catch { return [] } }

  const api = {
    MAX, total, num,
    // Highest score first
    all: () => load().list.sort((a, b) => total(b) - total(a)),
    current: () => { const d = load(); return find(d, d.now) },
    // Typing a name that is already there picks that player instead of making a second one
    add(name) {
      name = name.trim().replace(/\s+/g, ' ').slice(0, 16)
      if (!name) return null
      const d = load()
      let p = d.list.find(q => q.name.toLowerCase() === name.toLowerCase())
      if (!p) {
        if (d.list.length >= MAX) return null
        // The first player takes over the days ticked before there were names
        p = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), name, points: {}, days: d.list.length ? [] : guestDays() }
        d.list.push(p)
      }
      d.now = p.id
      return save(d) ? p : null
    },
    pick(id) { const d = load(); d.now = find(d, id) ? id : null; save(d) },
    remove(id) { const d = load(); d.list = d.list.filter(p => p.id !== id); if (d.now === id) d.now = null; save(d) },
    days: () => api.current()?.days || (api.current() ? [] : guestDays()),
    setDays(days) {
      const d = load(), p = find(d, d.now)
      if (p) { p.days = days; save(d) } else try { localStorage.setItem('playrealm.days', JSON.stringify(days)) } catch {}
    },
    // Called by a game at the end of a round. Returns one line of HTML for its results page.
    award(game, points) {
      points = Math.max(0, Math.round(points)) || 0
      const d = load(), p = find(d, d.now)
      if (!p) return points ? `<b>${num(points)} points.</b> Add your name on the PlayRealm home page to keep your points next time.` : ''
      p.points[game] = (p.points[game] || 0) + points
      save(d)
      return `<b>+${num(points)} points for ${esc(p.name)}</b> · ${num(total(p))} in all`
    }
  }
  return api
})()

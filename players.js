'use strict';
(() => {
  const api = (window.NAMJOON_SITE?.apiBase || '').replace(/\/$/, '');
  const form = document.getElementById('player-search');
  const status = document.getElementById('player-status');
  const results = document.getElementById('player-results');
  const profile = document.getElementById('player-profile');
  const signIn = document.getElementById('player-signin');
  const images = new Set();
  let request;

  function element(tag, text, className) {
    const node = document.createElement(tag);
    if (text !== undefined) node.textContent = text;
    if (className) node.className = className;
    return node;
  }

  function reset() {
    request?.abort();
    for (const url of images) URL.revokeObjectURL(url);
    images.clear();
    profile.replaceChildren();
    profile.hidden = true;
    results.replaceChildren();
    status.textContent = '';
  }

  async function get(path, signal) {
    const token = sessionStorage.getItem('namjoon_session');
    if (!token) throw new Error('Please sign in with Discord.');
    if (!api) throw new Error('The live service is unavailable.');
    const response = await fetch(api + path, {
      headers: {Authorization: 'Bearer ' + token}, cache: 'no-store', credentials: 'omit', signal,
    });
    if (response.status === 401 && !signal.aborted) {
      if (sessionStorage.getItem('namjoon_session') === token) sessionStorage.removeItem('namjoon_session');
      throw new Error('Your session expired. Please sign in again.');
    }
    if (response.status === 404) throw new Error('This profile is unavailable or private.');
    if (!response.ok) throw new Error('Player profiles are temporarily unavailable.');
    return response;
  }

  function artwork(path, alt, className, signal) {
    const image = element('img', undefined, className);
    image.alt = alt;
    image.onerror = () => image.remove();
    if (path.startsWith('/api/')) {
      get(path, signal).then(response => response.blob()).then(blob => {
        if (signal.aborted) return;
        image.src = URL.createObjectURL(blob);
        images.add(image.src);
      }).catch(() => image.remove());
    } else {
      image.src = path;
    }
    return image;
  }

  function render(data, signal) {
    if (data.banner) profile.append(artwork(data.banner, '', 'profile-banner', signal));
    const identity = element('div', undefined, 'identity');
    if (data.avatar) identity.append(artwork(data.avatar, '', 'avatar', signal));
    const name = element('div');
    name.append(element('h2', data.player.name), element('p', data.titles.join(' · '), 'titles'));
    identity.append(name);
    profile.append(identity);
    const metrics = element('div', undefined, 'stat-grid');
    for (const [label, value] of [
      ['Level', data.progression.level], ['Cards owned', data.owned_cards],
      ['Packs opened', data.stats.packs_opened], ['Cards pulled', data.stats.total_cards_pulled],
      ['Unique variants pulled', data.stats.unique_cards_pulled], ['Lifetime XP', data.stats.total_xp],
    ]) {
      const metric = element('div', undefined, 'stat');
      metric.append(element('strong', Number(value).toLocaleString()), element('span', label));
      metrics.append(metric);
    }
    profile.append(metrics, element('h3', 'Badges'));
    const badges = element('div', undefined, 'badge-list');
    for (const badge of data.badges) {
      const item = element('span', undefined, 'badge');
      item.title = badge.description;
      if (badge.image) item.append(artwork(badge.image, '', '', signal));
      item.append(element('span', badge.name));
      badges.append(item);
    }
    if (!data.badges.length) badges.append(element('p', 'No badges yet.', 'muted'));
    profile.append(badges, element('h3', 'Showcase'));
    const cards = element('div', undefined, 'grid showcase-grid');
    for (const card of data.showcase) {
      const tile = element('article', undefined, 'panel');
      tile.append(artwork(card.image, card.name, 'player-showcase-art', signal),
        element('h4', card.name), element('p', `${card.rarity.replaceAll('_', ' ')} · #${card.serial}`, 'muted'));
      cards.append(tile);
    }
    if (!data.showcase.length) cards.append(element('p', 'No showcase cards yet.', 'muted'));
    profile.append(cards);
    profile.hidden = false;
  }

  async function load() {
    reset();
    const params = new URLSearchParams(location.search);
    const id = params.get('id');
    const query = params.get('q') || '';
    form.elements.name.value = query;
    signIn.hidden = Boolean(sessionStorage.getItem('namjoon_session'));
    form.hidden = !signIn.hidden;
    if (!signIn.hidden || (!id && !query)) return;
    request = new AbortController();
    const {signal} = request;
    status.textContent = id ? 'Loading profile…' : 'Searching…';
    try {
      if (id && !/^\d{1,19}$/.test(id)) throw new Error('This profile is unavailable.');
      const path = id ? '/' + id : '?q=' + encodeURIComponent(query);
      const response = await get('/api/me/players' + path, signal);
      const data = await response.json();
      if (signal.aborted) return;
      status.textContent = '';
      if (id) {
        render(data, signal);
      } else {
        status.textContent = data.players.length ? 'Matching players' : 'No shared profiles match that name.';
        for (const player of data.players) {
          const row = element('li');
          const link = element('a', player.name);
          link.href = '?id=' + encodeURIComponent(player.id) + '&q=' + encodeURIComponent(query);
          row.append(link);
          results.append(row);
        }
      }
    } catch (error) {
      if (signal.aborted) return;
      signIn.hidden = Boolean(sessionStorage.getItem('namjoon_session'));
      form.hidden = !signIn.hidden;
      status.textContent = error.message;
    }
  }

  form.addEventListener('submit', event => {
    event.preventDefault();
    const query = form.elements.name.value.trim();
    if (query.length < 2) return;
    history.pushState(null, '', '?q=' + encodeURIComponent(query));
    void load();
  });
  window.addEventListener('popstate', load);
  window.addEventListener('pagehide', reset);
  window.addEventListener('pageshow', load);
})();

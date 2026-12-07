(() => {
  const root = document.querySelector('[data-frame-catalogue]');
  if (!root) return;

  const home = root.dataset.frameCatalogue === 'home';
  const api = (window.NAMJOON_SITE?.apiBase || '').replace(/\/$/, '');
  const status = root.querySelector('[role="status"]');
  const grid = root.querySelector('.frame-grid');
  const featured = ['Now Playing', 'BT21', 'Meow!'];

  function element(tag, className, text) {
    const node = document.createElement(tag);
    node.className = className;
    if (text) node.textContent = text;
    return node;
  }

  function artwork(frame, decorative = false) {
    const tile = element('div', 'frame-tile');
    const image = element('img', 'frame-art');
    image.src = api + frame.image;
    image.alt = decorative ? '' : frame.name + ' frame';
    image.loading = 'lazy';
    image.decoding = 'async';
    image.width = 360;
    image.height = 540;
    tile.append(image);
    return tile;
  }

  function collectionCard(collection) {
    const link = element('a', 'frame-collection');
    link.href = './frames.html?' + new URLSearchParams({ collection: collection.name });
    const stack = element('div', 'frame-stack');
    const preview = collection.frames.filter(frame => frame.image).slice(0, 3);
    stack.setAttribute('aria-hidden', 'true');
    stack.dataset.count = preview.length;
    stack.append(...preview.map(frame => artwork(frame, true)));
    if (!preview.length) stack.append(element('span', 'frame-art-unavailable', 'No artwork preview'));
    const caption = element('div', 'frame-caption');
    caption.append(element('h3', '', collection.name));
    link.append(stack, caption);
    return link;
  }

  function frameCard(frame) {
    const card = element('article', 'frame-design');
    const stage = element('div', 'frame-stage');
    stage.append(frame.image ? artwork(frame) :
      element('span', 'frame-art-unavailable', 'Artwork unavailable'));
    const caption = element('div', 'frame-caption');
    caption.append(element('h3', '', frame.name), element('code', '', frame.code),
      element('p', '', frame.description));
    if (frame.static_image && frame.image) {
      const toggle = element('button', 'btn', 'Preview Static');
      const image = stage.querySelector('img');
      let still = false;
      toggle.type = 'button';
      toggle.onclick = () => {
        still = !still;
        image.src = api + (still ? frame.static_image : frame.image);
        toggle.textContent = still ? 'Preview Animation' : 'Preview Static';
      };
      caption.append(toggle);
    }
    card.append(stage, caption);
    return card;
  }

  async function load() {
    try {
      if (!api) throw Error('Missing API');
      const response = await fetch(api + '/api/frame-catalogue', { credentials: 'omit' });
      if (!response.ok) throw Error('Could not load frame catalogue');
      const payload = await response.json();
      const collections = payload.collections.filter(collection => collection.name !== 'Retired frames');
      const requested = home ? null : new URLSearchParams(location.search).get('collection');
      if (requested !== null) {
        const selected = collections.find(collection => collection.name === requested);
        root.querySelector('.frame-back').hidden = false;
        if (!selected) {
          status.textContent = 'This collection is unavailable.';
          return;
        }
        root.querySelector('h1').textContent = selected.name;
        const credit = root.querySelector('[data-bt21-credit]');
        if (credit) credit.hidden = selected.name !== 'BT21';
        document.title = selected.name + ' frames — NamjoonBot';
        grid.classList.add('frame-design-grid');
        grid.replaceChildren(...selected.frames.map(frameCard));
      } else {
        const ordered = [
          ...featured.map(name => collections.find(collection => collection.name === name)).filter(Boolean),
          ...collections.filter(collection => !featured.includes(collection.name)),
        ];
        grid.replaceChildren(...(home ? ordered.slice(0, 3) : ordered).map(collectionCard));
      }
      status.hidden = grid.hasChildNodes();
      status.textContent = status.hidden ? '' : 'No frames are available yet.';
    } catch {
      status.textContent = 'Frame collections are temporarily unavailable.';
    }
  }

  load();
})();

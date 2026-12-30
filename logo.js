// Turns the teacher's picture into a logo ready to print: on white, without empty edges. Nothing leaves the browser.
(function () {
  'use strict';

  const TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml'];
  const WORK = 1600, KEEP = 700, WHITE = 244;

  const read = (file, how) => new Promise((ok, no) => {
    const r = new FileReader();
    r.onload = () => ok(r.result); r.onerror = no; r[how](file);
  });

  // Some SVG files give only a shape, not a size, and some browsers then cannot draw them.
  async function svgUrl(file) {
    const svg = new DOMParser().parseFromString(await read(file, 'readAsText'), 'image/svg+xml').documentElement;
    const size = (k) => { const v = svg.getAttribute(k) || ''; return v.includes('%') ? 0 : parseFloat(v) || 0; };
    const box = (svg.getAttribute('viewBox') || '').trim().split(/[\s,]+/).map(Number);
    const w = size('width') || box[2] || 300, h = size('height') || box[3] || 150, s = WORK / Math.max(w, h);
    if (box.length !== 4) svg.setAttribute('viewBox', '0 0 ' + w + ' ' + h);
    svg.setAttribute('width', w * s); svg.setAttribute('height', h * s);
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(svg));
  }

  function draw(source, x, y, w, h, max) {
    const s = Math.min(1, max / Math.max(w, h));
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(w * s)); c.height = Math.max(1, Math.round(h * s));
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, c.width, c.height);
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(source, x, y, w, h, 0, 0, c.width, c.height);
    return c;
  }

  // The part of the picture that is not white.
  function inked(c) {
    const { width, height } = c, d = c.getContext('2d').getImageData(0, 0, width, height).data;
    let left = width, top = height, right = -1, bottom = -1;
    for (let y = 0, i = 0; y < height; y++) for (let x = 0; x < width; x++, i += 4) {
      if (d[i] >= WHITE && d[i + 1] >= WHITE && d[i + 2] >= WHITE) continue;
      if (x < left) left = x; if (x > right) right = x; if (y < top) top = y; if (y > bottom) bottom = y;
    }
    if (right < 0) throw new Error('white');
    return [left, top, right - left + 1, bottom - top + 1];
  }

  window.readLogo = async function (file) {
    if (!TYPES.includes(file.type)) throw new Error('type');
    const img = new Image();
    img.src = file.type === 'image/svg+xml' ? await svgUrl(file) : await read(file, 'readAsDataURL');
    await img.decode();
    const page = draw(img, 0, 0, img.naturalWidth, img.naturalHeight, WORK);
    return draw(page, ...inked(page), KEEP).toDataURL('image/jpeg', 0.92);
  };
})();

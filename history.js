// Automatic copies of the class, kept in this browser only. One stored item per copy.
(function () {
  'use strict';

  const PREFIX = 'erm-history-', MAX = 30;
  const today = (ms) => new Date(ms).toDateString();
  let open = null; // the copy that is still being updated

  function list() {
    const all = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!key.startsWith(PREFIX)) continue;
      try { all.push(Object.assign(JSON.parse(localStorage.getItem(key)), { key })); } catch (e) { /* skip a damaged copy */ }
    }
    return all.sort((a, b) => b.saved - a.saved);
  }

  // Remove the oldest copy, but never the one being written.
  function dropOldest(keep) {
    const old = list().filter((h) => h.key !== keep).pop();
    if (old) localStorage.removeItem(old.key);
    return !!old;
  }

  // Store an item, making room by dropping old copies when the browser is full.
  function put(key, text) {
    for (;;) {
      try { localStorage.setItem(key, text); return; }
      catch (e) { if (!dropOldest(key)) throw e; }
    }
  }

  // The same class, report and day keep updating one copy. Anything else starts a new one.
  function record(settings, students) {
    if (!students.some((s) => s.name.trim())) return;
    const data = JSON.stringify([settings, students]);
    const copies = list();
    if (copies.some((h) => JSON.stringify([h.settings, h.students]) === data)) return;
    const now = Date.now(), report = settings.level + settings.type;
    if (!open || open.report !== report || open.day !== today(now)) {
      open = { key: PREFIX + now + '-' + Math.random().toString(36).slice(2, 6), report, day: today(now) };
      for (let n = copies.length; n >= MAX; n--) dropOldest(open.key);
    }
    put(open.key, JSON.stringify({ saved: now, settings, students }));
  }

  // After a reload, carry on with today's copy of this class.
  function resume(settings, students) {
    const data = JSON.stringify([settings, students]);
    const h = list().find((c) => JSON.stringify([c.settings, c.students]) === data);
    if (h && today(h.saved) === today(Date.now())) open = { key: h.key, report: settings.level + settings.type, day: today(h.saved) };
  }

  function remove(key) {
    localStorage.removeItem(key);
    if (open && open.key === key) open = null;
  }

  window.ClassHistory = { list, put, record, resume, remove, startNew: () => { open = null; } };
})();

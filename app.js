(function () {
  'use strict';

  const STORE_KEY = 'erm-class-v1';
  const R = window.Report, H = window.ClassHistory;
  const $ = (id) => document.getElementById(id);

  // ---------- State ----------

  const blankState = () => ({
    settings: {
      level: 1, type: 'final', project: '', semester: '', term: '', year: '', period: '',
      instructor: '', countersignTitle: 'School Principal', countersignName: '', logo: null,
    },
    students: [],
    selected: null,
    step: 'details',
  });

  // Each student keeps midterm levels and final scores side by side, so one class makes both reports.
  function fullStudent(s) {
    const blank = newStudent();
    return Object.assign(blank, s, { scores: Object.assign(blank.scores, s.scores || {}), levels: Object.assign(blank.levels, s.levels || {}) });
  }

  // The reports this page can make.
  const LEVELS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
  const REPORTS = LEVELS.flatMap((n) => [[n, 'midterm'], [n, 'final']]);
  const isMidterm = () => state.settings.type === 'midterm';
  // These take the settings of a copy from History too; without them they use the class on the page.
  const reportName = (set = state.settings) => 'Level ' + set.level + (set.type === 'midterm' ? ' Midterm Report' : ' Final Report');
  const evaluate = (st, set = state.settings) => R.evaluate(st, set.level, set.type);

  let state = blankState();
  let addingClass = false;
  try {
    const saved = JSON.parse(localStorage.getItem(STORE_KEY) || 'null');
    if (saved && saved.settings && Array.isArray(saved.students)) {
      state = Object.assign(blankState(), saved);
      state.settings = Object.assign(blankState().settings, saved.settings);
      state.students = saved.students.map(fullStudent);
    }
  } catch (e) { /* start fresh */ }

  let saveTimer = null, historyTimer = null;
  const cannotSave = () => toast('This browser could not save your work. Download your reports before you close it.');
  function saveNow() {
    clearTimeout(saveTimer); saveTimer = null;
    try { H.put(STORE_KEY, JSON.stringify(state)); return true; } catch (e) { cannotSave(); return false; }
  }
  function historyNow() {
    clearTimeout(historyTimer); historyTimer = null;
    try { H.record(state.settings, state.students); return true; } catch (e) { cannotSave(); return false; }
  }
  // Moving around the page is remembered, but only real changes make a History copy.
  function savePlace() { clearTimeout(saveTimer); saveTimer = setTimeout(saveNow, 250); }
  function save() {
    savePlace();
    clearTimeout(historyTimer); historyTimer = setTimeout(historyNow, 1500);
  }
  // Leaving the page keeps the last words typed.
  function saveBeforeLeaving() { if (saveTimer) saveNow(); if (historyTimer) historyNow(); }
  window.addEventListener('pagehide', saveBeforeLeaving);
  document.addEventListener('visibilitychange', () => { if (document.hidden) saveBeforeLeaving(); });

  function uid() { return Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4); }
  function newStudent(name = '', sid = '') {
    return {
      id: uid(), name, sid,
      scores: { written: '', oral: '', rl: '', c21: '' }, comment: '',
      levels: { written: '', oral: '', rl: '', c21: '' }, midComment: '',
    };
  }
  const current = () => state.students.find((s) => s.id === state.selected) || null;

  // ---------- Small helpers ----------

  let toastTimer = null;
  function toast(msg, ms = 3200) {
    const t = $('toast');
    t.textContent = msg; t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { t.hidden = true; }, ms);
  }

  function saveBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = filename; a.rel = 'noopener';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  }

  // Nothing downloads, opens or clears until the teacher says yes in this window.
  function ask(title, text, yes) {
    const d = $('askDialog');
    $('askTitle').textContent = title; $('askText').textContent = text; $('askYes').textContent = yes;
    return new Promise((done) => {
      const end = (answer) => { d.onclose = null; if (d.open) d.close(); done(answer); };
      $('askYes').onclick = () => end(true);
      $('askNo').onclick = () => end(false);
      // A late signal from the window before this one must not close it.
      d.onclose = () => { if (!d.open) end(false); };
      d.showModal();
    });
  }
  const REPLACES = 'It replaces the class on this page. History keeps the old one.';

  const safeName = (s) => String(s || '').replace(/[\\/:*?"<>|]+/g, '').replace(/\s+/g, ' ').trim();
  const reportFileName = (st, set) => (safeName(st.name) || 'Student') + ' – ' + reportName(set) + '.pdf';
  const hasArabic = (s) => /[؀-ۿݐ-ݿﭐ-﷿ﹰ-﻿]/.test(s || '');

  function status(st, set = state.settings) {
    const ev = evaluate(st, set);
    if (ev.anyInvalid) return { cls: 'bad', label: 'Check scores', ev };
    if (!ev.hasName) return { cls: 'todo', label: 'No name', ev };
    if (hasArabic(st.name)) return { cls: 'bad', label: 'English name', ev };
    if (!ev.scoresComplete) return { cls: 'todo', label: set.type === 'midterm' ? 'Levels missing' : 'Scores missing', ev };
    return { cls: 'ok', label: 'Ready', ev };
  }

  // ---------- Steps ----------

  function showStep(step, scroll = true) {
    state.step = step; savePlace();
    document.querySelectorAll('[data-panel]').forEach((p) => { p.hidden = p.dataset.panel !== step; });
    document.querySelectorAll('[data-step]').forEach((b) => {
      if (b.dataset.step === step) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
    });
    addingClass = false; renderWays();
    if (step === 'download') renderDownload();
    if (step === 'history') { if (historyTimer) historyNow(); renderHistory(); } // a deleted copy must not come back
    if (scroll) $('step-' + step).scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  document.querySelectorAll('[data-step]').forEach((b) => b.addEventListener('click', () => showStep(b.dataset.step)));
  document.querySelectorAll('[data-goto]').forEach((b) => b.addEventListener('click', () => showStep(b.dataset.goto)));

  // ---------- Theme and text size ----------

  function markTheme() {
    const t = document.documentElement.dataset.theme ||
      (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
    document.querySelectorAll('[data-theme-set]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.themeSet === t)));
  }
  document.querySelectorAll('[data-theme-set]').forEach((b) => b.addEventListener('click', () => {
    document.documentElement.dataset.theme = b.dataset.themeSet;
    try { localStorage.setItem('erm-theme', b.dataset.themeSet); } catch (e) {}
    markTheme();
  }));
  markTheme();
  document.querySelectorAll('[data-text]').forEach((b) => b.addEventListener('click', () => {
    const now = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
    const next = Math.min(22, Math.max(14, now + Number(b.dataset.text) * 2));
    document.documentElement.style.fontSize = next + 'px';
    try { localStorage.setItem('erm-text', String(next)); } catch (e) {}
  }));

  // ---------- Step 1: class details ----------

  const settingFields = ['project', 'semester', 'term', 'year', 'period', 'instructor', 'countersignTitle', 'countersignName'];
  const titleText = () => R.titleFor(state.settings);
  LEVELS.forEach((n) => $('level').add(new Option('Level ' + n, n)));
  ['level', 'type'].forEach((id) => $(id).addEventListener('change', () => {
    state.settings.level = Number($('level').value); state.settings.type = $('type').value;
    fillPeriod(); save(); renderAll();
  }));
  // The dates follow the term and the report, until the teacher types other dates.
  function fillPeriod() {
    const s = state.settings;
    const known = Object.values(window.TERMS).flatMap((y) => Object.values(y)).flatMap((t) => [t[1], t[2]].map((end) => t[0] + ' – ' + end + ' ' + t[3]));
    if (s.period && !known.includes(s.period)) return;
    s.period = window.periodFor(s) || s.period;
  }
  // Parts of the page that only a final report uses are marked data-final.
  function renderReportType() {
    $('level').value = state.settings.level; $('type').value = state.settings.type;
    $('brandSub').textContent = 'EPP · ' + reportName();
    document.querySelectorAll('[data-final]').forEach((el) => { el.hidden = isMidterm(); });
    document.querySelectorAll('[data-midterm]').forEach((el) => { el.hidden = !isMidterm(); });
    $('studentsSoft').textContent = isMidterm() ? 'and levels' : 'and scores';
    $('navStep2').textContent = isMidterm() ? 'Students and levels' : 'Students and scores';
    buildScoreRows();
  }
  function renderDetails() {
    settingFields.forEach((f) => { $(f).value = state.settings[f] || ''; });
    $('titlePreview').textContent = titleText();
    $('logoPreview').src = state.settings.logo || 'assets/school-mksgt.jpg';
    $('logoReset').hidden = !state.settings.logo;
    $('logoLabel').textContent = state.settings.logo ? 'Change' : 'Upload your logo';
  }
  settingFields.forEach((f) => $(f).addEventListener('input', () => {
    state.settings[f] = $(f).value;
    if (f === 'term' || f === 'year') { fillPeriod(); $('period').value = state.settings.period; }
    $('titlePreview').textContent = titleText();
    save();
  }));

  async function useLogo(file) {
    if (!file) return;
    try { state.settings.logo = await window.readLogo(file); save(); renderDetails(); }
    catch (e) { toast(e.message === 'white' ? 'This logo is white, so it would not show on paper.' : 'Please choose a PNG or JPG picture.'); }
  }
  $('logoFile').addEventListener('change', (e) => {
    const file = e.target.files && e.target.files[0];
    e.target.value = '';
    useLogo(file);
  });
  const logoDrop = $('logoDrop');
  ['dragover', 'dragleave', 'drop'].forEach((type) => logoDrop.addEventListener(type, () => logoDrop.classList.toggle('over', type === 'dragover')));
  logoDrop.addEventListener('drop', (e) => useLogo(e.dataTransfer.files[0]));
  // A picture dropped beside the box must not replace the page.
  ['dragover', 'drop'].forEach((type) => document.addEventListener(type, (e) => e.preventDefault()));
  $('logoReset').addEventListener('click', () => { state.settings.logo = null; save(); renderDetails(); });

  // ---------- Step 2: students ----------

  function renderList() {
    const list = $('studentList');
    list.innerHTML = '';
    state.students.forEach((st, i) => {
      const s = status(st);
      const li = document.createElement('li');
      const b = document.createElement('button');
      b.type = 'button';
      if (st.id === state.selected) b.setAttribute('aria-current', 'true');
      const who = document.createElement('span'); who.className = 'who';
      const nm = document.createElement('b'); nm.textContent = (i + 1) + '. ' + (st.name || 'New student');
      const idl = document.createElement('small'); idl.textContent = st.sid ? 'ID ' + st.sid : 'No ID yet';
      who.append(nm, idl);
      const badge = document.createElement('span'); badge.className = 'badge ' + s.cls; badge.textContent = s.label;
      b.append(who, badge);
      b.addEventListener('click', () => select(st.id));
      li.appendChild(b); list.appendChild(li);
    });
    $('emptyList').hidden = state.students.length > 0;
    renderWays();
    const ready = state.students.filter((st) => status(st).cls === 'ok').length;
    $('navStudents').textContent = state.students.length
      ? ready + ' of ' + state.students.length + ' ready' : 'No students yet';
  }

  const entries = (st) => isMidterm() ? st.levels : st.scores;
  const commentKey = () => isMidterm() ? 'midComment' : 'comment';

  function buildScoreRows() {
    const wrap = $('scores');
    wrap.innerHTML = '';
    R.AREAS.forEach((area) => {
      const row = document.createElement('div');
      row.className = 'score-row'; row.dataset.key = area.key;
      const weight = area.max === 35 ? '35%' : '15%';
      const options = '<option value="">Choose</option>' + R.LEVEL_NAMES.map((n, i) => '<option value="' + i + '">' + n + '</option>').join('');
      row.classList.toggle('levels', isMidterm());
      row.innerHTML =
        '<div class="area">' + area.label + '<small>' + weight + ' of the report</small></div>' +
        (isMidterm()
          ? '<select aria-label="' + area.label + ' level">' + options + '</select>'
          : '<label class="score-in"><input inputmode="decimal" autocomplete="off" aria-label="' + area.label + ' score out of ' + area.max + '"><span>/ ' + area.max + '</span></label>') +
        '<div class="detail"><span class="lvl">No score yet</span>' +
        (area.key === 'rl' && R.UPPER.includes(state.settings.level) ? '<button type="button" class="btn secondary small" id="fillRl">Fill from Written and Oral</button>' : '') +
        '<p class="statement"></p></div>';
      const input = row.querySelector('input, select');
      input.addEventListener('input', () => {
        const st = current(); if (!st) return;
        entries(st)[area.key] = input.value;
        save(); updateEditorLive(); renderList();
      });
      const fill = row.querySelector('#fillRl');
      if (fill) fill.addEventListener('click', () => {
        const st = current(); if (!st) return;
        const rl = R.readingListening(evaluate(st)); if (!rl) return;
        input.value = entries(st).rl = String(isMidterm() ? rl.idx : rl.score);
        save(); updateEditorLive(); renderList();
      });
      wrap.appendChild(row);
    });
  }

  function updateEditorLive() {
    const st = current(); if (!st) return;
    const ev = evaluate(st);
    if ($('fillRl')) $('fillRl').disabled = !R.readingListening(ev);
    R.AREAS.forEach((area) => {
      const row = document.querySelector('.score-row[data-key="' + area.key + '"]');
      const a = ev.areas[area.key];
      const lvl = row.querySelector('.lvl'), stmt = row.querySelector('.statement');
      row.classList.toggle('bad', a.score !== null && Number.isNaN(a.score));
      lvl.hidden = isMidterm();
      if (a.score === null && a.idx === undefined) { lvl.className = 'lvl'; lvl.textContent = 'No score yet'; stmt.textContent = ''; }
      else if (Number.isNaN(a.score)) { lvl.className = 'lvl l4'; lvl.textContent = 'Enter a number from 0 to ' + area.max; stmt.textContent = ''; }
      else { lvl.className = 'lvl l' + a.idx; lvl.textContent = a.levelName; stmt.textContent = a.statement.replace(/^\([^)]*\)\s*/, ''); }
    });
    $('tLp').textContent = ev.lp !== null ? R.fmt(ev.lp) + ' / 70' : '–';
    $('tTotal').textContent = ev.total !== null ? R.fmt(ev.total) + ' / 100' : '–';
    $('tGrade').textContent = ev.grade || '–';
    $('arabicWarn').hidden = !hasArabic(st.name);
    const n = (st[commentKey()] || '').length;
    $('commentHint').textContent = n > 600
      ? n + ' characters: the text will print smaller to fit the box. Shorter comments read better.'
      : n ? n + ' characters. About 600 fit at normal size.' : 'About 600 characters fit at normal size.';
  }

  function renderEditor() {
    const st = current();
    $('editor').hidden = !st;
    if (!st) return;
    $('sName').value = st.name; $('sId').value = st.sid; $('sComment').value = st[commentKey()] || '';
    document.querySelectorAll('.score-row').forEach((row) => { row.querySelector('input, select').value = entries(st)[row.dataset.key] || ''; });
    const i = state.students.indexOf(st);
    $('prevStudent').disabled = i <= 0;
    $('saveNext').textContent = i < state.students.length - 1 ? 'Save and next →' : 'Save';
    updateEditorLive();
  }

  function select(id) {
    state.selected = id; savePlace();
    renderList(); renderEditor();
    if (window.matchMedia('(max-width: 980px)').matches) $('editor').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  [['sName', 'name'], ['sId', 'sid'], ['sComment', 'comment']].forEach(([el, key]) => {
    $(el).addEventListener('input', () => {
      const st = current(); if (!st) return;
      st[key === 'comment' ? commentKey() : key] = $(el).value; save(); updateEditorLive();
      if (key !== 'comment') renderList();
    });
  });

  $('addStudent').addEventListener('click', () => {
    const st = newStudent(); state.students.push(st); save(); select(st.id); $('sName').focus();
  });
  // The two ways to add a class stay open while there are no students.
  function renderWays() {
    const none = !state.students.length, open = none || addingClass;
    $('pasteBox').hidden = !open;
    $('togglePaste').hidden = none;
    $('togglePaste').textContent = open ? 'Close' : 'Add a class';
    $('togglePaste').setAttribute('aria-expanded', String(open));
    $('filePrompt').textContent = $('guideFilePrompt').textContent = window.ClassFile.filePrompt(state.settings, reportName());
    $('listPrompt').textContent = $('guideListPrompt').textContent = window.ClassFile.listPrompt();
  }
  $('togglePaste').addEventListener('click', () => {
    addingClass = !addingClass; renderWays();
    if (addingClass) $('step-students').scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
  document.querySelectorAll('[data-copy]').forEach((b) => b.addEventListener('click', async () => {
    const box = $(b.dataset.copy);
    try { await navigator.clipboard.writeText(box.textContent); toast('Prompt copied.'); }
    catch (e) { window.getSelection().selectAllChildren(box); toast('The prompt is selected. Copy it now.'); }
  }));
  $('pasteAdd').addEventListener('click', async () => {
    // The text of a class file works here too.
    if (window.ClassFile.looksLikeFile($('pasteText').value)) { if (await openText($('pasteText').value)) $('pasteText').value = ''; return; }
    const lines = $('pasteText').value.split(/\r?\n/).map((l) => l.replace(/^\s*([-•*]|\d{1,3}[.)])\s+/, '').trim()).filter(Boolean);
    let added = 0, firstId = null;
    for (const line of lines) {
      let parts = line.split('\t');
      if (parts.length < 2) parts = line.split(/[,;،]/);
      let name = (parts[0] || '').trim(), sid = (parts[1] || '').trim();
      // Accept "ID <tab> name" too.
      if (/^\d+$/.test(name) && sid && !/^\d+$/.test(sid)) [name, sid] = [sid, name];
      if (!name && !sid) continue;
      if (/^(name|student'?s? name|students?)$/i.test(name)) continue; // skip a header row
      const st = newStudent(name, sid); state.students.push(st); added++;
      if (!firstId) firstId = st.id;
    }
    if (!added) { toast('No students found. Put one student on each line.'); return; }
    $('pasteText').value = ''; addingClass = false;
    toast(added === 1 ? '1 student added.' : added + ' students added.');
    save(); select(firstId);
  });

  $('prevStudent').addEventListener('click', () => {
    const i = state.students.indexOf(current()); if (i > 0) select(state.students[i - 1].id);
  });
  // Saves the class and a History copy at once, then opens the next student.
  $('saveNext').addEventListener('click', () => {
    const st = current(); if (!st) return;
    const next = state.students[state.students.indexOf(st) + 1];
    if (next) { select(next.id); $('editor').scrollIntoView({ behavior: 'smooth', block: 'start' }); }
    if (saveNow() && historyNow()) toast((st.name || 'New student') + ': saved.');
  });
  $('removeStudent').addEventListener('click', async () => {
    const st = current(); if (!st) return;
    if (!await ask('Remove this student?', (st.name || 'New student') + ' and all their scores.', 'Remove')) return;
    historyNow(); H.startNew();
    const i = state.students.indexOf(st);
    state.students.splice(i, 1);
    const next = state.students[Math.min(i, state.students.length - 1)];
    state.selected = next ? next.id : null;
    save(); renderList(); renderEditor();
  });

  // ---------- PDFs ----------

  function librariesReady() {
    if (window.PDFLib && window.fontkit && window.JSZip) return true;
    toast('The page could not load its PDF tools. Check the internet connection and reload the page.', 6000);
    return false;
  }

  async function withBusy(button, fn) {
    if (!librariesReady()) return;
    const label = button.textContent;
    button.disabled = true; button.textContent = 'Making PDFs…';
    try { await fn(); }
    catch (e) { console.error(e); toast('Something went wrong while making the PDF. Please try again.', 5000); }
    finally { button.disabled = false; button.textContent = label; }
  }

  let previewUrl = null, previewStudent = null;
  $('previewOne').addEventListener('click', () => withBusy($('previewOne'), async () => {
    const st = current(); if (!st) return;
    const bytes = await R.buildPdfBytes([st], state.settings);
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    previewUrl = URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' }));
    previewStudent = st;
    $('previewTitle').textContent = 'Preview: ' + (st.name || 'New student');
    $('previewFrame').src = previewUrl;
    $('previewDialog').showModal();
  }));
  $('previewClose').addEventListener('click', () => $('previewDialog').close());
  $('previewDownload').addEventListener('click', async () => {
    if (!await askOne(previewStudent)) return;
    if (previewUrl && previewStudent) fetch(previewUrl).then((r) => r.blob()).then((b) => saveBlob(b, reportFileName(previewStudent)));
  });

  const askOne = (st) => {
    const s = status(st);
    return ask('Download this report?', (st.name || 'New student') + '.' + (s.cls !== 'ok' ? ' It is not finished: ' + s.label.toLowerCase() + '.' : ''), 'Download');
  };
  $('downloadOne').addEventListener('click', async () => {
    const st = current(); if (!st || !await askOne(st)) return;
    withBusy($('downloadOne'), async () => {
      const bytes = await R.buildPdfBytes([st], state.settings);
      saveBlob(new Blob([bytes], { type: 'application/pdf' }), reportFileName(st));
    });
  });

  // cls is the class on the page, or a copy from History.
  async function readyStudents(cls, title) {
    const ready = cls.students.filter((st) => status(st, cls.settings).cls === 'ok');
    const skipped = cls.students.length - ready.length;
    if (!ready.length) { toast('No reports are ready yet. Each student needs a name and all four ' + (cls.settings.type === 'midterm' ? 'levels.' : 'scores.'), 5000); return null; }
    const text = ready.length + (ready.length === 1 ? ' report.' : ' reports.') + (skipped ? ' ' + skipped + (skipped === 1 ? ' is' : ' are') + ' not finished and will be left out.' : '');
    return await ask(title, text, 'Download') ? ready : null;
  }
  const batchName = (s = state.settings) => {
    const bits = [reportName(s) + 's'];
    if (s.term) bits.push('Term ' + safeName(s.term));
    if (s.year) bits.push(safeName(s.year));
    return bits.join(' – ');
  };

  async function downloadZip(cls, ready) {
    const zip = new window.JSZip();
    const used = new Set();
    for (const st of ready) {
      const base = reportFileName(st, cls.settings);
      let name = base, n = 2;
      while (used.has(name)) name = base.replace(/\.pdf$/, ' (' + n++ + ').pdf');
      used.add(name);
      zip.file(name, await R.buildPdfBytes([st], cls.settings));
    }
    const blob = await zip.generateAsync({ type: 'blob' });
    saveBlob(blob, batchName(cls.settings) + '.zip');
    toast(ready.length + (ready.length === 1 ? ' report' : ' reports') + ' saved in one ZIP file.');
  }
  async function downloadPdf(cls, ready) {
    const bytes = await R.buildPdfBytes(ready, cls.settings);
    saveBlob(new Blob([bytes], { type: 'application/pdf' }), batchName(cls.settings) + '.pdf');
    toast(ready.length + (ready.length === 1 ? ' report' : ' reports') + ' saved in one PDF.');
  }
  async function startZip(b, cls) {
    const ready = await readyStudents(cls, 'Download the ZIP file?');
    if (ready) withBusy(b, () => downloadZip(cls, ready));
  }
  async function startPdf(b, cls) {
    const ready = await readyStudents(cls, 'Download one PDF?');
    if (ready) withBusy(b, () => downloadPdf(cls, ready));
  }
  $('zipAll').addEventListener('click', () => startZip($('zipAll'), state));
  $('pdfAll').addEventListener('click', () => startPdf($('pdfAll'), state));

  // ---------- Step 3: download summary and backup ----------

  function renderDownload() {
    const total = state.students.length;
    const notReady = state.students.filter((st) => status(st).cls !== 'ok');
    $('readySummary').textContent = !total ? 'No students yet. Add them in step 2.'
      : (total - notReady.length) + ' of ' + total + ' reports are ready.' + (notReady.length ? ' Not ready yet:' : '');
    const ul = $('notReady'); ul.innerHTML = '';
    notReady.forEach((st) => {
      const li = document.createElement('li');
      const a = document.createElement('button'); a.type = 'button'; a.className = 'btn small secondary';
      a.textContent = (st.name || 'Student with no name') + ': ' + status(st).label.toLowerCase();
      a.addEventListener('click', () => { showStep('students'); select(st.id); });
      li.appendChild(a); ul.appendChild(li);
    });
  }

  // Put a class file or a History copy on the page. The class that was here stays in History.
  function openCopy(data) {
    historyNow(); H.startNew();
    state.settings = Object.assign(blankState().settings, data.settings);
    state.students = data.students.map(fullStudent);
    state.selected = state.students[0] ? state.students[0].id : null;
    save(); renderAll();
  }
  // Opens the text of a class file, saved by this page or made by an AI. True when it worked.
  async function openText(text) {
    let data;
    try {
      const reports = {};
      REPORTS.forEach(([level, type]) => { reports[reportName({ level, type }).toLowerCase()] = { level, type }; });
      data = window.ClassFile.read(text, state.settings, reports);
    } catch (err) { toast('That is not a class file.'); return false; }
    if (state.students.length && !await ask('Open this class?', REPLACES, 'Open')) return false;
    addingClass = false;
    // A class file with no signature names keeps the names already typed on the page.
    const now = state.settings, next = Object.assign({}, data.settings);
    if (!next.instructor) next.instructor = now.instructor;
    if (!next.countersignName && now.countersignName) { next.countersignName = now.countersignName; next.countersignTitle = now.countersignTitle; }
    data.settings = next;
    openCopy(data);
    if (data.fromAi) { fillPeriod(); renderDetails(); }
    showStep('students');
    toast('Class file opened: ' + state.students.length + ' students.');
    return true;
  }
  $('uploadClass').addEventListener('change', async (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const text = await file.text();
    e.target.value = '';
    openText(text);
  });
  $('newClass').addEventListener('click', async () => {
    if (!await ask('Start a new class?', 'It clears this page. History keeps the old class.', 'Start')) return;
    historyNow(); H.startNew();
    const keep = state.settings;
    state = blankState();
    // Keep the report, signatures and logo; they rarely change between classes.
    ['level', 'type', 'instructor', 'countersignTitle', 'countersignName', 'logo'].forEach((k) => { state.settings[k] = keep[k]; });
    save(); renderAll(); showStep('details');
  });

  // ---------- History ----------

  function renderHistory() {
    const box = $('historyList'), copies = H.list();
    box.innerHTML = '';
    $('historyEmpty').hidden = copies.length > 0;
    $('historyTools').hidden = !copies.length;
    copies.forEach((h) => {
      const ready = h.students.filter((st) => status(st, h.settings).cls === 'ok').length;
      const li = document.createElement('li');
      const who = document.createElement('label'); who.className = 'check';
      const tick = document.createElement('input'); tick.type = 'checkbox'; tick.value = h.key;
      tick.addEventListener('change', countTicked);
      const text = document.createElement('span');
      const when = document.createElement('b');
      when.textContent = new Date(h.saved).toLocaleString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
      const what = document.createElement('small');
      what.textContent = batchName(h.settings) + ', ' + ready + ' of ' + h.students.length + ' ready';
      text.append(when, what); who.append(tick, text);
      const row = document.createElement('div'); row.className = 'btn-row';
      const button = (label, cls, fn) => {
        const b = document.createElement('button');
        b.type = 'button'; b.className = 'btn small ' + cls; b.textContent = label;
        b.addEventListener('click', () => fn(b)); row.appendChild(b);
      };
      button('Download ZIP', 'primary', (b) => startZip(b, h));
      button('Download one PDF', 'secondary', (b) => startPdf(b, h));
      button('Open', 'secondary', async () => { if (state.students.length && !await ask('Open this class?', REPLACES, 'Open')) return; openCopy(h); showStep('students'); toast('Class opened: ' + state.students.length + ' students.'); });
      button('Delete', 'danger ghost', async () => { if (await ask('Delete this copy?', 'You cannot get it back.', 'Delete')) { H.remove(h.key); renderHistory(); } });
      li.append(who, row); box.appendChild(li);
    });
    countTicked();
  }
  const ticks = () => [...document.querySelectorAll('#historyList input')];
  function countTicked() {
    const all = ticks(), n = all.filter((t) => t.checked).length;
    $('historyAll').checked = n > 0 && n === all.length;
    $('historyAll').indeterminate = n > 0 && n < all.length;
    $('historyDelete').disabled = !n;
    $('historyDelete').textContent = n ? 'Delete selected (' + n + ')' : 'Delete selected';
  }
  $('historyAll').addEventListener('change', (e) => { ticks().forEach((t) => { t.checked = e.target.checked; }); countTicked(); });
  $('historyDelete').addEventListener('click', async () => {
    const keys = ticks().filter((t) => t.checked).map((t) => t.value), n = keys.length;
    if (!n || !await ask(n === 1 ? 'Delete this copy?' : 'Delete ' + n + ' copies?', 'You cannot get ' + (n === 1 ? 'it' : 'them') + ' back.', 'Delete')) return;
    keys.forEach(H.remove); renderHistory();
    toast(n === 1 ? '1 copy deleted.' : n + ' copies deleted.');
  });

  // ---------- Start ----------

  function renderAll() {
    renderReportType(); renderDetails(); renderList(); renderEditor();
    if (state.step === 'download') renderDownload();
  }
  if (state.selected && !current()) state.selected = state.students[0] ? state.students[0].id : null;
  H.resume(state.settings, state.students);
  renderAll();
  showStep(state.step || 'details', false);
  // Warm up fonts and logos so the first PDF is quick.
  R.loadAssets().catch(() => {});
})();

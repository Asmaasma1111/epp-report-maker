// The midterm body: levels and a comment, no scores. Positions in points, measured on the Word Level 6 midterm.
(function () {
  'use strict';

  const LEFT = 36, RIGHT = 575.5, TABLE_RIGHT = 575.8, PAD = 5.4, LEAD = 13.45, SIZE = 11, BOTTOM = 756;

  window.drawMidterm = function ({ ev, student, settings, F, img, C, rect, text, image, wrap, note }) {
    const c1 = LEFT, c2 = 242.9, c3 = 306, c4 = TABLE_RIGHT, top = 210.4;
    const linesFor = (key, width) => wrap(ev.areas[key].statement || '', F.regular, SIZE, width - 2 * PAD);
    const wL = linesFor('written', c4 - c3), oL = linesFor('oral', c4 - c3);
    const rL = linesFor('rl', c4 - c2), cL = linesFor('c21', c4 - c2);
    const nL = wrap(note, F.italic, 8, c4 - c2 - 2 * PAD).filter(Boolean);
    const noteH = nL.length ? nL.length * 9.8 + 3 : 0;
    const wH = Math.max(41.3, wL.length * LEAD + 0.5), oH = Math.max(41.3, oL.length * LEAD + 0.5);
    const rH = Math.max(94.4, rL.length * LEAD + noteH + 4), cH = Math.max(148.4, cL.length * LEAD + 4);

    const statement = (lines, x, y, h) => {
      let base = y + (h - lines.length * LEAD) / 2 + 8.4;
      for (const line of lines) { text(line, x + PAD, base, F.regular, SIZE); base += LEAD; }
    };
    const label = (lines, y, h) => {
      let base = y + (h - lines.length * LEAD) / 2 + 8.4;
      for (const line of lines) { text(line, c2 + PAD, base, F.bold, SIZE, C.blue); base += LEAD; }
    };
    const heading = (lines, y, h, firstBase) => lines.forEach((line, i) => {
      const width = line.reduce((sum, [t, sup]) => sum + F.bold.widthOfTextAtSize(t, sup ? 12 : 18), 0);
      const base = y + h / 2 + firstBase + i * 22;
      let x = (c1 + c2) / 2 - width / 2;
      for (const [t, sup] of line) { text(t, x, sup ? base - 6 : base, F.bold, sup ? 12 : 18); x += F.bold.widthOfTextAtSize(t, sup ? 12 : 18); }
    });

    // Language Proficiency: Written and Oral.
    const oTop = top + wH, rTop = oTop + oH, cTop = rTop + rH;
    rect(c1, top, c2 - c1, wH + oH, { fill: C.green, border: C.red });
    rect(c2, top, c3 - c2, wH, { border: C.red });
    rect(c3, top, c4 - c3, wH, { border: C.red });
    rect(c2, oTop, c3 - c2, oH, { border: C.red });
    rect(c3, oTop, c4 - c3, oH, { border: C.red });
    heading([[['Language Proficiency']], [['70%']]], top, wH + oH, -8.6);
    label(['Written', 'Projects', '(35%)'], top, wH);
    statement(wL, c3, top, wH);
    label(['Oral', 'Projects', '(35%)'], oTop, oH);
    statement(oL, c3, oTop, oH);

    // Reading & Listening, with the small note under the statement.
    rect(c1, rTop, c2 - c1, rH, { fill: C.yellow, border: C.red });
    rect(c2, rTop, c4 - c2, rH, { border: C.red });
    heading([[['Reading & Listening Skills']], [['15%']]], rTop, rH, -8.3);
    statement(rL, c2, rTop, rH - noteH);
    nL.forEach((line, i) => text(line, c2 + PAD, rTop + (rH - noteH + rL.length * LEAD) / 2 + 9.5 + i * 9.8, F.italic, 8));

    // 21st Century Skills.
    rect(c1, cTop, c2 - c1, cH, { fill: C.grey, border: C.red });
    rect(c2, cTop, c4 - c2, cH, { border: C.red });
    heading([[['21'], ['ST', true], [' CENTURY SKILLS ']], [['15 %']]], cTop, cH, -19.3);
    statement(cL, c2, cTop, cH);

    // Comment box: grows with the text, and the text shrinks only if the page is full.
    const hTop = cTop + cH + 31.6, kTop = hTop + 14;
    text('ADDITIONAL COMMENTS', LEFT, hTop, F.bold, SIZE);
    const comment = (student.midComment || '').trim(), room = BOTTOM - 37 - kTop;
    let s = SIZE, lead = LEAD, lines = comment ? wrap(comment, F.regular, s, RIGHT - LEFT - 2 * PAD) : [];
    while (lines.length * lead + 6.5 > room && s > 7) {
      s -= 0.5; lead = s * LEAD / SIZE; lines = wrap(comment, F.regular, s, RIGHT - LEFT - 2 * PAD);
    }
    const kH = Math.min(room, Math.max(60.2, lines.length * lead + 6.5));
    rect(LEFT, kTop, RIGHT - LEFT, kH, { border: C.black });
    lines.forEach((line, i) => text(line, LEFT + PAD, kTop + 3.4 + 0.75 * s + i * lead, F.regular, s));

    // Course Instructor only: a midterm is not countersigned.
    const sBase = kTop + kH + 12;
    image(img.sigCourse, LEFT, sBase - 11.16, 94.14, 15.36);
    text((settings.instructor || '').trim() || '_'.repeat(38), LEFT, sBase + 21, F.bold, SIZE, C.red);
  };
})();

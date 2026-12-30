// The two prompts for the teacher's AI, and a reader for the class file the AI gives back.
(function () {
  'use strict';
  const R = window.Report;

  function filePrompt(set, report) {
    const mid = set.type === 'midterm';
    const student = mid
      ? '{"name": "Sara Example", "id": "1000000001", "written": "Very Good", "oral": "Outstanding", "reading": "Very Good", "skills": "Satisfactory", "comment": "Sara, your ideas are clear."}'
      : '{"name": "Sara Example", "id": "1000000001", "written": 27, "oral": 32, "reading": 12, "skills": 11, "comment": "Sara, your ideas are clear."}';
    const each = mid ? ['', '', '', ''] : [', out of 35', ', out of 35', ', out of 15', ', out of 15'];
    return [
      'Make a class file from the notes I give you.',
      'Give it to me as a file to download, named class.json. Put only this in it:',
      '',
      '{"report": "' + report + '", "students": [',
      '  ' + student,
      ']}',
      '',
      'Rules:',
      '- One entry for each student. Write each name in English letters. Copy each ID number exactly.',
      '- written = Written Projects' + each[0] + '. oral = Oral Projects' + each[1] + '. reading = Reading and Listening' + each[2] + '. skills = 21st Century Skills' + each[3] + '.',
      ...(mid ? ['- For these four, use only: ' + R.LEVEL_NAMES.join(', ') + '.'] : []),
      '- comment = my comment for the student, in simple and kind words, 80 words at most.',
      '- Use only my notes. If something is missing, write "" and tell me. Do not guess.',
      '',
      'My notes:',
    ].join('\n');
  }

  const listPrompt = () => [
    "Give me my students' names and ID numbers as plain text that I can copy.",
    'One student on each line, like this:',
    'Sara Example, 1000000001',
    '',
    'Write each name in English letters. Copy each ID number exactly. No numbering, no table and no other words.',
    'If an ID number is missing, leave it empty and tell me. Do not guess.',
    '',
    'My list:',
  ].join('\n');

  const looksLikeFile = (text) => /^\s*(```|[{[])/.test(text);

  // Gives back { settings, students }. A file saved by this page passes through as it is.
  // A file from an AI has plain names for the scores; its report is used when it names one.
  function read(text, set, reports) {
    const from = text.search(/[{[]/), to = Math.max(text.lastIndexOf('}'), text.lastIndexOf(']'));
    let data = JSON.parse(text.slice(from, to + 1));
    if (Array.isArray(data)) data = { students: data };
    if (!data || !Array.isArray(data.students)) throw new Error('not a class file');
    if (data.settings) return data;
    const settings = Object.assign({}, set, reports[String(data.report || '').trim().toLowerCase()]);
    const mid = settings.type === 'midterm';
    const words = (v) => String(v === undefined || v === null ? '' : v).trim();
    const value = (v) => {
      const level = R.LEVEL_NAMES.findIndex((n) => n.toLowerCase() === words(v).toLowerCase());
      if (mid) return level < 0 ? '' : String(level);
      return level < 0 ? words(v).replace(/\s*\/.*$/, '') : '';
    };
    const students = data.students.filter((s) => s && (s.name || s.id)).map((s) => ({
      name: words(s.name).slice(0, 70), sid: words(s.id).slice(0, 20),
      [mid ? 'levels' : 'scores']: { written: value(s.written), oral: value(s.oral), rl: value(s.reading), c21: value(s.skills) },
      [mid ? 'midComment' : 'comment']: words(s.comment).slice(0, 900),
    }));
    if (!students.length) throw new Error('no students');
    return { settings, students, fromAi: true };
  }

  window.ClassFile = { filePrompt, listPrompt, looksLikeFile, read };
})();

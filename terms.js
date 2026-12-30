// Start, midterm end and final end of each term (MKSGT, four terms a year), given by Dr. Asma on 30 December 2026.
// Every level is 8 school weeks and the midterm ends with week 4. Holidays are not counted and never print.
// Term 1 is for Levels 1 and 5, term 2 for Levels 2 and 6, term 3 for Levels 3 and 7, term 4 for Levels 4 and 8.
window.TERMS = {
  '2026-2027': {
    1: ['August 30th', 'September 24th', 'October 22nd', '2026'],
    2: ['October 25th', 'November 19th', 'December 24th', '2026'],
    3: ['January 17th', 'February 11th', 'March 25th', '2027'],
    4: ['March 28th', 'April 22nd', 'June 3rd', '2027'],
  },
  // Earlier dates, never filled in: a saved class that still has them gets the new ones when its term or report changes.
  replaced: {
    2: ['November 1st', 'November 19th', 'December 24th', '2026'],
    3: ['January 17th', 'February 4th', 'February 25th', '2027'],
    4: ['March 14th', 'April 8th', 'May 6th', '2027'],
  },
};
window.periodFor = function ({ year, term, type }) {
  const key = String(year || '').replace(/\s/g, '').replace(/[–/]/, '-').replace(/-(\d\d)$/, '-20$1');
  const t = (window.TERMS[key] || {})[String(term || '').trim()];
  return t ? t[0] + ' – ' + (type === 'midterm' ? t[1] : t[2]) + ' ' + t[3] : '';
};

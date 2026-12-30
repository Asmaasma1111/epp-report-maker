# EPP Report Maker

A one-page website for INTERLINK teachers at any school or college: type each student's four scores and download
PDF reports that match the Word templates (one by one, as a ZIP, or all in one PDF).
Reports: a Midterm (levels only, no scores) and a Final for Levels 1 to 12.

- Levels, can-do statements, totals and grade letters follow the *Guide to the Midterm and Final Report
  Templates* (6 October 2026). Statements are copied exactly from the Word templates.
  Levels 4 to 12 share the Level 6 statements until the later levels have their own. Levels 5 to 12 also show how Reading & Listening follows Written and Oral.
- Everything runs in the browser. Class data is kept in the browser's own storage and never sent anywhere.
- History: the page keeps the last 30 copies of the class in the same browser storage (one item per class,
  report and day), so reports can be downloaded again later. Copies can be deleted one by one or several together.
- "Save and next" in a student's report saves the class and its History copy at once, then opens the next student.
- Logos: step 1 shows both. The teacher uploads or drops a PNG, JPG, WebP or SVG picture in the school window (`logo.js`).
  Empty edges are trimmed, the shape is kept, and it prints on the right of every report. It is stored with the
  class, class files and History, and never leaves the browser. With no upload, the MKSGT logo prints.
- The period of assessment fills in from the term, year and report (`terms.js`). Add each new school year there.
- Two ways to add a class in step 2 (`classfile.js`): upload a class file that the teacher's own AI makes from a
  prompt on the page, or paste a list of names and ID numbers. The page itself never contacts an AI.
- "How to use" in the side menu shows five numbered pictures (`guide/`) with where to click and why, and both AI prompts as text to copy.
- No build step: open `index.html` through any static web server (GitHub Pages in production).

Files: `index.html`, `styles.css`, `app.js` (page), `report.js` (rules and final report layout),
`midterm.js` (midterm layout), `statements.js`, `terms.js` (project dates), `history.js` (automatic copies),
`logo.js` (prepares an uploaded logo), `classfile.js` (AI prompts and class file reader), `assets/` (logos; signature labels rendered from Ink Free as pictures), `fonts/` (Carlito, a free
font with the same measurements as Calibri, SIL Open Font License 1.1).

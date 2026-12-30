# EPP Report Maker

Static website for INTERLINK teachers. Live at https://asmaasma1111.github.io/epp-report-maker/ (GitHub Pages, `main` branch).

## Files

- `index.html`, `styles.css`: the page (side menu with How to use, History and Start a new class; ribbon of three step cards on top). `app.js`: steps, students, downloads, class files.
- `report.js`: rules and the final report. `midterm.js`: the midterm report. `statements.js`: can-do statements.
- `logo.js`: prepares an uploaded logo. `terms.js`: project dates. `history.js`: automatic copies.
- `classfile.js`: the two AI prompts in step 2, and the reader for class files.
- `guide/`: the numbered pictures in "How to use". Retake them when the page changes (tools in `docs/guide-tools/`, on the computer only).
- `assets/`: logos and signature labels. `assets/logo/`: the Report Maker logo for the side menu, the browser tab and the home screen. `fonts/`: Carlito.
- `docs/plan.html`: the build plan, kept on the computer only (not in the repository).

## Rules

- The repository is public. Never put a real student's name, ID or report in it. Test with invented students.
- Class data and logos never leave the teacher's browser.
- Plain HTML, CSS and JavaScript. No new libraries.
- One purpose per screen. Shortest wording with complete meaning. No taglines or helper text.
- Do not change the levels, statements, marks or report layout unless asked.
- Before every commit, search the changes for real student names and 10-digit ID numbers. Examples use invented students only.
- The Report Maker logo is only for the website. The printed reports keep the INTERLINK logo and the school logo.
- The MKSGT logo is the default. The INTERLINK logo stays on the left of every report.
- After a change, raise the `?v=` number of the files in `index.html`.
- Before publishing, make every report the change touches, open every page, and test at iPad and phone size.

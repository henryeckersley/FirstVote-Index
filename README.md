# FirstVote Index

## Automatic source evidence scanner

The home page scans a government URL or pasted source and extracts question-matched passages, links, dates, and contact mentions. Export a dated evidence report in Markdown or JSON. A match is not a verified answer or official voting advice. The scored manual assessment remains available at workbench.html. Hosted URL retrieval supports HTTPS .gov and state .us websites; paste text or HTML for other domains or blocked pages.

A local-first audit workbench for evaluating how easy election information is to use for first-time voters. The root of this repository is now the runnable application. The original April 2026 package is retained as an historical archive, not as the active release.

## Open it

Run node server.mjs from this repository, then visit http://127.0.0.1:3000. The application has no runtime dependencies. Node.js 20+ is sufficient.

When GitHub Pages is enabled, the static application can also be published at https://henryeckersley.github.io/FirstVote-Index/ using the included workflow. It does not require a cloud server or database.

## Working with an audit

1. Choose a jurisdiction and describe the specific information task a new voter needs to complete.
2. Provide a government or election-office source URL, and the date inspected.
3. Give each original rubric criterion a 1–5 score and record observations.
4. Mark an audit **Reviewed** only after verifying applicable facts and procedures against current official guidance. The app requires a cited source and substantive findings for this status; otherwise the record is a **Draft**.
5. Save it to this browser. Edit, delete, search and filter records as needed.
6. Export a portable JSON archive for later import, or a labeled CSV for analysis and possible publication. JSON import adds new record IDs and skips existing duplicates.

**This is not a public submissions system.** The report cards represent this browser's saved work. A local audit is not automatically shared or published. There is no public submission API, account system or automatic collection of third-party reviews.

## Scoring

| Criterion | Meaning |
| --- | --- |
| Registration clarity | Who can register, how, required materials and confirmation |
| Absentee / early voting | Options, deadlines, process and locations |
| Voter education | Plain language, first-time guidance and sources of help |
| Overall usability | Findability, accessible navigation, reliable links and task completion |

Each criterion receives a 1–5 integer rating with equal weight. The arithmetic mean produces a letter grade: A = 4.50–5; B = 3.80–4.49; C = 3.00–3.79; D = 1.00–2.99. These are the original project's grade anchors.

**Important:** an index is an analyst's assessment of the information experience. It does not verify voter eligibility, election rules, deadlines, district boundaries, accessibility compliance, election integrity or the correctness of a government's instructions. The application does not query election databases or supply current election facts. Consult current official election-office guidance and preserve the date inspected. Do not present older assessments as necessarily current.

## Privacy and safety

All audit records are saved in browser localStorage under the key firstvote-index-audits-v2. No external requests are sent by application code, and no analytics or remote storage services are installed. Following a source link visits that source's site normally. Records do not sync between browsers or devices. Export JSON before clearing browser data or moving devices. Browsers may clear local storage, and imports are validated.

Records contain notes and URLs. Browser display uses text nodes rather than untrusted HTML. CSV export guards against spreadsheet formula injection; imported records must match schema firstvote-index/2. The local server serves only an allowlist of application files, binds to 127.0.0.1, rejects writes and does not expose the original unauthenticated JSON API.

## Development and tests

Use Node.js 20+:

    node server.mjs
    node --test tests/core.test.mjs
    npm install --ignore-scripts
    npm run test:browser

Browser smoke tests use Chromium at /usr/bin/google-chrome on GitHub Actions. Set CHROME_PATH if the browser binary is elsewhere. CI checks data validation, computation, CSV safety, persistence, editing, downloads, imports, filters, unsafe HTML rendering and server route access. The GitHub Pages publishing workflow builds only the static client files.

## Files

- index.html and styles.css — responsive interface.
- core.mjs — scoring, validation and export logic.
- app.mjs — local audit records, editing, searching, import and export.
- server.mjs — safe localhost-only file server.
- tests/ — deterministic Node tests and headless-browser integration tests.
- firstvote-index-package.zip — preserved original design and source archive.

The original archive provided no repository-level license. No new license is implied by this documentation.

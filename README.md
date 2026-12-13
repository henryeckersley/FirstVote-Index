# FirstVote Index

A public index of how clearly county election websites direct first-time voters to essential voter-information tasks. The only public interface is https://firstvote-index.vercel.app/. Select a county to see its score, source and findings; download the research data without an account.

## Scoring
Four equal categories, 25 points each: registration, voting options, voter preparation, help and access. Three checkpoints each. Full, half, or zero credit based on direct, broader, or not-found evidence. The December 13, 2026 release covers six Georgia counties. The score measures entry-page navigation labels in retrieved text, not election integrity, legal compliance, eligibility, actual voter experience or task completion. The original broader research rubric remains in Git history; this pilot is a narrower measurable instrument. No live automated updates or invented grades.

## Reproduce
The dated observations and method are in index-data.json. index-core.mjs calculates scores and CSV exports; the browser only renders these records. Run node server.mjs for a local preview. Run node --test tests/index-core.test.mjs and the browser test in tests/index-browser.mjs. The existing government source retrieval endpoint in api/scan.js remains for Civic Optics. Vercel production uses a file-based deployment, not an automatic Git connection. Previous public paths redirect to the single interface.

## Civic Optics research

FirstVote is the election information pilot within Civic Optics. Its 12 checkpoints describe routes visible on a dated entry page. COP-1 reviews a page against a task. Scores stay independent. The task gives reviewers context and appears in both exports. Automated checks still assess the whole page.

Choose a county and task in FirstVote, then open the audit link. The URL fragment carries only the public page and task. Confirm the page before selecting Analyze. If retrieval fails, paste the page content. The audit never updates the index.

## Local verification

Install dependencies with `npm install` in both repositories. Run `npm test` in each. Serve Civic Optics with `python3 -m http.server 8765 --bind 127.0.0.1` and FirstVote with `npm start` from their respective directories. Set CHROME_PATH to the Chromium executable and run `npm run test:browser` in each. Run `node tests/handoff.mjs` in FirstVote with both servers running to test the integration locally. Public links use production addresses. Release Civic Optics first so it can read the incoming link before FirstVote starts sending it.

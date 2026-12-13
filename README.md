# FirstVote Index

A public index of how clearly county election websites direct first-time voters to five essential tasks. The only public interface is https://firstvote-index.vercel.app/. Select a county to see its score, source and findings; download the research data without an account.

## Scoring
20 points for a clearly named route, 10 for a broader route that is documented to contain the task, 0 when no identifiable route was found. Five tasks produce a 0–100 score. The December 13, 2026 release covers six Georgia counties. The score measures entry-page navigation labels in retrieved text, not election integrity, legal compliance, eligibility, actual voter experience or task completion. The original broader research rubric remains in Git history; this pilot is a narrower measurable instrument. No live automated updates or invented grades.

## Reproduce
The dated observations and method are in index-data.json. index-core.mjs calculates scores and CSV exports; the browser only renders these records. Run node server.mjs for a local preview. Run node --test tests/index-core.test.mjs and the browser test in tests/index-browser.mjs. The existing government source retrieval endpoint in api/scan.js remains for Civic Optics. Vercel production uses a file-based deployment, not an automatic Git connection. Previous public paths redirect to the single interface.

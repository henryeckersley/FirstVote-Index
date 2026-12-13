# FirstVote Index — product and research charter

FirstVote is a jurisdiction-level research index, not a voting advice chatbot or an AI detector of website quality. Its unit of analysis is a defined voter task beginning at an official local election-office entry page. The purpose is to help election administrators, researchers and journalists compare how the public can locate and act on election information.

The original four dimensions (registration clarity, absentee/early voting, voter education and overall usability) remain the proposed audit rubric. A grade is not an empirical index until comparable task observations and independent reviews support it. The research register is public and versioned; local drafts and automated keyword matches are never public scores.

## Comparable evidence
- Define the task, jurisdiction, official entry page, election context and inspection date before measuring.
- Separate link visibility from destination validity, answer correctness and completion. Record unsuccessful attempts and inaccessible pages as unknown, not zero.
- Use a fixed start point and stopping rule; capture navigation path, elapsed time and exact evidence when a real usability session is conducted. Separate observed user behavior from automated inspection.
- Publish methodology, dataset, limitations and corrections with each release. Do not call a convenience sample representative.
- Validate against independent reviewers and first-time voters before publishing a numerical ranking. Report agreement and uncertainty rather than just average scores.

## Existing work
Center for Civic Design has conducted county election-site usability research and provides election website design guidance (https://civicdesign.org/tools/designing-election-websites/; https://civicdesign.org/reports/usability-of-county-websites/). Ballotpedia has published county website evaluations (https://ballotpedia.org/County_election_website_evaluations). MIT's Elections Performance Index addresses state election administration (https://elections.mit.edu/). These are material prior art. FirstVote's proposed contribution is repeatable, versioned, task-level local evidence and a correction workflow, not the invention of election website evaluation.

The December 13 pilot is limited to a descriptive entry-page inventory. It does not validate the grading rubric or establish a county ranking.

## Deployment
Production: https://firstvote-index.vercel.app/. Source: https://github.com/henryeckersley/FirstVote-Index. Vercel is a file-based deployment in the existing Hobby project, not a connected Git deployment. GitHub Pages is not configured. The scanner's bounded government-page retrieval endpoint is deployed under /api/scan and also serves Civic Optics. Deployments need to be explicitly updated until a repository connection is established.

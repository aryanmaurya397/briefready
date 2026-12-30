# BriefReady

Paste a project request and get a draft brief that separates what is **confirmed** from what is **unclear** or **missing**, with questions to send the client.

- Live site: https://aryanmaurya397.github.io/briefready/
- Full report: [REPORT.md](REPORT.md)

## Run it
Open `index.html` in a browser. There is nothing to install or build. Run the tests with `node --test` (Node 18 or newer).

## How it works
| File | Job |
|---|---|
| `analyze.js` | Rules that find points, label them and build the brief, checklist and questions. No page code. |
| `app.js` | Displays the review, handles editing, copying and saving in the browser. |
| `index.html`, `style.css` | Page structure and design. |
| `test/analyze.test.js` | Automated tests for the rules. |

Every confirmed or unclear point stores its exact position in the request, so its quote is always the client's own words. Negated wording ("no login") and hedged wording ("maybe a blog") are never listed as confirmed features.

## Disclosures
- **AI assistance:** Claude Code, an AI coding assistant, wrote most of the code, tests and documentation, directed by the sole participant.
- **The product itself uses no AI model**, API, dataset, analytics or tracking.
- **Libraries and templates:** none. Tests use Node's built-in test runner.
- **Hosting:** GitHub Pages.

## Limits
English only. The rules can miss or misread unusual phrasing, so check the brief before relying on it.

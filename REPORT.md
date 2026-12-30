# BriefReady: project report

- Live site: https://aryanmaurya397.github.io/briefready/
- Code: https://github.com/aryanmaurya397/briefready

## Round 1: The plan

**Problem.** Freelancers and small teams get project requests by chat or email that leave out pages, features, content, deadline or the definition of done. If the builder guesses, the client may expect something different.

**Evidence.** The organiser's example, "Build a modern website quickly", shows the gap. BriefReady finds one confirmed point in it (a website), two unclear words, and no pages, features, content owner, budget, audience or definition of done. We have not included interviews or surveys. `[TEAM: add real evidence here if you have any, or delete this line]`

**Users.** Freelancers, student teams and small agencies who receive informal requests and must agree the scope before starting.

**Solution.** The user pastes one request. BriefReady labels each point, quotes the source, and prepares a brief, a checklist and client questions. It never fills a gap with a guess.

**Workflow.** Paste → review labelled points → send the questions → add the client's answers → edit and copy the brief.

**Technology.** HTML, CSS and JavaScript, with no integrations or outside data. Fixed rules were chosen over an AI model because they are repeatable, private and traceable to exact words. The cost is less flexibility with unusual phrasing.

**Three named improvements**
1. Click a quote to find it in the original request.
2. Add a client's answer to settle an open point. Undecided replies such as "not sure" are refused.
3. Download the brief as a Markdown file.

**Expected impact.** Fewer wrong assumptions and a quicker first reply to the client. This has not been measured.

## Round 2: The build

**Core workflow.** Working from start to finish on the live site.

**Main technical decisions**
- The analyzer is separate from the page, so it can be tested alone.
- Points store text positions, not copied text, so quotes cannot drift from the original.
- Nearby words are checked for negation, doubt, questions and mentions of existing sites.
- Two different dates, budgets or page counts are marked unclear instead of picking one.

**External services and tools.** GitHub Pages for hosting. No APIs, AI models, datasets, libraries or templates in the product.

**AI disclosure.** Claude Code, an AI coding assistant, wrote most of the code, tests and documentation, directed by the team.

**User testing.** No user testing has been recorded yet. `[TEAM: add real feedback here, or leave this statement as it is]`

**Contributions**

| Member | Role | Contribution |
|---|---|---|
| `[TEAM: name]` | `[role]` | `[what they did]` |
| `[TEAM: name]` | `[role]` | `[what they did]` |

## Round 3: The finish

**Testing.** Eight automated tests cover the organiser's example, a detailed request, exact quotes, negation, hedging, relative dates, conflicts, client answers and empty input. The page was also checked in a browser on desktop and phone sizes.

**Changes made during development.** Tests exposed two faults that were fixed: "maybe" was casting doubt on items mentioned before it, and a page named Gallery was also counted as a gallery feature.

**Privacy and security.** The request stays in the browser and is saved only in its local storage, which the user can clear. The page's security policy blocks outside connections, and pasted text is always shown as plain text, never run as code.

**Accessibility.** Labelled fields, keyboard controls, visible focus, announced status messages, and labels in words as well as colour. It has not been tested with a screen reader.

**Responsible design.** The user stays in control: everything is editable, sources are quoted, and unresolved fields say "To be confirmed".

**Known limits.** English only; unusual phrasing can be missed or misread; one request at a time; no shared editing.

**Roadmap**
1. Test with real freelancers and add the phrases the rules miss.
2. Support Hindi and mixed Hindi-English requests.
3. Compare a revised request with the earlier version.

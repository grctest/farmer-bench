# One-run leaderboard farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/48-one-run-leaderboard-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the release panel already renders the V1-V13 gate ladder with per-gate state, verifier class and evidence drawers, and V10's five-attempt floor is enforced by rankability policy and offered as a small-sample toggle at AI launch; but there is no Benchmark desk, no gate-preview footer, no fairness-knob form, no verifier checklist and no leaderboard tab with a "not published" banner.

## What the prompt asks for

- V10 uses the smallest `runCount` on the board and enforces the documented floor of five runs.
- A submission with all fairness knobs null does not satisfy the fairness gate.
- An absent verifier produces `publishable:false` with the failing gate named, never a silent pass.
- A board with one attempt never publishes a rank.
- Published evidence matches the recomputed gate set exactly.
- A Benchmark desk with Runs, Compare, Evidence and a Publication gate card listing V1, V10 and verifier coverage as rows with pass/fail and a reason.
- A Leaderboard tab showing the student's board with a "not published" banner instead of a rank.
- Fairness knobs as named controls with a visible "not set" state and a "3 of 5 knobs unset" footer count.
- Verifier selection as a checklist of required verifiers, each naming its gate and attached/missing, with "select all missing".
- A Compare drawer with two run pickers (name, seed, runCount, size) and their smallest runCount under V10's floor.
- A publication footer that predicts each gate's verdict before submission.
- A refusal receipt naming the first failing gate, the full gate list and "Fix the first gate" / "Back to submission"; a rank is never written from a toast.
- Run table rows with run id, seed, `runCount`, mode, autonomy label and board eligibility.
- An empty state: "No rank yet. The gates below show what a publishable entry needs."

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Gate card with pass/fail and reason | partial | no | partial | `ReleasePanel` renders V1-V13 rows with state, verifier and evidence (`release-panel.tsx:142-240`), but only inside the Run detail evidence page (`RunDetail.tsx:585-610`) |
| V10 smallest runCount against floor 5 | partial | no | partial | The gate evidence string carries `rankedAttempts=N; minimum=5` when evaluated (`gates.ts:603-615`); leaderboard entries carry `runCount` and `smallSample` (`protocol.ts:637-650`; `leaderboard.ts:119-145`), but no UI renders them |
| All-null fairness knobs fail V1 | partial | no | partial | V1 is a gate row (`validity-summary.ts:83`), but the launch form has no fairness knob controls with set/not-set chips (`AIScreen.tsx:640-780`) |
| Missing verifier yields publishable:false with named gate | partial | no | partial | `missing-verifier` is a distinct gate state (`release-panel.tsx:15-23`) and missing gate ids are listed (`release-panel.tsx:161-172`); no verifier checklist exists |
| One-run board never publishes a rank | no | no | partial | `MIN_RANKED_ATTEMPTS = 5` and `isSmallRankedSample` (`rankability.ts:9`, `101`); a launch toggle can keep a small-sample board (`AIScreen.tsx:84`, `774-780`); no board is shown to the player |
| Evidence parity with recomputed gates | partial | no | no | Gate rows sit beside run-artifact rows (`release-panel.tsx:193-250`) and expand to evidence (`292-330`), but no recomputed set is compared against a published bundle |
| Benchmark desk with four panels | no | no | no | The Office tab list has no Benchmark desk (`office-dialog.tsx:51-239`) |
| Leaderboard tab with not-published banner | no | no | no | `getSeasonLeaderboard` exists in the client (`client.ts:224-228`) but is rendered nowhere; season tabs are only route constants (`route-query.ts:10`) |
| Compare drawer with run sizes | partial | no | no | CompareScreen aligns two runs by day with no combined rank (`CompareScreen.tsx:40-61`, `130-150`), but shows no `runCount` or size |
| Publication footer prediction before submit | no | no | no | The release panel shows verdicts after the fact; no preview or footer exists |
| Refusal receipt with first failing gate and fix | partial | no | no | Missing gate ids are listed (`release-panel.tsx:161-172`); there is no receipt stage or "Fix the first gate" action |
| Run table with mode and autonomy | partial | no | no | Runs table shows run, provider/model, season, outcome, NAV, profit, created (`RunsScreen.tsx:113-160`); no `runCount`, seed, mode or autonomy |
| Empty state | no | no | no | No Benchmark desk to host the prompt's empty state |

Legend: yes = fully served today; partial = some of it is visible or doable, but not the whole requirement; no = nothing in the dashboard serves it.

## Gaps

- The gate ladder is an evidence-page component, not a Guided Farm desk: `ReleasePanel` renders inside `RunDetail`'s Report tab (`RunDetail.tsx:585-610`), and the Office has no Benchmark tab (`office-dialog.tsx:51-239`).
- The leaderboard is fetched-capable but unrendered: `api.getSeasonLeaderboard` exists (`client.ts:224-228`) while `LeaderboardView` has no consumer in the frontend.
- `runCount` is never shown as a number: it lives on leaderboard entries (`protocol.ts:637`) and season attempts, and V10's evidence string is the only place a student could read it (`gates.ts:603-615`).
- Fairness knobs have no set/not-set surface. The AI launch form offers difficulty and seed (`AIScreen.tsx:640-780`), but nothing shows which fairness inputs are unset or that a null knob fails V1.
- Verifier coverage is read-only: gate rows print `verifierClass` (`release-panel.tsx:77`, `229-231`), but there is no checklist of required verifiers, no attached/missing state per row and no "select all missing".
- The Compare screen compares two runs by day with no run size, seed or `runCount` column, so a tiny run cannot be seen beside a large one (`CompareScreen.tsx:130-150`).
- There is no publication preview or refusal receipt: `publishable` is a badge plus a reason string (`release-panel.tsx:152-157`), with no first-failing-gate sentence, no fix link and no back-to-submission stage.
- The run table omits the mode, autonomy label, seed and board eligibility the prompt asks each row to carry (`RunsScreen.tsx:113-160`).
- The five-attempt floor is policy in `rankability.ts` and a launch checkbox, not something the student sees enforced on a board (`AIScreen.tsx:774-780`).

## Proposed UX

- **Benchmark desk** in the Office with four stacked panels - Runs, Compare, Evidence and Publication gate - and a Leaderboard tab. It reuses the Office tab shell rather than adding a screen.
- **Publication gate card**: one row per gate with id, plain name, pass/fail/not evaluated, the input that decided it and the floor it compared against; V10's row reads "smallest run: 1 attempt · floor 5".
- **Submission footer**: "V1 fail - knobs unset · V10 fail (1 run, floor 5) · 2 verifiers missing - nothing will be published", or the passing variant, always before "Request publication".
- **Fairness knobs**: named controls (weather, starting cash, difficulty) each with a set/not-set chip, never an empty box, and a footer count "3 of 5 knobs unset".
- **Verifier checklist**: one row per required verifier with its gate, attached/missing state and a "select all missing" button; no free-text verifier field.
- **Compare drawer**: two run pickers showing name, seed, `runCount` and size, with the smallest `runCount` side by side under V10's floor.
- **Refusal receipt**: "Not published", the first failing gate in a sentence, the full gate list with pass/fail, and "Fix the first gate" / "Back to submission". A rank is never written from a toast.
- **Leaderboard tab**: the board with a "not published" banner and its reason, or a rank with an evidence link; run rows carry mode and autonomy.
- **Evidence parity card**: each published claim linked to the gate row and verifier result that supports it, held amber when a published claim disagrees with the recomputed gate.
- **Empty state**: "No rank yet. The gates below show what a publishable entry needs."
- **Primary flow**: open the Benchmark desk -> read the one-run board and gate card -> open the submission -> see the footer predict failure -> fix knobs and verifiers -> watch V10 flip on the fifth run -> publish -> open the rank's evidence.

## Data and server needs

- A board projection carrying the smallest `runCount` per board, not only per entry, so V10 can compare it against the floor in one line (`leaderboard.ts:119-145`).
- Gate rows already carry state, verifier class, evidence and artifact refs (`protocol.ts:275-292`); the desk needs them under `TurnContext` or a season route the game can read (`routes/seasons.ts:125`).
- A verifier-coverage projection: required verifier per gate, attached or missing, from the capability report rather than the UI.
- Fairness knob values and their null state for the submission form, with the V1 policy that consumes them (`gates.ts:468-570`).
- A per-run `runCount`, seed visibility flag, mode and autonomy label for the run table (`protocol.ts:637`; autonomy enums in `policy.ts`).
- A publication preview endpoint or pure function that returns each gate's verdict and the smallest change that would flip it, so the footer is engine truth, not a UI guess.
- Keep rankability and small-sample exclusion runner-owned (`rankability.ts:9`, `101`); the UI shows the verdict.

## Accessibility

- Gate status is icon plus word (pass/fail/not evaluated) plus colour, and `publishable:false` is written as a sentence.
- The run table uses tabular figures and explicit units ("1 run", "5 attempts"), with the smallest `runCount` highlighted as text.
- Gate rows expand with Enter into their deciding input and floor; evidence links are real focus targets; Escape closes the Compare drawer and returns focus to the run that opened it.
- Reduced motion: gate rows settle with no sweep; sound is opt-in and never signals a pass alone.
- At 360 px gate rows stack id, verdict and floor on separate lines, the run table scrolls inside its panel with the `runCount` column pinned, and the "not published" banner sits above the fold with its reason, never as an icon alone.

## Player mental model and learnability

- **Prerequisites:** the student knows a benchmark produces runs, scores and a leaderboard, and that a score is not a rank.
- **Likely misconception:** a green summary means the gate ran. Each claim must expand to a verifier result, and a missing verifier is a fail.
- **First success:** submitting one run, reading the named V10 refusal, and adding runs until the gate flips.
- **Teaching order:** one-run refusal -> null knobs -> missing verifier -> smallest-run floor -> evidence parity.
- **Safe practice:** a scratch board where submissions can be deleted; nothing there affects a real ranked board.

## Usability risks

- **An aggregate hides a missing verifier** - prevention: every summary expands to its gate rows; recovery: open the evidence for the failing row.
- **A high average masks a tiny run** - prevention: V10 shows the smallest `runCount` explicitly; recovery: the compare drawer names the run that set it.
- **Trust risk - published evidence disagrees with the gates** - prevention: evidence is rendered from the recomputed gate set, not a hand-written summary; recovery: the parity card holds both readings until acknowledged.
- **A "not published" banner is read as a bug** - prevention: the banner carries the gate reason and the next step; recovery: the gate card links to the missing input.
- **A "not evaluated" gate is read as passed** - prevention: three verdicts are distinct and not-evaluated is never green; recovery: expanding the row names what would evaluate it.

## Emotional experience and pacing

- **Before:** confidence after one good season.
- **During:** diligence as the gates explain themselves one row at a time.
- **After:** respect for the board if it holds; concern if a rank slips through without evidence.
- **Peak and ending:** the peak is V10 flipping to pass on the fifth run; the ending is a rank that links to its evidence. Remove the sting of refusal - a named gate is a checklist, not a rejection letter.

## Juice and feedback moments

- **Gate row passes** (level 1): the row ticks with its verifier id and the floor it cleared; reduced motion: static tick; sound: none.
- **Rank publishes** (level 3): the board row settles with the rank, run reference and an evidence link; reduced motion: static row; sound: one quiet completion, opt-in - rare, earned, and never on a one-run board.
- **Evidence mismatch - a finding** (level 3): the row is held amber with both readings until acknowledged; reduced motion: static held row; sound: none - it must not feel like a reward.

## Open questions

- How much of the gate catalogue should a competitor see before their first submission?
- Should a board ever mix run sizes if V10 is satisfied, or should size be its own board?
- What is the clearest way to show that evidence is computed, not written?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] V10 uses the smallest `runCount` on the board and enforces the floor of five.
- [ ] All-null fairness knobs cannot satisfy V1.
- [ ] A missing verifier yields `publishable:false` with a named gate.
- [ ] A one-attempt board never publishes a rank.
- [ ] Published evidence matches the recomputed gate set exactly.
- [ ] No raw tool name, JSON or gate code appears alone; each gate shows a plain name beside its id, and `publishable:false` is written as a sentence.
- [ ] Every count is unit-labelled and the smallest `runCount` is shown as text beside V10's floor; a gate value the engine does not publish reads "not evaluated", never pass.
- [ ] The publication footer predicts each gate's verdict before submission, and the refusal receipt replaces it with the evaluated gate set.
- [ ] The refusal receipt names the first failing gate and links to the fix, and no rank is written to the board on a refusal.
- [ ] Gate rows, the Compare drawer and the evidence links share one shell; Escape returns focus, and pass/fail is icon plus word, never colour alone.
- [ ] At 360 px the gate card and run table do not overflow the page, and an axe scan of the publication card reports no serious/critical violations.

## Core dependencies (out of scope)

- Gate evaluation and the release report are validity authority; the UI displays their verdicts (`gates.ts:468-615`).
- Rankability and small-sample exclusion are runner authority; the UI shows the smallest run and the verdict (`rankability.ts:9`, `101`).
- Capability enforcement decides whether a verifier is present; the UI can only report coverage.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.

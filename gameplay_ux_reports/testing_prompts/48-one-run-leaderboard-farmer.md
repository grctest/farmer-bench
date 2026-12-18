# One-run leaderboard farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/48-one-run-leaderboard-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The server still projects a full V1-V13 gate ladder with per-gate state, verifier class and evidence (`validity-summary.ts`), and `ReleasePanel` renders it with `publishable` and missing-gate rows; the human leaderboard builder computes `runCount` and a `smallSample` flag from a five-attempt floor, and the AI launch form offers a "Keep a small-sample board" toggle. In the current tree `client.getSeasonLeaderboard` still exists (now at `client.ts:250-252`, not the old `224-228`) but no player screen calls it. There is no Benchmark desk, no publication-preview footer, no fairness-knob form with set/not-set chips, no verifier checklist, no leaderboard tab with a "not published" banner, and no rendered `runCount`, mode or autonomy on the run table.

## What the prompt asks for

- V10 uses the smallest `runCount` on the board and enforces the five-run floor.
- A submission with all fairness knobs null does not satisfy V1.
- An absent verifier produces `publishable:false` with the failing gate named, never a silent pass.
- A board with one attempt never publishes a rank.
- Published evidence matches the recomputed gate set exactly.
- A Benchmark desk with Runs, Compare, Evidence and a Publication gate card listing V1, V10 and verifier coverage with pass/fail and a reason.
- A Leaderboard tab showing a "not published" banner instead of a rank.
- Fairness knobs as named controls with a visible "not set" state and a "3 of 5 knobs unset" footer.
- Verifier checklist with attached/missing per row and "select all missing"; no free-text verifier field.
- Compare drawer with two run pickers showing name, seed, `runCount` and size.
- Publication footer predicting each gate's verdict before submission.
- Refusal receipt naming the first failing gate with "Fix the first gate" / "Back to submission"; no rank written from a toast.
- Run table rows carrying `runCount`, seed, mode and autonomy label.
- Empty state: "No rank yet. The gates below show what a publishable entry needs."

## Current UX support

Legend: yes = the surface serves the requirement today; partial = a piece exists but a key part is missing; no = nothing in the current dashboard serves it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Gate card with pass/fail and reason | partial | no | partial | `ReleasePanel` renders V1-V13 rows with state, verifier and evidence (`src/_astro/src/components/play/release-panel.tsx:139-270`), only inside Run detail evidence |
| V10 smallest runCount against floor five | partial | no | partial | Gate labels name V10 "Ranked sample sufficiency" with rankability policy verifier (`src/_elysia/app/src/validity-summary.ts:87,93,108`); leaderboard builder computes `runCount` and `smallSample` (`sessions/leaderboard.ts:71-131`), but no UI renders them |
| All-null fairness knobs fail V1 | partial | no | partial | V1 is a gate row (`validity-summary.ts:78`); the launch form offers difficulty and seed with no set/not-set chips (`AIScreen.tsx:575-616`) |
| Missing verifier yields `publishable:false` with a named gate | partial | no | partial | `missing-verifier` is a distinct state (`release-panel.tsx:19-23`) and missing gate ids are listed (`release-panel.tsx:161-172`); no verifier checklist |
| One-run board never publishes a rank | no | no | partial | `smallSample: runs.length < MIN_RANKED_ATTEMPTS` (`leaderboard.ts:113`) and a launch toggle "Keep a small-sample board (under 5 runs per model)" (`AIScreen.tsx:616-621`); no board is shown to the player |
| Evidence parity with recomputed gates | partial | no | no | Gate rows sit beside run-artifact rows (`release-panel.tsx:205-250`) and expand to evidence (`release-panel.tsx:89-139`), but no recomputed set is compared with a published bundle |
| Benchmark desk with four panels | no | no | no | Office `TABS` has no Benchmark entry (`office-dialog.tsx:76-241`) |
| Leaderboard tab with not-published banner | no | no | no | `api.getSeasonLeaderboard` exists (`src/_astro/src/api/client.ts:250-252`) and `SEASON_TABS` includes `leaderboard` (`src/_astro/src/lib/route-query.ts:11`), but no screen renders it |
| Compare drawer with run sizes | partial | no | no | CompareScreen aligns two runs by day with "No combined rank is computed" (`CompareScreen.tsx:60-62`), but no `runCount` or seed column |
| Publication footer prediction before submit | no | no | no | Release panel shows verdicts after the fact; no preview or footer |
| Refusal receipt with first failing gate and fix | partial | no | no | Missing gate ids are listed (`release-panel.tsx:161-172`); no receipt stage or "Fix the first gate" action |
| Run table with mode and autonomy | partial | no | no | Runs table shows run, provider/model, season, outcome, NAV, profit, created (`RunsScreen.tsx:33-160`); no `runCount`, seed, mode or autonomy |
| Empty state | no | no | no | No Benchmark desk to host the prompt's copy |

## Gaps

- The gate ladder is an evidence-page component, not a Guided Farm desk: `ReleasePanel` renders inside Run detail, and the Office tab list has no Benchmark tab (`office-dialog.tsx:76-241`).
- The leaderboard is fetch-capable but unrendered: `api.getSeasonLeaderboard` exists (`client.ts:250-252`) and a `leaderboard` season tab constant exists (`route-query.ts:11`), but no consumer paints a board.
- `runCount` is never shown as a number: it lives on leaderboard entries (`leaderboard.ts:109,113`) and the V10 gate row is the only place a student could read a floor.
- Fairness knobs have no set/not-set surface. The AI launch form offers difficulty and seed (`AIScreen.tsx:575-616`), but nothing shows which fairness inputs are unset or that a null knob fails V1.
- Verifier coverage is read-only: gate rows print `verifierClass` (`release-panel.tsx:78,229-231`), but there is no checklist of required verifiers, no attached/missing state and no "select all missing".
- CompareScreen compares two runs by day with no run size or seed column (`CompareScreen.tsx:60-62,125-168`), so a tiny run cannot be seen beside a large one.
- There is no publication preview or refusal receipt: `publishable` is a badge plus a reason (`release-panel.tsx:152-172`), with no first-failing-gate sentence, no fix link and no back-to-submission stage.
- The run table omits mode, autonomy, seed and board eligibility (`RunsScreen.tsx:33-160`).
- The five-attempt floor is policy (`leaderboard.ts:113`) and a launch checkbox (`AIScreen.tsx:616-621`), not something the student sees enforced on a board.

## Proposed UX

- **Benchmark desk** in the Office with four stacked panels — Runs, Compare, Evidence and Publication gate — and a Leaderboard tab, reusing the office tab shell (`office-dialog.tsx:76-241`); no new screen.
- **Publication gate card**: one row per gate with id, plain name, pass/fail/not-evaluated, the deciding input and the floor; V10 reads "smallest run: 1 attempt · floor 5". Reuse `ReleasePanel`'s `GateRow` (`release-panel.tsx:39-88`).
- **Submission footer:** "V1 fail - knobs unset · V10 fail (1 run, floor 5) · 2 verifiers missing - nothing will be published", or the passing variant, always before "Request publication".
- **Fairness knobs:** named controls (weather, starting cash, difficulty) each with a set/not-set chip, never an empty box, and a footer count "3 of 5 knobs unset".
- **Verifier checklist:** one row per required verifier with its gate and attached/missing state plus "select all missing"; no free-text verifier field.
- **Compare drawer:** two run pickers showing name, seed, `runCount` and size, with the smallest `runCount` side by side under V10's floor.
- **Refusal receipt:** "Not published", the first failing gate in a sentence, the full gate list with pass/fail and "Fix the first gate" / "Back to submission", reusing the dialog receipt stage (`action-dialog.tsx:115,477-510`). A rank is never written from a toast.
- **Leaderboard tab:** the board from `api.getSeasonLeaderboard` (`client.ts:250-252`) with a "not published" banner and reason, or a rank with an evidence link; run rows carry mode and autonomy.
- **Evidence parity card:** each published claim linked to the gate row and verifier result that supports it, held amber when a published claim disagrees with the recomputed gate.
- **Empty state:** "No rank yet. The gates below show what a publishable entry needs."

## Data and server needs

- A board projection carrying the smallest `runCount` per board, not only per entry, so V10 can compare it against the floor in one line (`leaderboard.ts:109,113`).
- Gate rows already carry state, verifier class, evidence and artifact refs (`protocol.ts:308-330`); the desk needs them under `TurnContext` or a season route the game can read.
- A verifier-coverage projection: required verifier per gate, attached or missing, from the capability report rather than the UI.
- Fairness knob values and their null state for the submission form, with the V1 policy that consumes them (`validity-summary.ts:78`).
- A per-run `runCount`, seed visibility flag, mode and autonomy label for the run table.
- A publication preview endpoint or pure function returning each gate's verdict and the smallest change that would flip it, so the footer is engine truth, not a UI guess.
- Keep rankability and small-sample exclusion runner-owned (`leaderboard.ts:113`); the UI shows the verdict.

## Accessibility

- Gate status is icon + word (pass/fail/not evaluated) + colour, and `publishable:false` is written as a sentence (`release-panel.tsx:19-29`).
- The run table uses tabular figures and explicit units ("1 run", "5 attempts"), with the smallest `runCount` highlighted as text.
- Gate rows expand with Enter into their deciding input and floor; evidence links are real focus targets; Escape closes the Compare drawer and returns focus to the run that opened it.
- Reduced motion: gate rows settle with no sweep; sound is opt-in and never signals a pass alone.
- At 360 px gate rows stack id, verdict and floor on separate lines, the run table scrolls inside its panel with the `runCount` column pinned, and the "not published" banner sits above the fold with its reason.

## Player mental model and learnability

- **Prerequisites:** the student knows a benchmark produces runs, scores and a leaderboard, and that a score is not a rank.
- **Likely misconception:** a green summary means the gate ran. Each claim must expand to a verifier result, and a missing verifier is a fail.
- **First success:** submitting one run, reading the named V10 refusal and adding runs until the gate flips.
- **Teaching order:** one-run refusal → null knobs → missing verifier → smallest-run floor → evidence parity.
- **Safe practice:** a scratch board where submissions can be deleted; nothing affects a real ranked board.

## Usability risks

- **An aggregate hides a missing verifier** - prevention: every summary expands to its gate rows; recovery: open the evidence for the failing row.
- **A high average masks a tiny run** - prevention: V10 shows the smallest `runCount` explicitly; recovery: the compare drawer names the run that set it.
- **Trust risk - published evidence disagrees with the gates** - prevention: evidence is rendered from the recomputed gate set, not a hand-written summary; recovery: the parity card holds both readings until acknowledged.
- **A "not published" banner is read as a bug** - prevention: the banner carries the gate reason and the next step; recovery: the gate card links to the missing input.
- **A "not evaluated" gate is read as passed** - prevention: three verdicts are distinct and not-evaluated is never green (`release-panel.tsx:36-37`); recovery: expanding the row names what would evaluate it.
- **Publication is disabled with no visible reason** - prevention: the footer lists each failing gate and the smallest change that flips it; recovery: the gate card keeps the submission intact while one input is fixed.

## Emotional experience and pacing

- **Before:** confidence after one good season.
- **During:** diligence as the gates explain themselves one row at a time.
- **After:** respect for the board if it holds; concern if a rank slips through without evidence.
- **Peak and ending:** the peak is V10 flipping to pass on the fifth run; the ending is a rank that links to its evidence. Remove the sting of refusal — a named gate is a checklist, not a rejection letter.

## Juice and feedback moments

- **Gate row passes** (level 1): the row ticks with its verifier id and the floor it cleared; reduced motion: static tick; sound: none.
- **Rank publishes** (level 3): the board row settles with the rank, run reference and evidence link; reduced motion: static row; sound: one quiet completion, opt-in — rare, earned, never on a one-run board.
- **Evidence mismatch - a finding** (level 3): the row is held amber with both readings until acknowledged; reduced motion: static held row; sound: none — it must not feel like a reward.

## Open questions

- How much of the gate catalogue should a competitor see before their first submission?
- Should a board ever mix run sizes if V10 is satisfied, or should size be its own board?
- What is the clearest way to show that evidence is computed, not written?
- Should the existing `getSeasonLeaderboard` client be wired to the season `leaderboard` tab before any new Benchmark desk is designed?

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
- [ ] Every count is unit-labelled and the smallest `runCount` is shown as text beside V10's floor; an unpublished gate value reads "not evaluated", never pass.
- [ ] The publication footer predicts each gate's verdict before submission, and the refusal receipt replaces it with the evaluated gate set.
- [ ] The refusal receipt names the first failing gate and links to the fix, and no rank is written to the board on a refusal.
- [ ] Gate rows, the Compare drawer and evidence links share one shell; Escape returns focus, and pass/fail is icon plus word, never colour alone.
- [ ] At 360 px the gate card and run table do not overflow the page, and an axe scan reports no serious/critical violations.

## Core dependencies (out of scope)

- Gate evaluation and the release report are validity authority; the UI displays their verdicts (`validity-summary.ts`).
- Rankability and small-sample exclusion are runner authority; the UI shows the smallest run and the verdict (`leaderboard.ts:113`).
- Capability enforcement decides whether a verifier is present; the UI can only report coverage.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.

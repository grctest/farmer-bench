# One-run leaderboard - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/48-one-run-leaderboard-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the score card and the per-run validity summary already show an outcome and gate states with plain labels, and the season leaderboard API carries `runCount` and `smallSample`; but there is no leaderboard page at all, no publication gate card, no fairness-knob form in the game, and the human board still assigns a rank to a one-run entry.

## What the prompt asks for

- Use the smallest `runCount` on the board for the small-sample gate and enforce the documented floor of five runs.
- Fail closed on fairness when every knob is null.
- Make a missing verifier produce `publishable:false` with the failing gate named, never a silent pass.
- Never publish a rank for a board with one attempt.
- Match published evidence to the recomputed gates exactly, with no hand-written summary that disagrees.
- Teach why "my run was great" and "my run is rankable" are different claims.
- A Benchmark desk with Runs, Compare, Evidence and a Publication gate card listing V1 (fairness), V10 (small sample) and verifier coverage as rows with pass/fail and a reason.
- A Leaderboard tab with a "not published" banner instead of a rank.
- A Manual run-submission form with fairness knobs, verifier selection and the raw `publishable` flag.
- An AI cockpit job view with the submission payload, the gate evaluation and the evidence bundle.
- A gate card row per gate with id, plain name, pass/fail, the deciding input and the floor it compared against.
- A run table with run id, seed, `runCount`, mode, autonomy label and whether the run counts.
- A compare drawer putting two runs side by side with their board, mode and configuration.
- An evidence bundle linking each published claim to the gate row and verifier result that supports it.
- An empty state: "No rank yet. The gates below show what a publishable entry needs."
- Before commitment: each gate's verdict and the smallest change that would flip it.
- After commitment: `publishable:false`, the first failing gate, the full gate list, and no rank written.
- Amber V10 when the smallest `runCount` is below five even if the average is high.
- Never hide a null knob, a missing verifier, or an evidence item that does not match its gate.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Small-sample floor of five from the smallest `runCount` | no | no | partial | `MIN_RANKED_ATTEMPTS = 5` (`rankability.ts:9-11, 100-102`); per-entry `smallSample` (`results.ts:1192-1196`); publication is blocked when any model group is small (`results.ts:1136-1143`); `runCount` is exposed (`protocol.ts:312-336`) but no UI shows it |
| Null fairness knobs fail V1 | no | no | no | `evaluateFairness` requires every knob set (`gates.ts:654-699`); the game start form has no knobs at all (`GameScreen.tsx:637-733`) |
| Missing verifier yields `publishable:false` with a named gate | partial | partial | no | Gate rows carry `missing-verifier` and `self-attested` states (`protocol.ts:244-254`; `validity-summary.ts:18-160`); the summary covers a run, not a season publication |
| One-attempt board never publishes a rank | no | no | no | The human leaderboard assigns `rank: position + 1` even for one run and only sets `smallSample` (`leaderboard.ts:113-124, 141-150`) |
| Published evidence matches recomputed gates | no | no | no | No evidence-parity surface exists; the release report is server-only (`gates.ts:266-270`; `validityReleaseReport` at `gates.ts:559-570`) |
| Publication gate card | no | no | no | No leaderboard or benchmark desk exists in the game; `LeaderboardView` has no UI consumer (`client.ts:209-211`) |
| Leaderboard tab with not-published banner | no | no | no | The API view exists (`protocol.ts:312-336`) and the client can fetch it (`client.ts:209-211`), but no page renders it; the AI screen only mentions leaderboards in copy (`AIScreen.tsx:895`) |
| Fairness knobs and verifier selection form | no | partial | partial | Manual/Play shows the tool schema (`PlayScreen.tsx:197-213`); no submission form groups fairness knobs or verifiers |
| Gate row with deciding input and floor | partial | partial | no | Per-run rows show id, label, state and detail (`evidence-card.tsx:69-95`); no "input that decided it" or floor column |
| Run table with `runCount` and autonomy | partial | partial | partial | Runs table shows run, provider/model, season, outcome, NAV, profit, artifacts (`RunsScreen.tsx:103-186`); no `runCount` or autonomy label |
| Compare drawer | no | no | no | A compare page exists for NAV series (`CompareScreen.tsx`) but not for board/mode/configuration |
| Evidence bundle linked to gate rows | partial | partial | no | The Evidence tab renders provenance and validity rows (`RunDetail.tsx:558-576`; `evidence-card.tsx:53-110`), without links from claims to rows |
| Empty state | no | no | no | No leaderboard screen exists to host it |

Legend: yes = fully served today; partial = some of it is visible or doable, but not the whole requirement; no = nothing in the dashboard serves it.

## Gaps

- The season leaderboard has no page: `api.getSeasonLeaderboard` (`client.ts:209-211`) has no caller, and the route exists on the server (`routes/seasons.ts:182-183`).
- The human board ranks a single run: `entries.sort(...)` then `entries.map((row, position) => ({ ...row, rank: position + 1 }))` (`leaderboard.ts:141-149`) with `smallSample` only as a badge (`:123`).
- V1 and V10 are not visible as gates: `evaluateFairness` (`gates.ts:654-699`) and `evaluateRankedSample` (`gates.ts:571-581`) exist, but the UI shows only per-run manifest/archive/ranking/outcome/provenance rows (`validity-summary.ts:18-160`).
- `publishable` is never shown: `ValidityReleaseReport` holds it (`gates.ts:266-270`) and the calibration registry summarises claims (`calibration-registry.ts:157-231`), but no player surface reads either.
- Fairness knobs cannot be set from the game: the new-farm form offers name, horizon, seed and blind seed only (`GameScreen.tsx:637-733`); the AI form offers a difficulty select (`AIScreen.tsx:681`).
- The smallest `runCount` is invisible: entries carry `runCount`, `medianTerminalNavCents`, `minTerminalNavCents` and `maxTerminalNavCents` (`protocol.ts:312-336`), and no table shows the minimum or the average-versus-smallest trap.
- Verifier coverage has no per-gate row: the validity summary's rows come from the run record, not from a verifier set (`validity-summary.ts:143-160`).
- Evidence parity has no surface: nothing puts a published bundle beside a recomputed gate set, so a hand-written summary could disagree unnoticed.
- The autonomy label and practice flag exist on the session (`protocol.ts:595-596`) but are absent from the runs table (`RunsScreen.tsx:103-186`).
- The glossary has no entry for rank, gate, verifier or publishable (`glossary.ts:21-433`).

## Proposed UX

- **Benchmark desk** in the Office with four panels: Runs, Compare, Evidence and a **Publication gate** card; a Leaderboard tab sits at the top with a status banner.
- **Gate card**: one row per gate - `V1 Fairness`, `V10 Small sample`, `Verifier coverage` - each with an icon plus word (pass / fail / missing verifier / not evaluated), the deciding input ("4 ranked runs", "inspection probability unset"), the floor ("minimum 5") and a one-line reason.
- **Leaderboard banner**: "Not published - V10 needs 5 ranked runs; this board has 1" with a button that jumps to the failing row, or a rank chip that links to its evidence bundle when published.
- **Run table**: run id, seed visibility, `runCount`, mode, autonomy label, ranked or not, and a small-sample chip on any entry below the floor.
- **Compare drawer**: two runs side by side with board, mode, configuration and `runCount`, so a tiny run cannot hide beside a large one.
- **Evidence bundle**: every published claim as a row linked to its gate row and verifier result, recomputed on open, with a parity badge "matches" or a held amber "does not match".
- **Submission form** (Manual) and **job view** (AI cockpit): fairness knobs grouped with units and defaults, verifier checkboxes, and the raw `publishable` flag shown last.
- **Empty state**: "No rank yet. The gates below show what a publishable entry needs."
- **Primary flow**: open the desk -> read the board banner -> attempt a publication with one run and null knobs -> read the named refusal -> set knobs or attach a verifier -> add runs until V10 flips -> publish and open the evidence link.

## Data and server needs

- Render the existing `LeaderboardView` and `HumanLeaderboardView` (`protocol.ts:312-380`) in a seasons/benchmark page; the client method already exists (`client.ts:209-211`).
- Include the per-entry `runCount`, `smallSample`, `minimumRankedSamples` and `navBasis` in the table (`protocol.ts:312-336`; `results.ts:1192-1196`).
- Surface the V1/V10 verifier gate results from `evaluateValidityGates` (`gates.ts:438-545`) with each gate's evidence string, not only `publishable`.
- Add the fairness knob inputs and verifier selection to the session-creation request so Manual and AI submissions can set them (`GameScreen.tsx:637-733` currently sends seed and days only).
- Keep the human board's rank assignment and `smallSample` flag honest - if a one-run board must not rank, the server view should say so rather than leave it to the UI (`leaderboard.ts:141-150`).
- Add an evidence-parity check route that recomputes the gate set from the submission and returns both readings.
- Keep `redactSeeds` (`observation.ts:77`): board entries carry no seeds.

## Accessibility

- Gate status is icon plus word (pass / fail / not evaluated) plus colour, and `publishable:false` is written as a sentence.
- The run table uses tabular figures and explicit units ("runs", "attempts"), with the smallest `runCount` highlighted as text.
- The compare drawer is keyboard reachable and the evidence links are real focus targets.
- The parity badge announces "matches" or "does not match" rather than relying on amber.
- Reduced motion: gate rows settle with no sweep; sound is opt-in and never signals a pass alone.
- Long model keys and run ids wrap in detail views rather than truncating.

## Player mental model and learnability

- **Prerequisites:** the student knows a benchmark produces runs, scores and a leaderboard, and that a score is not a rank.
- **Likely misconception:** a green summary means the gate ran - the correction is that each claim expands to a verifier result and a missing verifier is a fail.
- **First success:** submitting one run, reading the named V10 refusal, and adding runs until the gate flips.
- **Teaching order:** one-run refusal -> null knobs -> missing verifier -> smallest-run floor -> evidence parity.
- **Safe practice:** a scratch board where submissions can be deleted; nothing there affects a real ranked board.

## Usability risks

- **An aggregate hides a missing verifier** - prevention: every summary expands to its gate rows; recovery: open the evidence for the failing row.
- **A high average masks a tiny run** - prevention: V10 shows the smallest `runCount` explicitly; recovery: the compare drawer names the run that set it.
- **Trust risk - published evidence disagrees with the gates** - prevention: evidence is rendered from the recomputed gate set, not a hand-written summary; recovery: the parity card holds both readings until acknowledged.
- **A "not published" banner is read as a bug** - prevention: the banner carries the gate reason and the next step; recovery: the gate card links to the missing input.

## Emotional experience and pacing

- **Before:** confidence after one good season.
- **During:** diligence as the gates explain themselves one row at a time.
- **After:** respect for the board if it holds; concern if a rank slips through without evidence.
- **Peak and ending:** the peak is V10 flipping to pass on the fifth run; the ending is a rank that links to its evidence. Remove the sting of refusal - a named gate is a checklist, not a rejection letter.

## Juice and feedback moments

- **Gate row passes** (level 1): the row ticks with its verifier id and the floor it cleared; reduced motion: static tick; sound: none.
- **Rank publishes** (level 3): the board row settles with the rank, run reference and an evidence link; reduced motion: static row; sound: one quiet completion, opt-in - rare, earned, and never on a one-run board.
- **Evidence mismatch - a finding** (level 3): the row is held amber with both readings until acknowledged; reduced motion: static held row; sound: none - this must not feel like a reward.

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

## Core dependencies (out of scope)

- Gate evaluation and the release report are validity authority (`gates.ts:438-570`); the UI displays their verdicts.
- Rankability and small-sample exclusion are runner authority (`rankability.ts:9-102`); the UI shows the smallest run and the verdict.
- Capability enforcement decides whether a verifier is present; the UI can only report coverage.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: open.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-16-testing-probes.md`.
- **Delivered since the report:** proof receipt; envelope witness; call-id replay/conflict ledger; integrity "Try it" drawer with findings; provenance seal; honesty formatters. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - The season leaderboard has no page: `api.getSeasonLeaderboard` (`client.ts:209-211`) has no caller, and the route exists on the server (`routes/seasons.ts:182-183`).
  - The human board ranks a single run: `entries.sort(...)` then `entries.map((row, position) => ({ ...row, rank: position + 1 }))` (`leaderboard.ts:141-149`) with `smallSample` only as a badge (`:123`).
  - V1 and V10 are not visible as gates: `evaluateFairness` (`gates.ts:654-699`) and `evaluateRankedSample` (`gates.ts:571-581`) exist, but the UI shows only per-run manifest/archive/ranking/outcome/provenance rows (`validity-summary.ts:18-160`).
  - `publishable` is never shown: `ValidityReleaseReport` holds it (`gates.ts:266-270`) and the calibration registry summarises claims (`calibration-registry.ts:157-231`), but no player surface reads either.
  - Fairness knobs cannot be set from the game: the new-farm form offers name, horizon, seed and blind seed only (`GameScreen.tsx:637-733`); the AI form offers a difficulty select (`AIScreen.tsx:681`).
  - The smallest `runCount` is invisible: entries carry `runCount`, `medianTerminalNavCents`, `minTerminalNavCents` and `maxTerminalNavCents` (`protocol.ts:312-336`), and no table shows the minimum or the average-versus-smallest trap.
  - Verifier coverage has no per-gate row: the validity summary's rows come from the run record, not from a verifier set (`validity-summary.ts:143-160`).
  - Evidence parity has no surface: nothing puts a published bundle beside a recomputed gate set, so a hand-written summary could disagree unnoticed.
  - The autonomy label and practice flag exist on the session (`protocol.ts:595-596`) but are absent from the runs table (`RunsScreen.tsx:103-186`).
  - The glossary has no entry for rank, gate, verifier or publishable (`glossary.ts:21-433`).
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.

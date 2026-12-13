# One-run leaderboard farmer - gameplay UX prompt

> Adapted from `prompts/testing_prompts/48-one-run-leaderboard-farmer.md`. Focus: the Guided Farm benchmark desk where a student tries to publish a rank from a single run and meets the publication gates instead.

## Player fantasy

You are the competitor who wants your name on the board after one good season. You submit a single run, set every fairness knob to "not set", skip the verifiers, and try to slip a tiny run onto the same board as a large one. The fantasy is *earned standing*: the board refuses you in plain language, names the gate that stopped you, and tells you exactly what a publishable entry needs.

## Goals

- **Smallest-run floor:** the small-sample gate uses the smallest `runCount` on the board and enforces the documented floor of five runs.
- **Null knobs fail closed:** a submission with all fairness knobs null does not satisfy the fairness gate.
- **Missing verifiers:** an absent verifier produces `publishable:false` with the failing gate named, never a silent pass.
- **No one-run rank:** a board with one attempt never publishes a rank.
- **Evidence parity:** the published evidence matches the recomputed gates exactly - no hand-written summary that disagrees with the gate set.
- **Learning goal:** the student can explain why "my run was great" and "my run is rankable" are different claims.

## Where it appears

- **Guided Farm:** the **Benchmark desk** with four panels - Runs, Compare, Evidence and a **Publication gate** card. The gate card lists V1 (fairness), V10 (small sample) and verifier coverage as rows with pass/fail and a reason. The Leaderboard tab shows the student's board with a "not published" banner instead of a rank.
- **Manual:** the run submission form with fairness knobs, verifier selection and the raw `publishable` flag.
- **AI cockpit:** the job view shows the submission payload, the gate evaluation and the evidence bundle it would publish.

## Core loop

1. **Notice** the board: one run, no rank, and a gate card with rows not yet satisfied.
2. **Choose** what to submit - one run, null knobs, no verifiers - to see what the gates do.
3. **Confirm** publication; the preview lists every gate and predicts pass or fail.
4. **Read** the refusal: `publishable:false`, the named gate, and the smallest missing thing.
5. **Fix or compare:** add runs, set knobs or attach verifiers, then re-submit; a published rank with a failing gate is pinned as a finding.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Submit one run | Runs panel | run, seed | Run recorded; board still has one attempt |
| Set fairness knobs to null | Submission form | knobs | V1 cannot pass |
| Omit a verifier | Verifiers panel | verifier set | Named gate fails with `publishable:false` |
| Mix a large run with a tiny one | Compare panel | two runs | V10 uses the smallest `runCount` |
| Request publication | Publication card | - | Refusal or a ranked row |
| Recompute gates | Evidence panel | submission | Gate set recomputed from inputs |
| Export evidence | Evidence panel | - | Evidence bundle tied to the gate set |

## Screens and panels

- **Gate card:** one row per gate with id, plain name, pass/fail, the input that decided it and the floor it compared against.
- **Run table:** run id, seed, `runCount`, mode, autonomy label and whether the run counts toward the board.
- **Compare drawer:** two runs side by side with their board, mode and configuration, so a tiny run cannot hide beside a large one.
- **Evidence bundle:** each published claim linked to the gate row and verifier result that supports it.
- **Leaderboard tab:** the board with a "not published" banner and the reason, or a rank with its evidence link.
- **Empty state:** "No rank yet. The gates below show what a publishable entry needs."

## Feedback and consequences

- **Before commitment:** the preview shows each gate's current verdict and the smallest change that would flip it.
- **After commitment:** `publishable:false` with the first failing gate, the full gate list, and no rank written to the board.
- **Warnings:** a board whose smallest `runCount` is below five is amber on V10 even if the average is high.
- **Never hide:** a null knob, a missing verifier, or an evidence item that does not match its gate.

## Progression and unlocks

- **New player:** one run and a read-only gate card; the lesson is that a rank is a claim with evidence.
- **Mid game:** the fairness knobs and verifier panel unlock, and the student can watch V1 flip.
- **Later:** multi-run boards, mixed-size comparison and evidence parity, where the student must reconcile a published bundle against a recomputed gate set.

## Failure and recovery

- "This board has one run. At least five runs are needed before a rank can publish." -> Runs panel.
- "Fairness knobs are unset. A null knob cannot pass the fairness gate." -> knob form.
- "The verifier is missing, so the evidence is incomplete. Attach it or publish nothing." -> Verifiers panel.
- "The smallest run on this board has fewer than five attempts, so the board is not rankable." -> Compare drawer.
- "The published evidence says pass, but the recomputed gate says fail." -> evidence parity card.
- Every refusal keeps the submission intact with the gate code and the next valid action.

## Workers and automation

An automated submission job follows the same gates as a human one - there is no fast lane. The job view shows the gate verdicts, the autonomy label, and whether the rank was written or refused, so a student can trust an automated board entry only as far as its evidence.

## Accessibility and comfort

- Gate status is icon + word (pass/fail/not evaluated) + color, and `publishable:false` is written as a sentence.
- The run table uses tabular figures and explicit units ("runs", "attempts"), and the smallest `runCount` is highlighted as text.
- The compare drawer is keyboard reachable, and the evidence links are real focus targets.
- Reduced motion: the gate rows settle with no sweep; sound is opt-in and never signals a pass alone.

## Player mental model and learnability

- **Prerequisites:** the student knows a benchmark produces runs, scores and a leaderboard, and that a score is not a rank.
- **Likely misconception:** a green summary means the gate ran. The correction is that each claim expands to a verifier result, and a missing verifier is a fail.
- **First success:** submitting one run, reading the named V10 refusal, and adding runs until the gate flips.
- **Teaching order:** one-run refusal -> null knobs -> missing verifier -> smallest-run floor -> evidence parity.
- **Safe practice:** a scratch board where submissions can be deleted; nothing here affects a real ranked board.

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

- Gate evaluation and the release report are validity authority; the UI displays their verdicts.
- Rankability and small-sample exclusion are runner authority; the UI shows the smallest run and the verdict.
- Capability enforcement decides whether a verifier is present; the UI can only report coverage.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.

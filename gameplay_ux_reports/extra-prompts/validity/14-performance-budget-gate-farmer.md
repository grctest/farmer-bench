# Performance budget gate - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/validity/14-performance-budget-gate-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Not supported - budgets, a committed p95 baseline, a profile comparison and a calibration acceptance gate all exist and feed the release path, but the dashboard has no performance surface, and the `--profile` command does not fail on a p95 breach even though it reports one.

## What the prompt asks for

- See every labelled budget and the committed baseline it is compared against.
- Exercise every label; no label may be skipped silently.
- Check each sample: warmup and median against its budget, with a clear pass state.
- Compare p95 against the baseline tolerance, not only the median.
- Inflate one p95 in a labelled probe and see the comparison report a failure.
- Turn calibration band dispositions into a publish decision, not a report line.
- Wire a performance or calibration failure into the validity report or release workflow.
- Label an advisory profile as advisory instead of showing it as a pass.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Budget table: label, budget, warmup, median, p95, tolerance, state | no | no | no | `BudgetCheck` (`src/farmbench/validity/performance.ts:52-58`) and `PerformanceSample` (`:213-229`) exist; no component imports them |
| Baseline panel with id, version and per-label p95 | no | no | no | `PERFORMANCE_BASELINE` (`performance.ts:592-605`) is a module constant with `label: 'local-reference-v1'` and `toleranceMultiplier: 3`; no route projects it |
| Every label exercised, none skipped silently | partial | no | no | `--profile` computes `labelCoverage` and fails on a missing label (`scripts/validity-gates.ts:298-303,311`); the non-strict `comparePerformanceProfile` silently skips a label with no expected p95 (`performance.ts:633-637`) |
| p95 above tolerance reported as a failure | partial | no | no | It is reported in `comparison.failures` (`performance.ts:623-648`), and `--collect` folds parity into `publishable` (`scripts/validity-gates.ts:667-668`); but `--profile`'s exit code is `labelCoverage.pass && parityView.pass` (`:311`), so a p95 breach does not fail the command |
| Inflate one p95 in a labelled probe | no | no | no | No probe surface; the comparison is a pure function over a profile |
| Calibration gate is a publish decision | partial | no | no | `calibrationAcceptanceGate` (`src/farmbench/validity/calibration.ts:1409`) is emitted by `scripts/calibration-report.ts:1310` and can exit nonzero (`:1431-1434`); V8 `evaluateCalibration` (`gates.ts:906-927`) is mandatory; no UI shows either |
| Wiring panel naming each consumer | no | no | no | Release runs a calibration-report step and `--collect` (`scripts/release.ts:126-158`) but no `--profile` step; no surface reports the wiring |
| Advisory profile labelled as advisory | no | no | no | Nothing distinguishes the profile's `pass` (labels + parity) from the comparison verdict |
| "No baseline" and "not exercised" states | no | no | no | A label with no baseline is skipped rather than shown as "no baseline" (`performance.ts:633-637`); no UI renders per-label state |
| Finding workflow | no | no | no | No validity finding action exists |

Legend: yes = the surface supports it today; partial = an adjacent element exists but does not do the job; no = nothing in the dashboard does it. Guided Farm = the game screen and Farm Office desks; Manual = the action and wizard forms; AI cockpit = Runs, Run detail and Jobs.

## Gaps

- No frontend or route reads the performance machinery. `runPerformanceSuite`, `runPerformanceProfile` and `comparePerformanceProfile` are called only from `scripts/validity-gates.ts:357-359`, `:660-661`, `:278-279` and from the release collection.
- The `--profile` artifact is internally inconsistent as a gate: it carries `comparison` and a `pass: labelCoverage.pass && parityView.pass` (`scripts/validity-gates.ts:304-313`), so an exceeded p95 is printed but exits 0. A player-facing "within budget" chip built on that `pass` would lie.
- `--collect` does include the p95 comparison through `performanceParity.pass` in `publishable` (`:667-668`), but the release workflow runs no `--profile` step, so the standalone profile artifact is never part of a release.
- `comparePerformanceProfile` skips any label absent from `expectedP95Ms` (`performance.ts:633-637`) while `comparePerformanceProfileStrict` fails it (`:651-674`); only `performanceProfileGate` exposes the strict option (`:689-698`), and nothing calls it in the release path.
- Calibration reaches release as a report artifact consumed by `--collect --calibration-evidence` (`scripts/release.ts:126-158`, `scripts/validity-gates.ts:593-606`), but the acceptance disposition is buried in a JSON file; V8's evidence string (`gates.ts:919-925`) names only failing metric ids.
- There is no per-label "not exercised" state anywhere: `runPerformanceSuite` always runs every budget check (`performance.ts:155-190`), so absence can only happen in a hand-built profile.
- No probe, wiring panel, advisory label or finding exists.

## Proposed UX

- **Integrity desk -> Performance tab, Performance card:** "6 budgets - 5 within, 1 exceeded" plus a wiring chip (Gated / Advisory / Not wired) and a link to the table. Never a green summary that hides a breach.
- **Budget table:** one row per label with budget, warmup, median, p95, baseline tolerance and a state chip (Within / Exceeded / No baseline / Not exercised) with icon + text. Times are milliseconds with tabular figures; the table is the accessible alternative to any chart.
- **Baseline panel:** baseline id and version (`local-reference-v1`), tolerance multiplier, each label's expected p95 and this run's delta. A label with no expected value reads "no baseline - cannot compare", never within budget.
- **Breach probe card:** pick a label, inflate its p95, show both values, the expectation ("the comparison reports a failure") and what a pass would mean ("a finding"), with Restore in a banner.
- **Calibration gate row:** the accept/reject disposition with the bands that drove it, and "publish decision" or "report only" as its wiring state.
- **Wiring panel:** one row per consumer - validity collection, profile command, calibration report, release workflow - each "runs" or "does not run", with the gap in amber.
- **Empty state:** "No performance profile for this run. Run the suite on a seed-1 season."
- Primary flow: (1) notice the card; (2) open a label and read warmup, median, p95 and tolerance; (3) run the suite and confirm every label was exercised; (4) compare p95 against the baseline; (5) inflate one p95 and read the reported failure; (6) check the calibration gate and wiring; (7) restore and file a finding if the profile was advisory.

## Data and server needs

- Add `GET /api/validity/performance` returning `{ budgets: { label, maxMs, warmupMs, medianMs, p95Ms, baselineP95Ms?, tolerance, state }[], baseline: { id, version, toleranceMultiplier }, comparison: { pass, failures }, calibration: { disposition, bands, publishDecision }, wiring: { collection, profile, calibrationReport, release }, profileHash }`, projected from `runPerformanceSuite`, `comparePerformanceProfile` and `calibrationAcceptanceGate`.
- Fix the profile verdict before it is shown: make `--profile`'s `pass` include `comparison.pass` (or expose the fields separately and label the comparison as advisory) - a UI must never render a breach as a pass.
- Use the strict comparison for the gate view so a label with no baseline fails as "no baseline" instead of disappearing (`performance.ts:651-674`).
- Add `POST /api/validity/performance/probe` and `DELETE .../probe` for p95 inflation on a server-side copy; the real profile is never edited.
- Extend `ValiditySummaryView` (`src/_elysia/app/src/protocol.ts:244-260`) with a performance/calibration row carrying the state and the failing label, or add a dedicated release entry.
- Findings post as `InboxEntryView` entries carrying the label and both values; no seeds or machine details reach the client.

## Accessibility

- Keyboard path through the budget table and probe dialog; focus returns to the originating label after restore.
- Within, exceeded, no-baseline and not-exercised states use icon + text, never color alone.
- Times are milliseconds with tabular figures; the table is the accessible alternative to any chart.
- Reduced motion: no animated bars - the numbers and states change directly.
- "p95", "median", "warmup", "baseline" and "budget" get first-use tooltips.

## Player mental model and learnability

- **Prerequisites:** a budget is a ceiling, a baseline is a committed reference, p95 is a tail measure, and a gate is different from a profile.
- **Likely misconception:** "The profile looks fine, so the release is gated." A profile is advisory unless a gate consumes it - and today the `--profile` command itself does not fail on a p95 breach.
- **First success:** inflate one p95 and see the baseline comparison fail.
- **Teaching order:** budget -> measured samples -> baseline -> p95 -> breach -> gate wiring.
- **Safe practice:** inflation is a labelled test on a copy; restore is one action.

## Usability risks

- **A green summary hides an unexercised label** - prevention: every label has a row and a "not exercised" state; recovery: run the suite again.
- **A profile is mistaken for a gate** - prevention: the wiring panel names each consumer, and the card chip says Advisory when nothing consumes it; recovery: file a finding.
- **p95 is misread as the median** - prevention: separate columns with plain-language headers; recovery: open the label's samples.
- **A missing baseline is read as a pass** - prevention: a distinct "no baseline" state and a strict comparison in the gate view; recovery: file a baseline gap.

## Emotional experience and pacing

- **Before:** skepticism - a fast-looking profile is easy to like and easy to over-trust.
- **During:** diligence, with a mechanic's satisfaction as each label is checked against its budget.
- **After:** confidence when the breach path is wired; concern when the profile was only filed.
- **Peak and ending:** the peak is an inflated p95 actually blocking a release; the ending is a gated performance result or a filed finding.

## Juice and feedback moments

- **A budget is within tolerance** (level 1): the row settles with its numbers; reduced motion: instant settle; sound: none.
- **A breach is reported** (level 2): a calm amber card with the label and both values; reduced motion: static card; sound: one low note, opt-in.
- **Release accepted with performance gated** (level 3): a static stamp with the baseline version; reduced motion: same; sound: quiet completion, opt-in.

## Open questions

- Should students see performance budgets, or only operators?
- What tolerance is meaningful for a 365-day season on varied hardware?
- Should performance block every release, or only regressions against the baseline?
- How do we explain p95 to a non-statistician without flattening it into "average"?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Every budget label shows warmup, median, p95 and its budget or a "not exercised" state.
- [ ] A p95 above the committed tolerance is reported as a failure, and the command that produced it exits nonzero.
- [ ] A missing baseline shows "no baseline", never pass.
- [ ] A performance or calibration failure is wired into release, or its absence is shown as a finding.
- [ ] An advisory profile is labelled and never shown as a passing gate.

## Core dependencies (out of scope)

- Performance budgets, the committed baseline and the profile comparison are validity authority.
- Calibration band acceptance is validity authority.
- The release gate consumes the performance and calibration verdicts; the UI displays them.

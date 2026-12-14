# Performance budget gate - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/validity/14-performance-budget-gate-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - `--profile` now compares strictly, prints the baseline identity and per-label p50/p95/baseline/limit/delta rows, and exits nonzero on a p95 breach, but the dashboard still has no Performance card, budget table, baseline panel, probe, wiring panel, calibration row or finding workflow, and release still does not run `--profile`.

## What the prompt asks for

- See every labelled budget and the committed baseline it is compared against.
- Exercise every label; no budget label may be skipped silently.
- Check each sample: warmup and median elapsed time against the budget, with a clear pass state.
- Compare p95 against the committed baseline tolerance, not only the median.
- Inflate one p95 in a labelled probe and see the comparison report a failure.
- Turn calibration band dispositions into a publish decision, not a report line.
- Wire a performance or calibration failure into the validity report or the release workflow.
- Label an advisory profile as advisory instead of showing it as a pass.
- Show "no baseline" and "not exercised" honestly, never as within budget or a green tick.
- Attach a finding to the run when the profile or wiring is not gated.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Budget table: label, budget, warmup, median, p95, tolerance, state | no | no | no | `performanceBaselineRows` emits label, p50, p95, baseline, limit, delta and state (`src/farmbench/validity/performance.ts:692-723`); no component imports it |
| Baseline panel: id, version, per-label p95, delta | no | no | no | Artifact carries baseline identity `local-reference-v1` x3 (`scripts/validity-gates.ts:312-316`) and rows (`:318`); `PERFORMANCE_BASELINE` is defined at `performance.ts:592-605`; no route projects it |
| Every label exercised, none skipped silently | no | no | no | `--profile` lists expected/present/missing (`validity-gates.ts:284-307`); strict comparison fails an unbudgeted label (`performance.ts:666-669`) |
| Warmup checked per label | no | no | no | Warmups run but their timings are discarded (`performance.ts:283-285`); the profile stores only counts (`:238-239`); `PerformanceBaselineRow` has no warmup field (`:680-689`) |
| Median shown beside p95 | no | no | no | `p50Ms` exists in the sample (`performance.ts:215`) and the row (`:682`); nothing renders it |
| p95 above tolerance reported as failure | no | no | no | `comparison.failures` names label and limit (`performance.ts:644-646`); `--profile` includes it in `pass` (`validity-gates.ts:321`) and exits nonzero (`:329`) |
| Breach probe: inflate one p95 | no | no | no | The comparison is a pure function over a profile (`performance.ts:623-677`); no probe control or route exists |
| Calibration disposition is a publish decision | no | no | no | `calibrationAcceptanceGate` (`src/farmbench/validity/calibration.ts:1414`) is printed by `scripts/calibration-report.ts:1310` and exits nonzero (`:1442-1446`); V8 `evaluateCalibration` (`gates.ts:906-927`); no UI shows either |
| Wiring panel naming each consumer | no | no | no | Release runs calibration-report and `--collect` but no `--profile` (`scripts/release.ts:129-157`); no surface reports the wiring |
| Advisory profile labelled as advisory | no | no | no | The standalone `--profile` artifact is consumed by no release step (`release.ts:118-189`); no UI distinguishes a profile from a gate |
| "No baseline" state | no | no | no | Rows carry `state: 'no-baseline'` (`performance.ts:698-708`); `--collect` still skips such labels (`:638-642`, `validity-gates.ts:671`) |
| "Not exercised" state | no | no | no | Missing labels appear only in `labelCoverage.missing` (`validity-gates.ts:302-307`); the row state union has no not-exercised member (`performance.ts:688`) |
| Finding workflow | no | no | no | No validity finding action exists in the dashboard |

Legend: yes = the surface supports it today; partial = an adjacent element exists but does not do the job; no = nothing in the dashboard does it. Guided Farm = the game screen and Farm Office desks; Manual = the action and wizard forms; AI cockpit = Runs, Run detail and Jobs.

## Gaps

- No frontend or route reads the performance machinery. Only `scripts/validity-gates.ts:38-45` imports `runPerformanceProfile`, `performanceBaselineRows` and the comparisons; the run report builds validity from manifest/archive/ranking/outcome/provenance only (`src/_elysia/app/src/validity-summary.ts:141-147`, `routes/runs.ts:588-609`).
- Two unrelated budget systems exist with no unified view: `PERFORMANCE_BUDGETS` (tick 50 ms, observation 25 ms, ...) at `performance.ts:34-49`, and the profile baseline `expectedP95Ms` x3 at `:592-605`. The profile rows' "budget" is only the derived limit (`:710`), because the budget labels do not match the profile labels.
- `--collect` still uses the non-strict comparison (`validity-gates.ts:670-671`), so a label missing from the baseline silently passes in the release evidence path (`performance.ts:638-642`) while `--profile` now fails it. The two commands disagree about the same profile.
- Release never runs `--profile` (`release.ts:118-189`): the new baseline identity and per-label rows never reach a release decision; only `--collect`'s parity comparison is folded into `publishable` (`validity-gates.ts:677-678`).
- Warmup elapsed time is not recorded at all: `measureProfile` runs warmups then discards their timings (`performance.ts:283-285`), and the profile keeps only `warmupSamples`/`timedSamples` counts (`:238-239`), so the prompt's warmup-vs-budget column cannot be filled from the artifact.
- Failure strings name the p95 and the limit but not the baseline value (`performance.ts:645`, `:673`); the baseline is only in the row's `baselineP95Ms`/`deltaMs` (`:715-717`), which no surface prints.
- Calibration acceptance is buried in JSON (`calibration-report.ts:1408-1441`); the bands that drove the disposition are not named in the V8 evidence string, which lists only failing metric ids (`gates.ts:917-925`).
- There is no per-label "not exercised" row state: `PerformanceBaselineRow` is within/exceeded/no-baseline only (`performance.ts:688`), and absence is a separate `labelCoverage.missing` list (`validity-gates.ts:302-307`).
- The contract test covers within/exceeded/no-baseline rows and the strict no-baseline failure (`tests/unit/zz-todo-v3-contracts.test.ts:260-323`), but it cannot run here because `fast-check` is missing from `node_modules` (imported at `:7`) - an environment gap, not a UI surface.
- No probe, wiring panel, advisory label, calibration row or finding exists anywhere in the dashboard, including the Integrity desk (`src/_astro/src/components/game/integrity-desk.tsx:250-738`) and the run Evidence card (`src/_astro/src/components/play/evidence-card.tsx:72-124`).

## Proposed UX

- **Integrity desk -> Performance tab, Performance card:** "7 budgets - 6 within, 1 exceeded" plus a wiring chip (Gated / Advisory / Not wired), a baseline chip (`local-reference-v1`, x3) and a link to the table. Never a green summary that hides a breach.
- **Budget table:** one row per label with warmup, p50, p95, baseline p95, limit, delta and a state chip (Within / Exceeded / No baseline / Not exercised) using icon + text. Times in ms with tabular figures; the table is the accessible alternative to any chart.
- **Baseline panel:** baseline id and version, tolerance multiplier, each label's expected p95 and this run's delta (`p95 - baseline`, as `performanceBaselineRows` computes at `performance.ts:717`). A label with no expected value reads "no baseline - cannot compare", never within budget.
- **Breach probe card:** pick a label, inflate its p95 on a copy, show both values, the expectation ("the comparison reports a failure") and what a pass would mean ("a finding"), with Restore in a banner.
- **Calibration gate row:** the accept/reject disposition with the bands that drove it, and "publish decision" or "report only" as its wiring state.
- **Wiring panel:** one row per consumer - `--profile`, `--collect`, calibration report, release workflow - each "runs" or "does not run", with the release gap in amber.
- **Empty state:** "No performance profile for this run. Run the suite on a seed-1 season."
- Primary flow: (1) notice the card; (2) open a label and read warmup, median, p95, baseline and limit; (3) run the suite and confirm every label was exercised; (4) compare p95 against the baseline; (5) inflate one p95 and read the reported failure; (6) check the calibration gate and wiring; (7) restore and file a finding if the profile was advisory.

## Data and server needs

- Add `GET /api/validity/performance` returning `{ budgets: { label, warmupMs?, p50Ms, p95Ms, baselineP95Ms, limitMs, deltaMs, state }[], baseline: { id, version, toleranceMultiplier }, comparison: { pass, failures }, calibration: { disposition, bands, publishDecision }, wiring: { profile, collection, calibrationReport, release }, profileHash }`, projected from `runPerformanceProfile`, `performanceBaselineRows` and `calibrationAcceptanceGate`.
- Record per-label warmup elapsed time in `measureProfile`/`PerformanceSample` so the warmup column is measured, not blank (`performance.ts:283-285`).
- Use `comparePerformanceProfileStrict` in `--collect` as well (`validity-gates.ts:671`) so "no baseline" cannot pass the release evidence path.
- Add `POST /api/validity/performance/probe` and `DELETE .../probe` for p95 inflation on a server-side copy; the real profile is never edited.
- Extend `ValiditySummaryView` (`src/_elysia/app/src/protocol.ts:256-260`) with a performance/calibration row carrying the state and the failing label, or add a dedicated release entry.
- Findings post as inbox entries carrying the label, p95 and baseline; no seeds or machine details reach the client.

## Accessibility

- Keyboard path through the budget table and probe dialog; focus returns to the originating label after restore.
- Within, exceeded, no-baseline and not-exercised states use icon + text, never color alone (the existing badge pattern in `evidence-card.tsx:106-108` is the model).
- Times are milliseconds with tabular figures, matching the existing `tabular-nums` tables (`integrity-desk.tsx:405`, `:493`); the table is the accessible alternative to any chart.
- Reduced motion: no animated bars - the numbers and states change directly.
- "p95", "median", "warmup", "baseline", "budget" and "tolerance" get first-use tooltips.

## Player mental model and learnability

- **Prerequisites:** a budget is a ceiling, a baseline is a committed reference, p95 is a tail measure, and a gate is different from a profile.
- **Likely misconception:** "The profile prints and looks fine, so release is gated." The `--profile` command now fails on a breach, but release still never runs it (`release.ts:118-189`), so the artifact remains advisory in practice.
- **First success:** inflate one p95 and see the baseline comparison fail.
- **Teaching order:** budget -> measured samples -> baseline -> p95 -> breach -> gate wiring.
- **Safe practice:** inflation is a labelled test on a copy; restore is one action.

## Usability risks

- **A green summary hides an unexercised label** - prevention: every label has a row and a "not exercised" state; recovery: run the suite again.
- **A profile is mistaken for a gate** - prevention: the wiring panel names each consumer, and the card chip says Advisory when release does not run `--profile`; recovery: file a finding.
- **p95 is misread as the median** - prevention: separate p50 and p95 columns with plain-language headers; recovery: open the label's samples.
- **A missing baseline is read as a pass** - prevention: a distinct "no baseline" state and the strict comparison in every gate view; recovery: file a baseline gap.

## Emotional experience and pacing

- **Before:** skepticism - a fast-looking profile is easy to like and easy to over-trust.
- **During:** diligence, with a mechanic's satisfaction as each label is checked against its budget.
- **After:** confidence when the breach path is wired; concern when the profile was only filed.
- **Peak and ending:** the peak is an inflated p95 actually blocking a release; the ending is a gated performance result or a filed finding.

## Juice and feedback moments

- **A budget is within tolerance** (level 1): the row settles with its numbers; reduced motion: instant settle; sound: none.
- **A breach is reported** (level 2): a calm amber card with the label, p95 and baseline; reduced motion: static card; sound: one low note, opt-in.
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
- [x] A p95 above the committed tolerance is reported as a failure and the command that produced it exits nonzero - satisfied by `--profile` only (`validity-gates.ts:321`, `:329`), with no UI.
- [ ] A missing baseline shows "no baseline", never pass - the row state exists (`performance.ts:698-708`), but `--collect` still skips it (`:638-642`).
- [ ] A performance or calibration failure is wired into release, or its absence is shown as a finding.
- [ ] An advisory profile is labelled and never shown as a passing gate.

## Core dependencies (out of scope)

- Performance budgets, the committed baseline and the profile comparison are validity authority.
- Calibration band acceptance is validity authority.
- The release gate consumes the performance and calibration verdicts; the UI displays them.

## Progress (2026-12-13)

- **Ledger:** **Partially supported** · status `open` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-04-information-integrity-interaction-validity.md`.
- **Delivered since the report** (wave run, per the area plan): evidence drawer, release panel + `GET /release`, integrity and run-verify tabs (Boundaries/Records/Money), info workbench, scheduler fairness.
- **Still open:**
  - No frontend or route reads the performance machinery. Only `scripts/validity-gates.ts:38-45` imports `runPerformanceProfile`, `performanceBaselineRows` and the comparisons; the run report builds validity from manifest/archive/ranking/outcome/provenance only (`src/_elysia/app/src/validity-summary.ts:141-147`, `routes/runs.ts:588-609`).
  - Two unrelated budget systems exist with no unified view: `PERFORMANCE_BUDGETS` (tick 50 ms, observation 25 ms, ...) at `performance.ts:34-49`, and the profile baseline `expectedP95Ms` x3 at `:592-605`. The profile rows' "budget" is only the derived limit (`:710`), because the budget labels do not match the profile labels.
  - `--collect` still uses the non-strict comparison (`validity-gates.ts:670-671`), so a label missing from the baseline silently passes in the release evidence path (`performance.ts:638-642`) while `--profile` now fails it. The two commands disagree about the same profile.
  - Release never runs `--profile` (`release.ts:118-189`): the new baseline identity and per-label rows never reach a release decision; only `--collect`'s parity comparison is folded into `publishable` (`validity-gates.ts:677-678`).
  - Warmup elapsed time is not recorded at all: `measureProfile` runs warmups then discards their timings (`performance.ts:283-285`), and the profile keeps only `warmupSamples`/`timedSamples` counts (`:238-239`), so the prompt's warmup-vs-budget column cannot be filled from the artifact.
  - Failure strings name the p95 and the limit but not the baseline value (`performance.ts:645`, `:673`); the baseline is only in the row's `baselineP95Ms`/`deltaMs` (`:715-717`), which no surface prints.
  - Calibration acceptance is buried in JSON (`calibration-report.ts:1408-1441`); the bands that drove the disposition are not named in the V8 evidence string, which lists only failing metric ids (`gates.ts:917-925`).
  - There is no per-label "not exercised" row state: `PerformanceBaselineRow` is within/exceeded/no-baseline only (`performance.ts:688`), and absence is a separate `labelCoverage.missing` list (`validity-gates.ts:302-307`).
  - The contract test covers within/exceeded/no-baseline rows and the strict no-baseline failure (`tests/unit/zz-todo-v3-contracts.test.ts:260-323`), but it cannot run here because `fast-check` is missing from `node_modules` (imported at `:7`) - an environment gap, not a UI surface.
  - No probe, wiring panel, advisory label, calibration row or finding exists anywhere in the dashboard, including the Integrity desk (`src/_astro/src/components/game/integrity-desk.tsx:250-738`) and the run Evidence card (`src/_astro/src/components/play/evidence-card.tsx:72-124`).
- **Verification:** 2026-12-13 wave audit (area plan wave status); not spot-checked in source in this pass.

# Performance budget gate - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/validity/14-performance-budget-gate-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Not supported - the performance budgets, committed baseline, p95 comparison and profile gate exist in validity code and feed the collection's `publishable` (`performance.ts:31-55,705-857`, `validity-gates.ts:677-693`), but the dashboard has no performance surface at all: no budget table, baseline panel, breach probe or wiring row, and the release evidence list does not even name performance as not published (`release-evidence.ts:19-129`).

## What the prompt asks for

- See every labelled budget and the committed baseline it is compared against.
- Exercise every label; no label may be skipped silently.
- Check each sample: warmup and median elapsed time against the budget, with a clear pass state.
- Compare the tail: p95 against the committed baseline tolerance, not only the median.
- Probe a breach: inflate one p95 past tolerance and see the comparison report a failure.
- Gate calibration: band dispositions become a publish decision, not a report line.
- Wire the release: a performance or calibration failure is part of the validity report or the release workflow.
- Know if it is advisory: a profile with no gate is labelled, not shown as a pass.
- Surfaces: the Integrity desk's Performance card, the run report's Performance section and the performance entry on the release panel; brief Manual forms; brief AI job detail with samples, baseline deltas and whether the result reached a gate.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Performance card with budget states and wiring | no | no | no | No performance projection exists in `protocol.ts` or any route; the release evidence list omits performance entirely (`release-evidence.ts:19-129`) |
| Budget table per label with warmup, median, p95 and budget | no | no | no | `PerformanceSample` carries p50, p95, min, max and samples (`performance.ts:218-234`), but there is no per-label warmup time - warmup is a profile-level sample count (`performance.ts:236-260,513-518`) |
| Baseline panel with id, version and per-label p95 | no | no | no | One committed baseline exists (`performance.ts:705-718`); no route serves it |
| Breach probe | no | no | no | No probe concept in client or server |
| Calibration gate row with accept/reject disposition | no | no | no | V8 is a `not-evaluated` gate row (`release-panel.tsx:204-206`); band results and the acceptance gate are CLI JSON only (`calibration.ts:1413-1470`; `scripts/calibration-report.ts:1291-1374`) |
| Release denial by performance or calibration | no | no | partial | The collection's `publishable` includes performance parity (`validity-gates.ts:677-693`), and the workflow can end `blockedBy: 'release-evidence'` (`release.ts:303-312`), but no denial names performance or calibration |
| Advisory profile labelled, not shown as a pass | no | no | no | Nothing is shown, so nothing is labelled |
| "Not exercised" state rather than a zero or a tick | no | no | no | The state exists only in the CLI profile output (`validity-gates.ts:286-311`) |
| Receipt of the comparison or attempt | no | no | no | No receipt surface |
| File a finding from a label or wiring | partial | no | no | The Integrity desk findings card is generic (`integrity-desk.tsx:1154-1225`) with no performance input |

Legend: yes = fully served; partial = some published data or a generic surface exists; no = no player-facing affordance.

## Gaps

- No dashboard performance surface, and no not-published entry either: the release panel is silent about performance (`release-evidence.ts:19-129`), while it does name V5 realism parity's p95 budget cases (`release-evidence.ts:48-54`).
- The path that gates release uses the non-strict comparison (`comparePerformanceProfile`, `validity-gates.ts:678`), which silently skips a label missing from the baseline (`performance.ts:736-762`, the `continue` at 755). The strict comparison that fails it (`performance.ts:764-789`) is used only by the profile command (`validity-gates.ts:282`).
- A required label entirely absent from the profile is not checked in the collection path; the missing-label check exists only in the profile command (`validity-gates.ts:286-295`), and `REQUIRED_PROFILE_LABELS` is exported but never used (`performance.ts:720-731`).
- `performanceProfileGate` exists but has no caller outside its own file (`performance.ts:838-857`).
- Performance reaches the collection's `publishable` (`validity-gates.ts:685`), but `evaluatePublicationGate` never consumes it (`publish-gate.ts:47-127`); the workflow catches it only at the end through the collection artifact, and the block reason is the generic `release-evidence` (`release.ts:303-312`).
- Warmup is a count, not a measured time (see table): the prompt's "warmup and median against the budget" cannot be shown per label today.
- The budget suite has six labels (`performance.ts:39-55`) while the profile baseline has seven (`performance.ts:705-731`), so a budget and a baseline tolerance can disagree with nothing naming the difference.
- Calibration dispositions reach V8 only through `--calibration-evidence` (`validity-gates.ts:609-618`); the acceptance registry, deviation reviews and reconciliation (`calibration.ts:1413-1470,1485-1600,1634-1659`) are JSON-only, so a calibration decision can live only in a report - the exact finding the prompt warns about.
- The only calibration decision visible in the dashboard is the catalog provenance tag "decision accept (band, until date)" (`catalog-provenance.ts:114-118`; `evidence-card.tsx:379-386`) - a surprising home for it.
- No probe, restore, baseline picker, or receipt.

## Proposed UX

One Performance card in the run detail Report tab, below the Release panel, collapsed by default behind "Performance evidence", with progressive disclosure.

- **Header strip:** a verdict chip (`within budget` / `exceeded` / `not compared` / `advisory only`), a baseline chip (`local-reference-v1 · committed 2026-…`), and a wiring chip that states the truth: `counts as a gate` or `profile only - does not gate`.
- **Budget table:** one row per label - plain label name, budget in ms, warmup (`2 samples` at the profile level or `not measured per label`), median ms, p95 ms, baseline tolerance ms, delta ms, and a state word (`within` / `exceeded` / `no baseline` / `not exercised`). "Not exercised" and "no baseline" rows are pinned to the top and counted in the summary sentence.
- **Baseline panel:** the committed baseline's id, version and date, its p95 per label and this run's delta, with a picker by version and date rather than file path.
- **Breach probe drawer** (labelled test): preselects the inspected label, the stepper's minimum is the tolerance and its default is the current p95 plus one step, both values always side by side, the expectation ("comparison fails") and the observed verdict kept on the card. `Restore` returns the real samples.
- **Calibration row:** the accept/reject disposition, the bands that drove it, accepted and rejected counts, registry blockers, and a per-deviation chip `accepted until <date>` beside `within band` so a waiver never looks like a pass.
- **Wiring panel:** each consumer path separately - validity collection, publish gate, release workflow - with the words `consumes` or `does not consume`.
- **Receipt:** after a comparison or a release attempt the card keeps the per-label failure list, the baseline version and the calibration disposition, until dismissed.
- **Empty state:** "No performance profile for this run. Run the suite on a seed-1 season."

Primary flow: Runs -> finished run -> Report -> Performance evidence -> scan the pinned rows -> open one label -> read warmup, median, p95 and tolerance -> Probe -> inflate -> read the failure -> Restore -> check the calibration row -> read the wiring chips -> attempt release -> read whether performance was named.

## Data and server needs

- Add a `performance` section to `ValiditySummaryView` (`protocol.ts:412-419`) with per-label rows (budget, warmup, median, p95, baseline, limit, delta, state), the baseline identity, the comparison verdict, the parity verdict and the calibration disposition.
- Serve the profile and comparison from `dist/validity-evidence-collection.json` (`validity-gates.ts:676-692`) through a runs route; do not run the suite in the request path.
- Serve calibration acceptance evidence from `dist/calibration-evidence.json` (`release.ts:16,130-139`) or extend the calibration report route with `acceptance`, `acceptanceGate`, `accepted` and `rejected` (`scripts/calibration-report.ts:1372-1429`).
- Add performance entries to `NOT_PUBLISHED_RELEASE_EVIDENCE` (`release-evidence.ts:19-129`) until the data is served, so the release panel is honest in the meantime.
- Make the gating comparison strict and check every `REQUIRED_PROFILE_LABELS` entry (`performance.ts:720-789`), or label the non-strict result explicitly as partial.
- Have `evaluatePublicationGate` consume the performance and calibration verdicts so a denial can name them (`publish-gate.ts:47-127`).
- A probe endpoint, restricted to practice runs, that inflates a value without editing a committed baseline.

## Accessibility

- Keyboard path through the budget table, the calibration row and the probe drawer; focus returns to the originating label on close.
- Within, exceeded, no-baseline and not-exercised states use icon plus text, never colour alone.
- Times are milliseconds with tabular figures; the table is the accessible alternative to any chart.
- Reduced motion: no animated bars; the numbers and states change directly.
- Tooltips on first use for "p95", "median", "warmup", "baseline" and "budget".
- At 360 px the budget table becomes one card per label (median, p95, budget) with no horizontal scroll, and the probe stepper buttons are 44 px.
- Axe clean with the probe drawer open; headers read "p95 (tail)", "median" and "budget (ms)" so the accessible name is more than "p95".

## Player mental model and learnability

- **Prerequisites:** a budget is a ceiling, a baseline is a committed reference, p95 is a tail measure, and a gate is different from a profile.
- **Likely misconception:** "The profile looks fine, so the release is gated." A profile is advisory unless a gate consumes it.
- **First success:** inflate one p95 and see the baseline comparison fail.
- **Teaching order:** budget -> measured samples -> baseline -> p95 -> breach -> gate wiring.
- **Safe practice:** inflation is a labelled test on a copy; restore is one action.

## Usability risks

- **A green summary hides an unexercised label** - prevention: every label has a row and a "not exercised" state, pinned and counted; recovery: run the suite again.
- **A profile is mistaken for a gate** - prevention: the wiring panel names each consumer; recovery: file a finding.
- **p95 is misread as the median** - prevention: separate columns with plain-language headers; recovery: open the label's samples.
- **A missing baseline is read as a pass** - prevention: a distinct "no baseline" state; recovery: file a baseline gap. Today the non-strict comparison literally skips it (`performance.ts:755`).
- **A "not exercised" row sits below the fold and is missed** - prevention: not-exercised rows are pinned to the top and counted in the summary; recovery: rerun the suite from the row.
- **The probe value is clamped back to tolerance and never breaches** - prevention: the probe explicitly allows a value above tolerance and displays both; recovery: if the comparison still passes, file a finding.

## Emotional experience and pacing

- **Before:** skepticism - a fast-looking profile is easy to like and easy to over-trust.
- **During:** diligence with a mechanic's satisfaction as each label is checked against its budget.
- **After:** confidence when the breach path is wired; concern when the profile was only filed.
- **Peak and ending:** the peak is an inflated p95 actually blocking a release; the ending is a gated performance result or a filed finding.

## Juice and feedback moments

- **A budget is within tolerance** (level 1): the row settles with its numbers; reduced motion: instant settle; sound: none.
- **A breach is reported** (level 2): a calm amber card with the label and both values; reduced motion: static card; sound: one low note, opt-in.
- **Release accepted with performance gated** (level 3 at a milestone; level 1 in the evidence view): a static stamp with the baseline version; reduced motion: same; sound: quiet completion, opt-in.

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
- [ ] A p95 above the committed tolerance is reported as a failure.
- [ ] A missing baseline shows "no baseline", never pass - including in the path that gates release.
- [ ] A performance or calibration failure is wired into release and named in the denial, or its absence is shown as a finding.
- [ ] An advisory profile is labelled and never shown as a passing gate.
- [ ] No raw label id or baseline path appears without a plain name and a unit.
- [ ] Every time is in milliseconds, bounded, and shown with its budget or a "not exercised" state.
- [ ] The breach probe preselects the inspected label, cannot silently clamp, and the card keeps both values.
- [ ] At 360 px there is no horizontal overflow, targets are 44 px, and axe is clean with the probe open.
- [ ] A test inflates a p95 past tolerance and asserts the comparison reports a failure.
- [ ] A test removes one required label from the profile and asserts the gating path fails rather than skipping it.

## Core dependencies (out of scope)

- Performance budgets, the committed baseline and the profile comparison are validity authority (`performance.ts:31-55,705-857`).
- Calibration band acceptance, the blocker registry and deviation reviews are validity authority (`calibration.ts:1413-1700`).
- The release gate consumes the performance and calibration verdicts (`publish-gate.ts:47-127`; `release.ts:303-312`); the UI displays them.

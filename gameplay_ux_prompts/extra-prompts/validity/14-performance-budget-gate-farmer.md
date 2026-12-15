# Performance budget gate - gameplay UX prompt

> Adapted from `prompts/extra-prompts/validity/14-performance-budget-gate-farmer.md`. Focus: the Guided Farm / evidence experience of seeing performance compared against a committed baseline and gating a release instead of emitting an advisory profile.

## Player fantasy

You are the pit crew chief. A season that runs hot must not be published just because it produced a pretty profile - the committed baseline is the reference, and a breach should stop the release. You get to inflate one p95 past tolerance and find out whether publication stops or the profile is merely filed.

## Goals

- **See the budgets:** every labelled budget and the committed baseline it is compared against.
- **Exercise every label:** no budget label may be skipped silently.
- **Check each sample:** warmup and median elapsed time against the budget, with a clear pass state.
- **Compare the tail:** p95 against the committed baseline tolerance, not only the median.
- **Probe a breach:** inflate one p95 past tolerance; the comparison must report a failure.
- **Gate calibration:** calibration band dispositions become a publish decision, not a report line.
- **Wire the release:** a performance or calibration failure is part of the validity report or the release workflow.
- **Know if it is advisory:** a profile with no gate is labelled, not shown as a pass.

## Where it appears

- **Guided Farm / evidence view:** the Integrity desk's Performance card, the run report's Performance section, and the performance entry on the release panel.
- **Manual:** the validity forms for running and inspecting the profile - brief.
- **AI cockpit:** the job detail showing samples, baseline deltas and whether the result reached a gate - brief.

## Core loop

1. **Notice** the Performance card: budgets within or exceeded, and whether release consumes the result.
2. **Open** a budget label and read warmup, median, p95 and the tolerance.
3. **Run** the suite and confirm each label was exercised.
4. **Compare** p95 against the committed baseline.
5. **Inflate** one p95 in a labelled probe and read the reported failure.
6. **Check** the calibration gate and the release wiring.
7. **Restore** the probe and file a finding if the profile was advisory.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Open performance evidence | Integrity > Performance | Run | Budget table and wiring state |
| Inspect a budget | Budget row | Label | Budget, warmup, median, p95, tolerance |
| Run the suite | Performance > Run | Fixed-seed season | Measured samples for every label |
| Compare against baseline | Performance > Compare | - | Per-label p95 delta and failure list |
| Inflate a p95 | Performance > Probe (labelled test) | Label, inflated value | A breach the comparison must report |
| Check the calibration gate | Performance > Calibration | - | The accept/reject disposition |
| Attempt release | Release > Publish | - | Denied by performance/calibration, or released |
| Restore the probe | Probe banner > Restore | - | Real samples return |
| File a finding | Performance > File finding | Label or wiring | A finding attached to the run |

- **Probe value:** a bounded millisecond stepper per label - minimum at the tolerance, default the current p95 plus one step - with the label preselected from the row and both values shown side by side.
- **Baseline picker:** lists committed baselines by version and date, not by file path; the budget table sorts by state with "not exercised" and "no baseline" pinned to the top.

## Screens and panels

- **Budget table:** label, budget, warmup, median, p95, baseline tolerance and state (within / exceeded / no baseline / not exercised).
- **Baseline panel:** the committed baseline's id and version, its p95 per label, and the delta from this run.
- **Breach probe card:** the inflated label, both values, the expectation ("comparison fails"), and what a pass would mean ("a finding").
- **Wiring panel:** whether performance and calibration results are part of the validity release report or the release commands - each path shown separately.
- **Calibration gate row:** the accept/reject disposition with the bands that drove it.
- **Empty state:** "No performance profile for this run. Run the suite on a seed-1 season."

## Feedback and consequences

- **Before commitment:** budgets, baseline and wiring state are visible before release; the probe is marked as a test.
- **After commitment:** a failure names the label and both values; a release denial names performance or calibration.
- **No baseline is not a pass:** a label without a committed baseline shows "no baseline - cannot compare", never within budget.
- **Honest unavailable:** a label that did not run shows "not exercised", never a zero or a green tick.
- **Never hide:** an advisory-only profile, a calibration decision that lives only in a report, or a self-check that release never runs.
- **Deal before commitment:** every row shows budget, tolerance and delta before a probe or a release, and the wiring panel states whether the result will count as a gate or only as a profile.
- **Receipt:** after the comparison or release attempt the card keeps the per-label failure list, the baseline version and the calibration disposition, until dismissed.

## Progression and unlocks

- **New player:** sees "performance: within budget / over" on their run.
- **Mid game:** the budget table and baseline panel unlock after the first release attempt.
- **Later:** the breach probe and finding workflow unlock.
- **Expert:** p95 trends across runs, per label, against the same baseline.

## Failure and recovery

- "p95 for `season_tick` is 412 ms, above the 300 ms baseline tolerance." -> Inspect the samples; optimise or file a finding.
- "The performance profile has no release consumer." -> That is a finding; the wiring panel says "advisory".
- "The self-check is not run by the release workflow." -> That is a finding; the wiring panel shows the gap.
- "The calibration decision exists only in a report." -> That is a finding, not a retry.
- Restoring the probe returns the real samples; nothing published is edited.

## Workers and automation

The suite runs as a job. Its view shows the sample counts, the baseline version and whether its result reached a gate, so an automated profile cannot be mistaken for an enforced budget.

## Accessibility and comfort

- Keyboard path through the budget table and probe dialog; focus returns to the originating label.
- Within, exceeded, no-baseline and not-exercised states use icon + text, never color alone.
- Times are shown in milliseconds with tabular figures; the table is the accessible alternative to any chart.
- Reduced motion: no animated bars; the numbers and states change directly.
- "p95", "median", "warmup", "baseline" and "budget" are explained in a tooltip on first use.
- At 360 px the budget table becomes one card per label (median, p95, budget) with no horizontal scroll, and the probe stepper buttons are 44 px.
- Axe clean (no serious/critical) with the probe dialog open; headers read "p95 (tail)", "median" and "budget (ms)" so the accessible name is more than "p95".

## Player mental model and learnability

- **Prerequisites:** a budget is a ceiling, a baseline is a committed reference, p95 is a tail measure, and a gate is different from a profile.
- **Likely misconception:** "The profile looks fine, so the release is gated." A profile is advisory unless a gate consumes it.
- **First success:** inflate one p95 and see the baseline comparison fail.
- **Teaching order:** budget -> measured samples -> baseline -> p95 -> breach -> gate wiring.
- **Safe practice:** inflation is a labelled test on a copy; restore is one action.

## Usability risks

- **A green summary hides an unexercised label** - prevention: every label has a row and a "not exercised" state; recovery: run the suite again.
- **A profile is mistaken for a gate** - prevention: the wiring panel names each consumer; recovery: file a finding.
- **p95 is misread as the median** - prevention: separate columns with plain-language headers; recovery: open the label's samples.
- **A missing baseline is read as a pass** - prevention: a distinct "no baseline" state; recovery: file a baseline gap.
- **A "not exercised" row sits below the fold and is missed** - prevention: not-exercised rows are pinned to the top and counted in the summary; recovery: rerun the suite from the row.
- **The probe value is clamped back to tolerance and never breaches** - prevention: the probe explicitly allows a value above tolerance and displays both; recovery: if the comparison still passes, file a finding.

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
- [ ] A p95 above the committed tolerance is reported as a failure.
- [ ] A missing baseline shows "no baseline", never pass.
- [ ] A performance or calibration failure is wired into release, or its absence is shown as a finding.
- [ ] An advisory profile is labelled and never shown as a passing gate.
- [ ] No raw label id or baseline path appears without a plain name and a unit.
- [ ] Every time is in milliseconds, bounded, and shown with its budget or a "not exercised" state.
- [ ] The breach probe preselects the inspected label, cannot silently clamp, and the card keeps both values.
- [ ] At 360 px there is no horizontal overflow, targets are 44 px, and axe is clean with the probe open.
- [ ] A test inflates a p95 past tolerance and asserts the comparison reports a failure.

## Core dependencies (out of scope)

- Performance budgets, the committed baseline and the profile comparison are validity authority.
- Calibration band acceptance is validity authority.
- The release gate consumes the performance and calibration verdicts; the UI displays them.

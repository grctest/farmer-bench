# Reference-year honesty - gameplay UX prompt

> Adapted from `prompts/extra-prompts/validity/03-reference-year-honesty-farmer.md`. Focus: the Guided Farm / evidence experience of recomputing a reference year from its committed seed and catching numeric drift that a single profitability boolean would hide.

## Player fantasy

You are the auditor with last year's ledger and the original seed. Instead of trusting the recorded summary, you re-derive it: final hash, outcome, net asset value, profit and harvested-lot counts. If one number drifts while the "profitable" flag still says yes, you are the one who sees it - and you also confirm the benchmark is honest enough not to secretly demand a profit.

## Goals

- **Name the fields:** finalHash, outcome, NAV, profit and harvested-lot counts are the artifact fields that must be recomputed.
- **Re-derive, don't trust:** the committed artifact is parsed and validated, and the attempt numbers come from the seed and artifact - not from an assertion.
- **Compare every field:** a drift check that only compares the `profitable` boolean is not evidence.
- **Probe the boolean:** keep `profitable` consistent while perturbing NAV, profit and lot counts; the check must fail.
- **Prove no floor:** an unprofitable reference year is valid evidence; the check deliberately enforces no profitability floor.
- **See the verdict gate:** the drift result is a release-gating status, not console prose the player never sees.
- **Keep the evidence path separate:** the reference-year check is evidence; publication runs through the release workflow, not a public "publish" verb.

## Where it appears

- **Guided Farm / evidence view:** the Integrity desk's Reference year card, the run report's Baselines section, and the reference-year gate row on the release panel.
- **Manual:** the validity forms for reading the artifact and triggering a recompute - brief.
- **AI cockpit:** the job detail showing the recompute inputs, the compared fields and the verdict's destination - brief.

## Core loop

1. **Notice** the Reference year card: when it last checked, which artifact it read, and whether the verdict reached the release gate.
2. **Open** the artifact field table and see the recorded value for each field.
3. **Recompute** the attempts from the committed seed and artifact.
4. **Compare** recorded against recomputed, field by field, including the hash and the counts.
5. **Probe** the boolean: perturb the numerics while leaving `profitable` consistent.
6. **Probe** the floor: read an unprofitable reference year and confirm it is not rejected.
7. **Decide:** accept the evidence, or file the drift or the boolean-only comparison as a finding.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Open reference-year evidence | Integrity > Reference year | Run | Field table and last check time |
| Inspect a field | Field row | Field name | Recorded value, recomputed value, delta and source |
| Recompute attempts | Reference year > Recompute | Committed seed, artifact | Independently derived NAV, profit, lots, outcome and hash |
| Run drift check | Reference year > Check drift | Artifact | Per-field match/drift result |
| Probe boolean-only | Reference year > Probe (labelled test) | Perturbed NAV, profit, lots | Expected: check fails; a pass is a finding |
| Probe no-floor | Reference year > Probe (labelled test) | Unprofitable reference year | Expected: not rejected; a rejection is a finding |
| Copy a field diff | Field row | - | Recorded and recomputed values with field name |
| File a finding | Reference year > File finding | Field or probe | A finding attached to the run |

- **Control notes:** the field table is keyed by field name (finalHash, outcome, NAV, profit, harvested lots), each with a unit and a state; Recompute reads the committed artifact from a picker, never a typed path or hash.
- **Bounds and defaults:** both probes are separate labelled buttons with their expectation beside them ("must fail" / "must not be rejected"), and currency, counts and hashes use tabular figures.

## Screens and panels

- **Artifact field table:** field, recorded value, recomputed value, delta, unit, and state (match / drift / not recorded).
- **Recompute panel:** the committed seed, the artifact id, the attempt count, and a note for each number showing it was derived rather than copied.
- **Drift summary:** "5 of 5 recorded fields compared: finalHash, outcome, NAV, profit, harvested lots" with the profitability boolean shown separately as *not* the comparison.
- **Boolean-only probe card:** explains that `profitable` is held consistent while the numerics are perturbed, and what the expected failure proves.
- **No-floor notice:** "This check does not require a profit. An unprofitable reference year is valid evidence." with the probe beside it.
- **Gate status row:** "Gating at release" or "Console output only - does not gate" - never an ambiguous checkmark.
- **Empty state:** "No reference-year artifact for this run. Generate one from the committed seed to begin."

## Feedback and consequences

- **Before commitment:** the fields to be compared are listed before the drift check runs; both probes are labelled as tests.
- **After commitment:** a pass says every recorded field matched; a fail names the field and both values - never just "drift detected".
- **Honest unavailable:** a field absent from the artifact shows "not recorded in artifact" with the reason - never zero or an inferred value.
- **No floor:** an unprofitable result is shown as neutral evidence, not a failure or a warning.
- **Never hide:** a boolean-only comparison, a console-only verdict, or a profitability floor if one ever appears.
- **Deal before commitment:** the fields to be compared and the artifact id are listed before Recompute runs, and each probe states what a pass would mean ("a finding").
- **Receipt in place:** the drift check keeps "5 of 5 recorded fields compared - finalHash, outcome, NAV, profit, harvested lots" with per-field match or drift and the gate status in the same card.

## Progression and unlocks

- **New player:** sees "reference year: checked / not checked" on the run report.
- **Mid game:** the field table and recompute panel unlock after the first release attempt.
- **Later:** both labelled probes unlock alongside the finding workflow.
- **Expert:** two reference artifacts can be diffed side by side with their field deltas aligned.

## Failure and recovery

- "Reference-year drift: NAV recorded 41,200, recomputed 39,850." -> Open the field; re-run from the committed seed or file the finding.
- "The drift check compared only the `profitable` boolean." -> That is a finding; the numeric fields stay visible with their recorded values.
- "The verdict exists only in console output." -> That is a finding; the release panel shows "not gating" until it is wired.
- "This reference year is unprofitable. The check does not reject it." -> Expected behaviour; do not retry to chase a profit.
- Every probe is reversible and leaves the committed artifact untouched.

## Workers and automation

Recomputation can run as a job. The job view shows the seed it used, the fields it compared and whether its verdict reached the release gate - so an automated run cannot quietly end as console output.

## Accessibility and comfort

- Keyboard path through the field table and probe dialogs; focus returns to the originating field on close.
- Match, drift and not-recorded states use icon + text, never color alone; diffs show both values, not just an arrow.
- Currency (NAV, profit), counts (lots) and hashes use tabular figures with units; hashes are copyable in full.
- Reduced motion: no count-up on recomputed values; the settled number appears directly.
- "Reference year", "drift", "floor" and "boolean" are explained in a tooltip on first use.
- 360 px: the field table becomes one card per field (recorded, recomputed, delta, state), with long hashes wrapping instead of scrolling sideways.
- Axe: match and drift are words in each row's accessible name; the no-floor notice is plain text, not a colour-only badge.

## Player mental model and learnability

- **Prerequisites:** a reference year is a committed season; an artifact records its outcome; drift means the recorded and recomputed values disagree.
- **Likely misconception:** "`profitable: true` means the reference year is valid." A boolean is not evidence; every numeric field must be compared, and a year can be valid without a profit.
- **First success:** recompute one artifact and see NAV, profit and lot counts match field by field.
- **Teaching order:** artifact -> fields -> recompute -> drift -> boolean-only probe -> no-floor probe.
- **Safe practice:** both probes are labelled tests on a copy; the committed artifact cannot be edited from this surface.

## Usability risks

- **A boolean-only check passes while the numbers drift** - prevention: the field table shows every comparison and "only boolean compared" is a visible failure state; recovery: file a finding.
- **A console-only verdict is mistaken for a gate** - prevention: the gate status row says "gating" or "console output only"; recovery: open the release workflow and file the gap.
- **A missing field is read as zero** - prevention: a distinct "not recorded" state; recovery: regenerate the artifact from the committed seed.
- **An unprofitable reference year is treated as a failure** - prevention: the no-floor notice sits beside the result; recovery: continue - the evidence is valid.
- **A missing field read as zero** - prevention: "not recorded in artifact" occupies the value cell; recovery: regenerate from the committed seed.
- **A disabled Recompute with no reason** - prevention: with no artifact the button says "no artifact - generate one" and links the step; recovery: the empty state's path.

## Emotional experience and pacing

- **Before:** skepticism - the recorded summary is a claim until re-derived.
- **During:** diligence, with a puzzle-like pull as each field reconciles or diverges.
- **After:** confidence when all fields match; sharp, specific concern when one drifts.
- **Peak and ending:** the peak is catching a numeric drift the boolean hid; the ending is a settled gate status or a filed finding.

## Juice and feedback moments

- **A field matches** (level 1): the row settles with both values and a small tick; reduced motion: static tick; sound: none.
- **Drift found** (level 2): a calm amber row with the delta and both values; reduced motion: static row; sound: one low note, opt-in.
- **Reference year accepted at release** (level 3): a static stamp beside the gate row; reduced motion: same; sound: quiet completion, opt-in.

## Open questions

- Should students see reference-year evidence, or only operators and researchers?
- Which fields are sufficient for a human to trust a recompute - is finalHash meaningful without the full artifact?
- Should a console-only verdict block release until it is wired into the gate, or is a visible warning enough?
- How should "no profitability floor" be communicated so it reads as honesty rather than indifference?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The field table compares finalHash, outcome, NAV, profit and harvested-lot counts, each with recorded and recomputed values.
- [ ] A boolean-only mismatch probe fails the check, or its passing result is surfaced as a finding.
- [ ] An unprofitable reference year is shown as valid evidence, with no profitability floor.
- [ ] The drift verdict's gate status - gating or console-only - is visible on the release panel.
- [ ] A missing artifact field shows "not recorded", never zero or an inferred value.
- [ ] The field table compares finalHash, outcome, NAV, profit and harvested lots with recorded and recomputed values and units.
- [ ] The profitability boolean is shown separately and labelled "not the comparison".
- [ ] An unprofitable reference year is rendered as neutral valid evidence, with no warning styling.
- [ ] The gate status row reads "gating at release" or "console output only", never an ambiguous check.
- [ ] At 360 px no horizontal overflow, and axe is clean with the boolean-only probe card open.

## Core dependencies (out of scope)

- Reference-year generation, artifact reading, attempt recomputation and drift checking are script/engine authority.
- `ReferencePolicyEvidence` gates release decisions in the validity gates; the UI displays the verdict rather than recomputing it.
- The release workflow owns publication; the reference-year check is an evidence path, not a publish tool.

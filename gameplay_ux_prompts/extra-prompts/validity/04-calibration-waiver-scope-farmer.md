# Calibration-waiver scope - gameplay UX prompt

> Adapted from `prompts/extra-prompts/validity/04-calibration-waiver-scope-farmer.md`. Focus: the Guided Farm / evidence experience of seeing that a deviation review only keeps a calibration band green while the review is genuinely in scope.

## Player fantasy

You are the keeper of the calibration ledger. A band is green for exactly two honest reasons: its observed value is in range, or a deviation review that covers this band, this source version and this date says it may pass. You get to attach an expired, wrong-range or wrong-source review and watch the green fall off.

## Goals

- **See every band:** all calibration bands with their observed value from a seed-1 run, their valid range and their unit.
- **See every claim:** which out-of-range bands are being kept green, and by which review.
- **Check scope, not vibes:** a review must match the band's range, the run's sourceVersion and its own expiry date.
- **Probe the three failures:** out-of-range review, wrong-sourceVersion review, expired review - none may keep a band green.
- **Fail closed:** the acceptance decision rejects any improperly waived band and names it.
- **Know if it is enforced:** a review that is advisory rather than enforced is labelled, never shown as a pass.
- **Keep the evidence:** probes are reversible and every rejection stays readable.

## Where it appears

- **Guided Farm / evidence view:** the Integrity desk's Calibration card, the run report's Calibration section, and the calibration gate row on the release panel.
- **Manual:** the validity forms for inspecting a band and a review - brief.
- **AI cockpit:** the job detail listing bands evaluated and reviews consulted - brief.

## Core loop

1. **Notice** the Calibration card: how many bands passed, failed, or are waived, and whether the gate is enforced.
2. **Open** a band and read its observed value, range and unit.
3. **Inspect** the review that claims to cover it: range, sourceVersion, issue and expiry dates.
4. **Compare** each scope dimension against the band and the run.
5. **Probe** one failure at a time in a labelled test: wrong range, wrong sourceVersion, expired.
6. **Run** the acceptance gate and read which band is rejected and why.
7. **Remove** the probe, re-run acceptance, and file a finding if a bad waiver was ever accepted.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Open calibration | Integrity > Calibration | Run | Band table and acceptance summary |
| Inspect a band | Band row | Band id | Observed value, range, unit, state and attached review |
| Inspect a review | Waiver chip | Review id | Range, sourceVersion, issued/expiry dates and reason |
| Validate scope | Waiver drawer > Check scope | - | Per-dimension match result: range, sourceVersion, expiry |
| Attach a probe review | Calibration > Probe (labelled test) | Failure kind (range, sourceVersion, expired) | A clearly marked test review on one band |
| Run acceptance gate | Calibration > Check acceptance | - | Accepted, or rejected with the offending band |
| Remove the probe | Probe banner > Remove | - | Review gone; acceptance re-evaluates |
| File a finding | Calibration > File finding | Band or review | A finding attached to the run |

- **Control notes:** the band is chosen from a table with metric and range, never a typed band id; the probe is a three-way picker (range, sourceVersion, expired) with the expectation under it, and Remove is available only from the probe banner.
- **Bounds and defaults:** observed values, ranges and dates use a fixed format with units; the probe defaults to the first out-of-range band and attaches to one band only.

## Screens and panels

- **Band table:** band id, metric, observed value with unit, valid range, state (in range / out of range / waived / rejected), and the review id keeping it green if any.
- **Waiver drawer:** review id, the range it covers, sourceVersion, issued and expiry dates, the reason, and three scope rows - range, sourceVersion, expiry - each marked match, mismatch or not recorded.
- **Probe card:** choose one failure kind; it states what must happen ("the band must stop passing") and what a pass would mean ("a finding").
- **Acceptance summary:** "4 bands out of range, 2 properly waived, 1 improperly waived - acceptance rejected" with the rejected band linked.
- **Gate status row:** "Enforced at release" or "Advisory - does not gate", never an ambiguous checkmark.
- **Empty state:** "No calibration evidence for this run. Finish a seed-1 season to evaluate the bands."

## Feedback and consequences

- **Before commitment:** out-of-range bands and their claimed reviews are visible before acceptance runs; every probe is marked as a test.
- **After commitment:** a rejection names the band, the review and the scope dimension that failed; a pass lists each waived band with its review id.
- **Honest unavailable:** if a review has no expiry or no sourceVersion recorded, the row says "not recorded - cannot be validated" and the band does not count as waived.
- **Expiry is visible:** days remaining or "expired N days ago" is shown next to every review, not hidden in a detail view.
- **Never hide:** an expired review, a wrong-range review, a wrong-sourceVersion review, or an advisory gate.
- **Deal before commitment:** the out-of-range bands and their claimed reviews are listed before Check acceptance runs, and every probe row says "test".
- **Receipt in place:** acceptance keeps "4 out of range, 2 properly waived, 1 improperly waived - rejected: B-7 (range)" in the card, with each waived band and its review id.

## Progression and unlocks

- **New player:** sees "calibration: pass / fail" on their run.
- **Mid game:** the band table unlocks after the first release attempt.
- **Later:** the waiver drawer and the three probe kinds unlock with the finding workflow.
- **Expert:** the review history for a band - who issued what, when, and what it covered.

## Failure and recovery

- "Band B-7 is out of range and its review covers 0.82-0.88, not the band's 0.70-0.76." -> Inspect the review; replace or remove it.
- "The review expired 12 days ago." -> The band is no longer waived; renew the review or accept the failure.
- "The review was issued for sourceVersion 3; this run is version 5." -> The band is no longer waived.
- "This waiver is advisory; the band is still counted as passing." -> That is a finding, not a retry.
- Removing a probe restores the exact prior state; the run and its evidence are never edited.

## Workers and automation

A job may evaluate bands and suggest reviews, but acceptance belongs to the gate. The job view shows which reviews were consulted and which bands they claimed, so an automated suggestion cannot silently become a waiver.

## Accessibility and comfort

- Keyboard path through band rows, waiver drawer and probe dialog; focus returns to the originating band on close.
- In-range, out-of-range, waived, expired and rejected states use icon + text, never color alone.
- Values, ranges and dates are tabular and shown with units; a range is always written as two numbers, not a glyph.
- Reduced motion: no count-up on the acceptance summary; final counts appear directly.
- "Band", "deviation review", "sourceVersion" and "waiver" are explained in a tooltip on first use.
- 360 px: the band table becomes cards, and a range is written as two numbers that wrap rather than overflow.
- Axe: the waiver drawer is a labelled dialog with focus returned to the band row on close, and the acceptance summary is a live region.

## Player mental model and learnability

- **Prerequisites:** a calibration band is a numeric range for a metric; a value outside it fails; a deviation review is a scoped exception, not a permanent green.
- **Likely misconception:** "A review is attached, so the band is waived." The review only counts while its range, sourceVersion and expiry all match.
- **First success:** open one out-of-range band and see exactly which scope dimension its review fails.
- **Teaching order:** band -> observed vs range -> review -> scope dimensions -> expiry -> acceptance.
- **Safe practice:** probe reviews are labelled, attached to one band, and removable in one action.

## Usability risks

- **A review for a different range keeps the band green** - prevention: each scope dimension is shown as its own match row; recovery: remove or replace the review.
- **An expired review is overlooked** - prevention: expiry is prominent and the state reads "expired"; recovery: the band returns to failing.
- **The aggregate hides an improperly waived band** - prevention: the summary expands to band rows; recovery: the rejection names the band and dimension.
- **An advisory waiver is read as enforced** - prevention: the gate status row says "advisory"; recovery: file a finding.
- **An expired review overlooked** - prevention: "expired 12 days ago" sits beside the review id in the band row; recovery: remove or renew, and the band returns to failing.
- **A disabled Check-acceptance with no reason** - prevention: the button runs and reports, or the reason is written under it; recovery: the rejection names the band and the failed dimension.

## Emotional experience and pacing

- **Before:** skepticism - a waived band is a promise, not a proof.
- **During:** diligence, with a detective-like pull as each scope dimension turns out to match or not.
- **After:** confidence when every waiver is in scope; focused concern when one is not.
- **Peak and ending:** the peak is catching an expired review that was keeping a band green; the ending is a clean acceptance or a filed finding.

## Juice and feedback moments

- **A band evaluates in range** (level 1): the row settles with its value and range; reduced motion: instant settle; sound: none.
- **A bad waiver is rejected** (level 2): a calm amber card naming the band and the failed dimension; reduced motion: static card; sound: one low note, opt-in.
- **Calibration accepted at release** (level 3): a static stamp beside the gate row; reduced motion: same; sound: quiet completion, opt-in.

## Open questions

- Should students ever see calibration bands and reviews, or is this operator-only?
- Who is allowed to issue a deviation review, and should that authority be visible on the review?
- How long may a review last before it must be renewed?
- Should an expired review be auto-removed, or kept visible as history?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Every band shows its observed value, range and unit from the run.
- [ ] A review's range, sourceVersion and expiry are each checked and shown as match, mismatch or not recorded.
- [ ] An expired, out-of-range or wrong-sourceVersion review cannot keep a band green.
- [ ] The acceptance gate rejects an improperly waived band and names it.
- [ ] An advisory waiver is labelled and never counted as passing.
- [ ] Missing scope metadata shows an honest "cannot be validated" state rather than a default pass.
- [ ] Bands lead with metric and observed value; band and review ids appear in the drawer, not as row titles.
- [ ] Each scope dimension (range, sourceVersion, expiry) is its own match, mismatch or not-recorded row.
- [ ] Missing scope metadata reads "cannot be validated", and the band does not count as waived.
- [ ] The gate row says "enforced at release" or "advisory - does not gate".
- [ ] At 360 px no horizontal overflow, and axe is clean with a probe review attached.

## Core dependencies (out of scope)

- The calibration bands, their ranges, the band evaluation and the deviation reviews are validity authority.
- Scope enforcement for a review - range, sourceVersion, expiry - lives in the calibration module; the UI displays the result.
- The release gate consumes the acceptance decision; the UI shows the verdict and its reasons.

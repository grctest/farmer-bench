# Field verification inspector - gameplay UX prompt

> Adapted from `prompts/plan-prompt/contractors-20-field-verification-inspector.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

You just finished a big field job and you're pretty sure it's good - but "pretty sure" doesn't earn the clean-audit bonus. You walk the field with a clipboard, check the things that actually matter, find the one row the combine missed, and fix it before it costs you. Clean work pays.

## Goals

- Let the player verify finished work across eight check kinds and get a clear pass or issue report with rework hours.
- Make the gates honest: too wet, too rough, low skill or wet grain produce an issue, not a silent pass.
- Reward genuine quality: the $50 clean-audit credit pays only when every gate is clean.
- Tie ecosystem credits to real operations-log evidence, so a claim without records is refused.
- Keep the result inspectable and the rework trackable.

## Where it appears

- **Guided Farm:** Work-order card -> "Verify work"; verification checklist; result report with issue list and rework plan; rework tracker; clean-audit credit card; ecosystem-credit claim panel.
- **Manual:** verify field and verify ecosystem credits tools; eight check-kind selectors; work-order effect detail; bin moisture; spray card; feed audit; ledger credit line.
- **AI cockpit:** the trace shows the agent choosing a check kind, reading the gates, filing evidence for ecosystem credits, and reacting to an issue. A decision line records pass/issue and the rework decision.

## Core loop

1. **Notice** - a completed work order shows "Unverified" with a quality hint.
2. **Choose a check** - open the verification checklist: dig, coverage, loss, stand count, spray card, feed audit, bin probe or calibration.
3. **Check readiness** - the checklist shows the condition, skill and moisture gates. If the field is too wet or the bin too damp, the check explains why it will fail.
4. **Run** - confirm and read PASS or ISSUE FOUND with rework hours and the affected area.
5. **Fix or finish** - rework the issue, then re-verify. When every gate is clean, the $50 credit posts. Next: claim ecosystem credits with evidence or move to the next work order.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Open verification | Work-order card | Work order | Checklist of check kinds |
| Pick check kind | Checklist | Dig, coverage, loss, stand, spray card, feed audit, bin probe, calibration | Shows required inputs and gates |
| Read readiness | Check sheet | - | Condition, skill, moisture, evidence status |
| Run check | Check sheet | Confirm | PASS or ISSUE FOUND with rework hours |
| View issue | Result card | - | Location, cause, suggested rework |
| Rework | Result card / crew panel | Crew, hours | Queues the fix |
| Re-verify | Issue card | Confirm | Closes the issue only with a later clean record |
| Claim clean-audit credit | Credit card | - | Posts $50 when all gates are clean |
| Claim ecosystem credits | Credit panel | Operations-log evidence | Accepts or refuses the claim |

- **Check-kind picker:** the eight check kinds are a list of named rows (Dig, Coverage, Loss, Stand count, Spray card, Feed audit, Bin probe, Calibration), each with its gate chips; none is a raw internal name, and the picker is a radio list, not a text field.
- **Readiness inputs are read-only values:** condition, dig skill and bin moisture are shown with their unit and threshold ("38 / 50", "0.4 / 0.5", "18% / 15% max"); the player never types them.
- **Evidence picker:** operations-log evidence is chosen from the work order's own log entries by date and description, with the entry id only in a hover title; attaching is a click, not a pasted id.

## Screens and panels

- **Verification checklist:** eight rows with an icon, a one-line purpose, the gate chips (condition >= 50, dig skill >= 0.5, bin moisture <= 15%) and a "ready / needs attention" state.
- **Check sheet:** the work order, the field or bin, the measured values, and a plain-language "what we will compare" line (combine bounds, sprayer bounds, planter depth, skill).
- **Result card:** a big PASS or ISSUE FOUND, the per-check table, rework hours, and buttons "Plan rework" or "Done".
- **Rework tracker:** open issues grouped by field, with hours remaining and a re-verify button. An issue clears only when a later record for the same work shows rework complete.
- **Clean-audit credit card:** a checklist of all gates and a greyed-out "$50" until they are all clean.
- **Ecosystem-credit panel:** claim type, required operations-log evidence, attach button, and a refusal message when nothing is attached.

## Feedback and consequences

- **Before running:** what will be compared, the gates and what failing means (issue + hours), and the cost/effort of the check.
- **After running:** each check's pass/fail, the measured vs expected value in plain units, and the total rework hours.
- **Credit:** only after every gate passes; the card shows which gate is still blocking.
- **Evidence:** a claim without operations-log evidence is refused with "Attach the operations log for this work first."
- No check can be backdated to a passing state, and repeating a check does not stack credits.
- **Check receipt:** running a check ends in an in-dialog result receipt - verdict, per-check table, measured vs expected in plain units, rework hours and the credit status - with "Plan rework" and "Done".
- **Deal before commitment:** before running, the sheet shows what will be compared, each gate's value against its threshold, what failing costs (issue + hours) and whether the $50 credit is still reachable.

## Progression and unlocks

- Unlocks with the first completed field operation.
- First task: run one check, fix one issue, earn the clean-audit credit.
- Later layers: all eight check kinds, multiple fields, and ecosystem-credit evidence.
- Complexity grows with the variety of work you do, not with hidden menus.

## Failure and recovery

- **Low condition:** "Field condition is 38 (minimum 50). Wait for it to dry or choose another field."
- **Low dig skill:** "Crew dig skill 0.4 is below 0.5. Assign a more experienced worker."
- **Wet bin:** "Grain moisture 18% is above the 15% limit. Dry it before probing."
- **Missing evidence:** refused ecosystem claim with a link to the operations log.
- **Open issue:** rework hours shown and a re-verify path; the issue stays open until a clean later record exists.
- **Repeat check:** "This work is already verified for today; no additional credit."

## Workers and automation

- Verification binds no new crew, machine or field work; it reads finished work. The panel says so.
- Rework does consume crew hours, and the crew panel shows who is assigned.
- The plan queue can chain "run check -> plan rework -> re-verify" with a preview.
- In AI mode the agent may choose which check to run and whether to rework; the cockpit shows the gate readings behind the decision.

## Accessibility and comfort

- PASS/ISSUE uses words plus icons, never colour alone.
- Gate chips are text ("Condition 38 / 50") with a status word.
- Money in dollars; moisture in percent; depth in centimetres or inches as configured.
- Results are announced in a live region, and the issue table has row headers.
- Reduced motion removes clipboard-check animations; the result text remains.
- The eight check kinds are described in plain language, not by internal name only.
- The check sheet and result receipt are keyboard operable: focus starts on the check-kind list, the confirm button is reachable without a pointer, Escape closes and returns focus to the work-order card.
- At 360 px the gate chips, per-check table and rework rows wrap within one column with no horizontal overflow; "Run check" and the rework buttons are 44 px targets.
- Axe reports no serious or critical violations with the result card open; PASS / ISSUE FOUND is carried in the accessible name, not just the icon.

## Player mental model and learnability

- **Prerequisites:** the student has completed a field operation and can read a work-order card.
- **Likely misconception:** "verified means the work was good." Verification can find an issue with rework hours; only a clean record earns the $50 credit.
- **First success:** run one check, fix one issue, then re-verify and earn the clean-audit credit.
- **Teaching order:** what each of the eight check kinds looks at, the gate chips, running a check, then rework and re-verify.
- **Safe practice:** the checklist shows gates before running, so a student can see that a wet field or damp bin will fail before spending effort.

## Usability risks

- **Running a check on a field that will fail the gate** - prevention: gate chips show condition, skill and moisture against their minimums; recovery: "Field condition is 38 (minimum 50). Wait for it to dry or choose another field."
- **Expecting an issue to clear on its own** - prevention: the rework tracker keeps the issue open with hours remaining; recovery: it closes only when a later record for the same work shows rework complete.
- **Claiming ecosystem credits without evidence** - prevention: the panel lists required operations-log evidence and greys the claim until attached; recovery: "Attach the operations log for this work first."
- **Stacking credits by repeating checks** - prevention: a repeat check says "already verified for today; no additional credit"; recovery: no second credit posts.
- **A greyed "$50" with no reason** - prevention: the credit card names the blocking gate under the greyed amount; recovery: each gate row links to the check that clears it.
- **A missing measurement read as passing** - prevention: a gate with no reading says "not measured" and blocks the credit, never showing a blank as 0 or as a pass; recovery: the check sheet says which input is missing.

## Emotional experience and pacing

- **Before:** pride with a hint of doubt after finishing a big job.
- **During:** methodical inspection - the clipboard walk where one missed row matters.
- **After:** earned satisfaction when the $50 posts; responsibility when an issue appears with a rework plan.
- **Peak and ending:** the PASS or ISSUE FOUND verdict is the peak; the posted clean-audit credit is the ending. Remove the feeling that verification is a rubber stamp.

## Juice and feedback moments

- **Check result** (level 2): the verdict stamp lands as PASS or ISSUE FOUND with the per-check table; reduced motion: final stamp; sound: clipboard tap, opt-in.
- **Issue found** (level 2): the affected area highlights on the field or bin view with rework hours; reduced motion: static highlight; sound: none.
- **Rework complete** (level 2): the issue row clears after a clean re-check; reduced motion: instant clear; sound: none.
- **Clean-audit credit** (level 3): the greyed "$50" fills and posts with a ledger line; reduced motion: final value; sound: cash register, opt-in.

## Open questions

- Are eight check kinds too many before the first success, and should the first session offer only two?
- Do students understand the difference between condition, skill and moisture gates?
- Should ecosystem-credit evidence be attachable from the operations log in one click?

## Acceptance criteria

- [ ] A student can verify a finished job and understand each of the eight check kinds.
- [ ] Readiness gates are shown before running, and failing them produces a specific message.
- [ ] An issue shows rework hours and clears only after a later clean record.
- [ ] The $50 credit is unavailable until every gate is clean.
- [ ] Ecosystem credits are refused without operations-log evidence.
- [ ] The result and any credit appear in the journal and can be inspected later.
- [ ] Repeated checks do not stack credits.
- [ ] No check changes crop or livestock state directly.
- [ ] No raw tool name, check-kind id or JSON appears on the checklist; check kinds read as plain names.
- [ ] Gate chips show each measured value against its threshold with a status word, before a check runs.
- [ ] A check ends in an in-dialog result with the per-check table and rework hours, not a toast.
- [ ] The $50 credit stays unavailable with the blocking gate named until every gate is clean.
- [ ] A 360 px render of the result card has no horizontal overflow, and axe reports no serious or critical violations.

## Core dependencies (out of scope)

- Machine bounds, calibration math, moisture measurement and skill effects are engine-owned. The UX only presents their comparisons.
- Whether an audit should consume crew capacity is a scheduler question; the UI reflects the configured behaviour.
- Full precision-agronomy analytics are separate systems; this surface buys a verification outcome, not an agronomy model.

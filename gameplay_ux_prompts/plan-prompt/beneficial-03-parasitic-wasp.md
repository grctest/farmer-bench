# Parasitic wasp release - gameplay UX prompt

> Adapted from `prompts/plan-prompt/beneficial-03-parasitic-wasp.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

"I have a rootworm problem in my corn and I brought in the specialist." The player feels precise: the wasp is the most expensive and shortest-lived beneficial, but it is the strongest single-target answer to corn rootworm.

## Goals

- Present the parasitic wasp honestly: corn rootworm only, 2,600¢ per acre, 25 days active, provisional 0.4 efficacy (the highest of the beneficials).
- Make the specialist trade-off clear: highest efficacy and price, narrowest target and shortest window, so timing matters more than with lacewing.
- Guide the player to corn fields with rootworm pressure and refuse mismatched fields with a reason instead of a silent failure.
- Keep the 25-day countdown, suppression band, expiry and six-release cap visible.
- Show the cost preview and compare it with lacewing (broader target, cheaper, longer, lower efficacy) and with a soil or foliar spray.
- Connect the release to scouting and harvest quality so the investment can be judged.

## Where it appears

- **Guided Farm:** a "Rootworm in Field 2" card; a planner that explains why the wasp is recommended when rootworm pressure is heavy and only corn is affected; a countdown card with an expiry reminder.
- **Manual:** Shop → Field supplies → Beneficials; field → Pests tab; More Tools index for scout field and release beneficials; release history table.
- **AI cockpit:** the model's field scouting, target check, chosen species, 25-day window and the follow-up pressure reading.

## Core loop

1. The player scouts a corn field and sees corn rootworm pressure, maybe with other pests.
2. They open the planner; the wasp is enabled only for fields with rootworm, and the coverage matrix shows it covers one target.
3. They review 2,600¢ × acres, the 25-day window, the cap and the comparison with lacewing and sprays.
4. They confirm and the field shows an active wasp release with days remaining.
5. They scout within the short window to confirm the pressure drop, then decide whether to re-release or rotate.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Scout field | Field → Pests tab | Field | Rootworm pressure and other pests |
| Open planner | Scouting report | Field | Treatment options with coverage |
| Release wasps | Planner → "Release" | Field, acres, optional lot | 25-day release written; 2,600¢/acre charged |
| Filter to corn | Beneficial picker | Crop filter | Only corn fields offered; others explained |
| View releases | Field → Pests tab | None | Target, days remaining, suppression, status |
| Re-release after expiry | Expired row | Field | New release if cash and cap allow |

- Release is a staged dialog: the corn field is a picker that shows rootworm pressure or explains why it is not selectable, acres are read-only, and the optional lot appears only when a beneficial lot exists - the total is stated ("2,600¢/acre x 30 ac = 78,000¢"), the cap meter and exact expiry date sit beside it, and the short window is a warning line, not fine print.

## Screens and panels

- **Specialist comparison strip:** wasp versus lacewing versus a rootworm spray, with target chips, cost per acre, duration, efficacy band and a one-line "best when" hint.
- **Release dialog:** corn field summary, acres, per-acre price, total, cap meter, 25-day window with exact expiry date, and a warning that the window is short.
- **Active release card:** "Parasitic wasp — corn rootworm — 18 of 25 days left", suppression band, "provisional" tag, scout action.
- **Field eligibility list:** corn fields with rootworm are selectable; other fields show "Wasp targets corn rootworm only".
- **Empty state:** "No wasps active. They last 25 days, so release close to when you scout rootworm."

## Feedback and consequences

- **Before commitment:** total cost, coverage (one target), the short window, the cap count and the alternative lacewing cost.
- **After commitment:** ledger line, active badge, journal entry, and a planner note that the next scouting should happen before expiry.
- Expiry reminder arrives with several days to spare because the window is short; it offers "Scout now" or "Release again".
- Wrong-target attempts explain the mismatch and suggest lacewing if another covered pest is present.
- Rejected releases charge nothing and leave existing releases intact.
- **In-dialog receipt:** the release ends with a receipt - species, field, target, total charged, expiry date and release id - and a rejected release shows a receipt of nothing charged.
- **Deal visible before commitment:** the dialog reads "30 ac x 2,600¢ = 78,000¢ - corn rootworm only - expires day 209 (25 days)", beside the lacewing line "30 ac x 2,200¢ = 66,000¢ - two targets - 35 days", so the specialist trade-off is on screen before the button.

## Progression and unlocks

- Unlocks once corn rootworm is found. The first release is guided; later the player learns to time it against the short window and to choose between wasp and lacewing based on pressure and budget.
- The specialist comparison becomes richer as more beneficials are unlocked.

## Failure and recovery

- **No rootworm present:** disabled with "No corn rootworm found; scout again if you expected it".
- **Wrong crop:** corn-only explanation with a link to the field.
- **Cap reached:** list of releases and nearest expiry.
- **Duplicate same-day release:** existing release highlighted; no charge.
- **Insufficient cash:** shortfall and options.
- **Expired:** history row with "Release again".
- Each message names the field and the next valid action.

## Workers and automation

- Releases can be batched in the plan queue; each field's total is shown before submission.
- A crew duty "release beneficials" appears when scheduled, with field and species.
- In the AI cockpit, the model's release call is paired with the scouting evidence it used and the later pressure reading.

## Accessibility and comfort

- The specialist strip is a real table with text headers; target chips use full pest names.
- Efficacy is always "provisional 0.4" with provenance, never a bare number.
- Countdown is both an expiry date and days remaining, readable by screen readers.
- Units are consistent (¢/acre and total ¢); numbers use tabular figures.
- Reduced motion removes pulses and bar tweens.
- Escape closes the planner and release dialogs with a discard guard, and focus returns to the scouting card.
- At 360 px the comparison strip becomes labelled rows and the release card stacks with no horizontal overflow; the Release button and field picker keep 44 px targets, and axe is clean with the dialog open.

## Player mental model and learnability

- **Prerequisites:** the student knows corn can host rootworm and that corn is not the only crop on the farm.
- **Likely misconception:** all beneficials fit all fields. The wasp targets corn rootworm only, so the field eligibility list must explain the corn-only rule rather than silently disabling options.
- **First success:** scout a corn field with rootworm, release wasps and see the 25-day countdown with the highest efficacy band.
- **Teaching order:** rootworm scouting, the specialist trade-off versus lacewing, the 2,600¢ per-acre total, short-window timing, then the cap.
- **Safe practice:** the first release is guided after rootworm is found, with the lacewing comparison visible.

## Usability risks

- **Releasing on the wrong crop or pest** - prevention: only corn fields with rootworm are selectable, others explained; recovery: the mismatch message suggests lacewing if another covered pest is present.
- **Missing the short window** - prevention: the expiry date is shown and a reminder arrives with days to spare; recovery: "Scout now" or "Release again" from the reminder.
- **Choosing on price alone** - prevention: the comparison strip shows target chips, duration and efficacy beside cost; recovery: the "best when" hint reframes the choice.
- **A non-corn field disabled with no reason** - prevention: the field list shows "Wasp targets corn rootworm only" beside each ineligible field; recovery: the message suggests lacewing if another covered pest is present.
- **Missing the short window** - prevention: the expiry date and days remaining appear at release and in the reminder; recovery: "Scout now" or "Release again" from the reminder.
- **The 0.4 band read as a settled result** - prevention: it is labelled provisional with provenance and the floor explained; recovery: the follow-up pressure reading in the history.

## Emotional experience and pacing

- **Before:** a serious problem - heavy rootworm in corn.
- **During:** precision - the specialist is expensive, so the choice feels weighty.
- **After:** vindication if the pressure drops within 25 days, or a lesson about timing.
- **Peak and ending:** the pressure reading inside the window is the peak; the expiry decision is the ending. Remove regret - the "best when" hint should be visible before the buy.

## Juice and feedback moments

- **Release confirm** (level 2): the active card shows "18 of 25 days left" counting down; reduced motion: date only; sound: none.
- **Specialist comparison** (level 1): wasp, lacewing and spray rows align on cost, duration and band; reduced motion: same table; sound: none.
- **Expiry warning** (level 1): a calm reminder with two actions; reduced motion: same; sound: none.

## Open questions

- Is 25 days too short for a student to scout, see the result and decide?
- Does the wasp's higher efficacy justify the higher price in student perception?
- Would a "release close to scouting" hint be enough, or should the window start at the scouting date?

## Acceptance criteria

- [ ] A student can tell that the wasp targets only corn rootworm, lasts 25 days and costs 2,600¢/acre.
- [ ] Fields without rootworm are refused with a clear reason and a next action.
- [ ] Total cost and expiry date are shown before confirmation.
- [ ] Active releases show days remaining and suppression band.
- [ ] The comparison with lacewing teaches the specialist trade-off.
- [ ] Cap, duplicate and expiry paths are non-destructive and recoverable.
- [ ] The post-release scouting result is linked to the release.
- [ ] The release dialog names the single target, the 25-day expiry date and the total, and compares them with lacewing on the same screen.
- [ ] Corn fields without rootworm are shown as ineligible with a visible reason, never silently missing from the list.
- [ ] The efficacy band is labelled provisional with provenance, and the suppression floor is explained.
- [ ] A rejected release charges nothing and leaves the existing releases and cash unchanged.
- [ ] At 360 px the comparison strip and dialogs do not overflow horizontally, and axe is clean with the dialog open.

## Core dependencies (out of scope)

- Suppression, pest pressure and harvest settlement are core-owned; the UI displays the provisional band and observed results.
- Cash-only purchasing is a catalog limitation; show it honestly and add lot selection only when real beneficial lots exist.

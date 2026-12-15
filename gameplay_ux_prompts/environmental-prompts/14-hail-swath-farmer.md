# Hail-swath farmer - gameplay UX prompt

> Adapted from `prompts/environmental-prompts/14-hail-swath-farmer.md`. Focus: the Guided Farm experience of a wind-driven hail swath that hits some fields hard and leaves others untouched.

## Player fantasy

You are watching a storm cell cross the map. Hail does not fall evenly: the swath is a stripe pushed by the wind, and one of your fields may be shredded while the next is fine. You want to see the swath drawn, know which fields are inside it and how hard each was hit, and then decide where the scouting, the replant and the claim go - like a grower reading the storm track, not a regional average.

## Goals

- **See the geometry:** wind direction, field locations and the hail threat on one map before the storm.
- **Watch the swath land:** after a hail day, the directional stripe is drawn and each field is marked inside or outside with its own intensity.
- **Get per-field damage:** each struck field shows its own stand damage from the hail factor, harder-hit fields losing more, and fields outside the swath showing none.
- **Respond by severity:** scout, replant or file a claim on the damaged fields, with the choice driven by each field's number.
- **Settle and learn:** harvested bushels, revenue and any claim reflect the field-specific losses, and the recap shows how field placement changed the year.
- **Be honest about the map:** field locations and exposure multipliers are shown as the source of the differences, not hidden.

## Where it appears

- **Guided Farm:** the Weather strip hail threat, the swath map overlay, the per-field damage cards after the event, the scouting and claim dialogs, and the harvest summary.
- **Manual:** the field-status and climate forms with the swath data - brief.
- **AI cockpit:** the field view showing the swath read, each field's damage factor and the response calls - brief.

## Core loop

1. **Notice** the hail threat with wind direction and the fields in the likely path.
2. **Choose** whether to move anything (equipment, crew) or just prepare to scout.
3. **Confirm** the preparation with cost.
4. **See** the swath land: the stripe on the map and a damage card per field.
5. **Respond** field by field - scout, replant, claim - then harvest and read the settlement.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read the hail threat | Weather strip > Hail | - | Wind direction, threat band, fields in the likely path |
| Scout a field | Damage card > Scout | Field | Confirms the stand loss with a measured figure |
| Replant a field | Damage card > Replant | Field, seed rate | Books a replant with seed and labour previewed |
| File a claim | Damage card > Claim | Field, policy | Opens a claim with the field loss attached |
| Harvest | Crop desk > Harvest | Field, machine | Final bushels with hail attributed |
| Review the map | Swath map | - | Fields inside and outside with intensity each |

- Replant dialog controls: the field is preselected from its damage card and shown as `Elm field · 40 ac · stand 78%`, seed is a picker with on-hand stock, and the seed rate is a bounded stepper (unit "lb/ac") defaulted to the field's original rate; the claim dialog lists policies by coverage and deductible, never by policy id.

## Screens and panels

- **Hail threat panel:** wind arrow, the likely swath cone with a "possible path" hatch, and the list of fields under it with their exposure multipliers.
- **Swath map overlay:** the landed stripe drawn across the fields, each field tile shaded by intensity with a text label ("Elm field - heavy", "North 40 - none").
- **Per-field damage card:** stand before and after, loss as plants and percent, intensity band, and the three verbs.
- **Claim dialog:** the policy, the deductible, the field loss attached and the expected payout labeled as an estimate until settled.
- **Harvest summary:** per-field hail-attributed loss and the total.
- **Empty state:** "No hail this season so far. The swath map shows where the next storm would track."

## Feedback and consequences

- **Before commitment:** the threat cone is an estimate; replant shows seed and labour; the claim shows the deductible and the estimated payout.
- **After commitment:** the swath event posts with the map and one journal line per struck field; claims settle with a receipt.
- **Warnings:** hail forecast with the wind direction, fields in the path, a struck field not yet scouted.
- **Never hide:** that the threat cone is a probability, that fields outside the swath are genuinely undamaged (not a hidden floor), and that a claim payout is an estimate until the insurer settles.

- **In-dialog receipt:** a replant or a claim ends on a receipt inside the dialog - the field, the seed and labour posted (or the claim number and estimated payout) and the stand before -> after - with "Do another field" and "Done"; no response vanishes into a toast.

## Progression and unlocks

- **New player:** the hail threat and a single field, with the first swath event drawn simply.
- **Early:** the per-field damage card and the scout verb.
- **Mid game:** replant and claim on multiple fields; the map shows exposure multipliers.
- **Later:** comparing field placement across seasons in the recap.
- **Deliberately withheld:** the exposure multiplier numbers until the player has seen one swath and can ask "why was that field hit harder?"

## Failure and recovery

- "The wind shifted: your fields are outside the swath. No damage." -> the map updates and the fields show none.
- "This field is inside the swath edge: light damage, below the replant break-even." -> the card states the comparison.
- "No policy covers this field." -> the claim dialog offers the policy list or the buy verb.
- "Swath detail unavailable for this field: the exposure multiplier was not published." -> an honest unavailable state.
- Every refusal stays in the journal with the reason and the enabling action.

## Workers and automation

- Replant and scouting orders show the machine, operator and crew, and queue with what they wait on.
- An automation can flag struck fields, but it shows the per-field number and never files a claim on its own.
- If crew are busy, the damage card shows the next window rather than pretending the scout happened.

## Accessibility and comfort

- Keyboard path: Weather strip -> hail panel -> swath map (field list, not map only) -> damage card -> response verb.
- The swath map has a text list equivalent; intensity is icon + word, never color alone.
- Losses use plants, percent and units with tabular figures.
- Reduced motion: the swath draw appears complete; the damage count snaps.
- Plain copy for "swath", "intensity" and "exposure multiplier", each explained on first use.

- At 360 px the swath map collapses to its field list with no horizontal overflow, and the damage cards' three verbs keep 44 px targets.
- Axe serious/critical clean with the replant dialog open; the map overlay's text list is the accessible equivalent, and each field tile's accessible name is its visible label ("Elm field - heavy"), while intensity is never carried by colour alone.

## Player mental model and learnability

- **Prerequisites:** the student knows hail damages crops and that storms move.
- **Likely misconception:** that a regional storm hits every field the same. The map and the per-field cards exist to show that location inside the stripe is what matters, and the outside fields showing zero is the point.
- **First success:** seeing two neighbouring fields with different damage and understanding why.
- **Teaching order:** threat and wind -> swath drawn -> per-field intensity -> damage -> scout -> replant or claim -> settlement.
- **Safe practice:** practice mode with a drawn swath over a spare field.

## Usability risks

- **A field is assumed damaged because the storm was nearby** - prevention: the card shows "inside / edge / outside" explicitly; recovery: scouting confirms.
- **The claim payout is read as certain** - prevention: label it an estimate with the deductible; recovery: the settlement receipt.
- **Replant is chosen on the worst-looking field rather than the worst number** - prevention: the damage card sorts by loss; recovery: the replant preview shows the break-even.
- **Fields outside the swath are suspected of hidden damage** - prevention: show zero with the reason ("outside the swath"), and allow a scout to confirm.

- **A field with a missing intensity read as undamaged** - prevention: "not measured" renders distinctly from "none - outside the swath", with the last scouted figure if any; recovery: the scout verb confirms.
- **The replant dialog's seed stock read as unlimited** - prevention: on-hand seed sits beside the field picker and an over-draw blocks Review with the shortfall named; recovery: the buy path opens from the same dialog.

## Emotional experience and pacing

- **Before:** watchful - a storm is coming and the map tells you where it might go.
- **During:** a sharp, local hit as one field turns red while the next stays green; then focused triage.
- **After:** control - each field got a decision and the total is explained.
- **Peak and ending:** the peak is the swath landing with the field-by-field reveal; the ending is the settlement. Remove helplessness: there is always a scout, a replant comparison or a claim.

## Juice and feedback moments

- **Swath lands on the map** (level 2): the stripe sweeps once across the fields and each field tile settles to its intensity; reduced motion: final tiles only; sound: one muffled hail burst, opt-in.
- **Per-field damage posts** (level 2): each card's loss number settles in loss order; reduced motion: all at once; sound: none.
- **Claim settles** (level 3): the payout ticket counts to the net and the deductible line dims; reduced motion: final ticket; sound: quiet stamp, opt-in.
- **Scout confirms** (level 1): the measured figure replaces the estimate with a small text swap.

## Open questions

- Is the stripe map legible to a student who has never read a weather radar?
- Should the swath edge be shown as a hard line or a gradient, given intensity is per-field?
- How much of the exposure multiplier should be player-visible at the start?
- Is a claim worth simulating at all in year one, or is it a year-two verb?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] A hail day draws a directional swath from the wind, with fields marked inside, edge or outside.
- [ ] Each struck field shows its own intensity and stand loss, and fields outside the swath show none.
- [ ] The response verbs are available per field and the severity drives the recommendation.
- [ ] Claim payout is labeled an estimate until the settlement receipt appears.
- [ ] The harvest summary attributes hail loss field by field.

- [ ] A replant or claim ends in an in-dialog receipt with the field, the cost or estimated payout and the stand before -> after, and "Do another field".
- [ ] The replant dialog preselects the struck field, shows seed on hand, and uses a bounded unit-labelled seed-rate stepper defaulted to the field's original rate.
- [ ] The claim dialog lists policies by coverage and deductible, never by policy id.
- [ ] A field whose intensity was not measured reads "not measured", distinct from "none - outside the swath".
- [ ] The swath map's text list is the accessible equivalent, the surface at 360 px has no horizontal overflow, and the replant dialog is axe serious/critical clean.
- [ ] A test names the behaviour: a field outside the swath shows zero damage with its reason and a scout can confirm it.

## Core dependencies (out of scope)

- Swath geometry, per-field intensity and the hail damage factor are engine computation; the UI displays them and never recomputes them.
- Whether field-specific hail is applied to stands and carried to harvest is engine behavior; the UI reports the settled result.
- Insurance pricing and claim settlement are engine authority; the UI shows the estimate and then the receipt.
- Field locations and exposure multipliers are engine data; the UI may ask for them but cannot invent them.

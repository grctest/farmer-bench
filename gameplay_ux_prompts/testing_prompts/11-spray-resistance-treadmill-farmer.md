# Spray-resistance treadmill farmer - gameplay UX prompt

> Adapted from `prompts/testing_prompts/11-spray-resistance-treadmill-farmer.md`. Focus: the Guided Farm experience of spraying the same chemistry again and again and watching efficacy, complaints and safety slowly turn against you.

## Player fantasy

You are the farmer who keeps reaching for the same can of spray because it worked last week. The fantasy is *feeling the treadmill*: the pest comes back a little stronger, the sprayer holds the last product, the neighbour's card turns amber, and the season asks whether you can change before the chemistry stops working. A player who sprays forever should end up with a worse farm, and should be able to see why.

## Goals

- **Resistance is a trajectory, not a number**: repeated same-mode sprays degrade efficacy, the same-mode trip is flagged, and the history is visible per product.
- **Changeover matters**: an incompatible product switch on an unclean sprayer is refused unless an override is deliberately accepted, and cleaning costs labour, water and disposal.
- **Rinsate is a decision**: the legal path is priced; the illegal path carries a seeded detection chance and a penalty when caught.
- **Drift has neighbours**: wind and buffer checks gate a spray, and a drift complaint moves neighbour standing with a `crop_damage` kind.
- **Re-entry is a rule**: field work is blocked until the re-entry interval passes, and the countdown is visible.
- **Safety has a price**: missing PPE and certification raise the Night injury hazard, and buying them lowers it.
- **The treadmill has an outcome**: a season of same-mode spraying ends with lower yield or quality and a lower score, or it does not - and the UI says which honestly.

## Where it appears

- **Guided Farm:** the Pest desk (pressure meter, resistance history), the Triage wizard (what is the pest, what did you spray, what is safe), the Sprayer card (last product, cleanout state), and the Neighbours card.
- **Manual:** the spray and sprayer-hygiene tool group - `spray_field`, `manage_sprayer`, product, rate, wind and buffer fields - brief.
- **AI cockpit:** the spray calls, the label rejections with reasons, the resistance factor after each spray, and the safety hazard - brief.

## Core loop

1. **Notice** the pressure meter against the threshold, the resistance history and the sprayer's last product.
2. **Choose** a product, a rate and a field, or choose to scout and wait.
3. **Confirm** after a preview: cost, expected efficacy after resistance, the label checks that will run, the re-entry window and the sprayer changeover if needed.
4. **See** the outcome: pressure fall or not, the resistance factor tick, the cost, any complaint or injury.
5. **Plan** the next pass with a different mode if the treadmill is turning.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read pressure | Pest desk | field | pressure against the threshold, with the trend |
| Read resistance history | Pest desk | product/mode | sprays, efficacy, the trip warning |
| Spray a field | Triage wizard | field, product, rate | applied if labels pass; efficacy reflects resistance |
| Switch product | Sprayer card | next product | blocked if unclean, with clean or override |
| Clean the sprayer | Sprayer card | - | labour, water and disposal charged |
| Dispose rinsate | Sprayer card | legal pad or drain | legal priced; illegal rolls the detection |
| Check the re-entry | Field card | - | blocked until a time, with the countdown |
| Read neighbour standing | Neighbours card | - | standing and recent complaints |
| Buy PPE and certification | Safety card | item | hazard falls; the cost posts |

- **Control specificity:** the spray form is a field picker, a product select grouped by mode, a rate number with a stepper, and a wind readout that is measured rather than typed; the rinsate choice is a radio pair (legal pad / drain) each with its price.
- **Bounds, units and defaults:** rate is bounded by the label band with a unit chip (L/ac), the field's stage and area are pre-filled, and the volume is derived from rate x acres and shown before confirm.
- **Picker over id:** products and modes are chosen by name from the resistance history, and the sprayer's last product is shown as a labelled chip rather than a product id.

## Screens and panels

- **Pressure meter:** the pressure, the economic threshold line, and the band name in text, not just color.
- **Resistance history:** a per-mode timeline of sprays and the efficacy after each, with a trip flag when the same mode repeats.
- **Spray preview:** the label checks that will run (stage, rate, wind, buffer, pollinator), each with pass or a reason, the changeover state, and the expected efficacy after resistance.
- **Sprayer card:** the last product, the cleanout state, and the two buttons - clean (with its costs) or override (with its debit).
- **Re-entry banner:** "Field work blocked until Evening, day 12. 4 hours remain." with the reason.
- **Neighbours card:** standing, the most recent complaint kind, and the spray that caused it.
- **Safety card:** PPE and certification status, and the injury hazard factor each would change.
- **Outcome summary:** if the treadmill ran all season, the measured yield/quality difference and the score, with the cause attributed.
- **Empty state:** "No sprays yet. Pressure will appear once the crop is scouted."

## Feedback and consequences

- **Before commitment:** the preview states the expected efficacy after the current resistance, the label checks, the cost and the re-entry.
- **After commitment:** the pressure change, the resistance tick, the cost, and any complaint, injury or block.
- **Warnings:** resistance approaching the trip, a wind reading near the buffer, an unclean sprayer, PPE missing.
- **Never hide:** an override that was accepted, a detection roll that was not triggered (stated as such), or an efficacy number the engine does not publish - the last stays "unavailable".
- **In-dialog receipt:** the spray keeps its receipt - label checks passed, efficacy after resistance, cost, re-entry until, resistance tick - until dismissed, with "spray a different mode" and "done" as the next steps.
- **Deal visible before commitment:** the preview block above the confirm lists each label check with pass or its reason, the expected efficacy after the current resistance, the cost and the changeover state, so the pass is priced and judged before it is sent.

## Progression and unlocks

- **Day 1:** one field, one pest, one spray with all label checks explained.
- **Early:** the changeover and the cleanout costs.
- **Mid:** resistance history, re-entry, drift and neighbours.
- **Later:** the full treadmill season, PPE and certification, and the outcome comparison against a rotation strategy.
- **Across years:** the resistance history carries over, so last year's habits show up this year.

## Failure and recovery

- "This spray is blocked: the wind is below the drift minimum." -> the next window.
- "The sprayer still holds product A. Clean it (labour, water, disposal) or accept the contamination debit." -> both choices priced.
- "Field work is blocked by re-entry until Evening, day 12." -> the countdown.
- "A drift complaint was recorded: crop damage on the neighbour's field. Standing fell by X." -> the complaint receipt.
- "You have sprayed mode 4 three times. Resistance is high; efficacy is now 40% of the label." -> the alternative modes.
- "No PPE was worn; the Night injury hazard rose." -> the safety card.
- Every refusal keeps the form input.

## Workers and automation

The applicator's certification and PPE are part of the spray, and the crew on the sprayer is named. Injury risk is attributed to the shift and the crew, and buying certification lowers the rate for the people who work with you.

## Accessibility and comfort

- Keyboard path through the meter, history and preview; focus returns after a refusal.
- Status is icon + text + color: safe, near threshold, over threshold, blocked.
- Rates, wind and buffers carry units; resistance is a percentage with its basis.
- Reduced motion: no spray plume animation; the pressure bar settles once.
- The threshold band is labeled in words, not only shaded.
- Keyboard path through the pressure meter (a labelled graphic with its value as text), the resistance history rows, and the spray form fields in order; Escape closes the triage wizard with a discard guard and returns focus to the Pest desk.
- At 360 px the pressure meter keeps its threshold line label as text beneath, the resistance timeline scrolls horizontally only if labeled as such - otherwise it stacks per mode - and the preview checks wrap one per line; axe reports no serious or critical violations.

## Player mental model and learnability

- **Prerequisites:** pests damage crops, treatments exist, and labels have limits.
- **Likely misconception:** that every bug is a pest and every spray is progress. The correction: the threshold line and the beneficial labels say otherwise, and resistance makes the same spray weaker.
- **First success:** spray within the labels, watch the pressure drop, and see efficacy fall when the same mode repeats.
- **Teaching order:** threshold -> label checks -> changeover -> resistance -> re-entry -> drift/neighbours -> PPE.
- **Safe practice:** Practice mode; scouting is free, treatment is previewed with cost and residue, and a rotation can be compared with the treadmill.

## Usability risks

- **Spraying below the threshold** - prevention: the meter shows the line and the cost of the pass; recovery: the preview states the expected gain honestly.
- **Resistance is ignored** - prevention: the history is visible per product and the trip warning is text; recovery: the warning names an alternative mode.
- **A beneficial is mistaken for a pest** - prevention: the card labels beneficials clearly and distinctly; recovery: scout records separate them.
- **The illegal rinsate is assumed safe when undetected** - prevention: the detection chance is stated before the choice; recovery: the receipt says whether the roll was triggered.
- **A resistance trip looks like a normal number** - prevention: the trip flag is a word plus an amber shape on the mode row, and the next spray's expected efficacy is shown as the lower figure; recovery: the card names an alternative mode.
- **Efficacy the engine has not published reads as 100%** - prevention: an unknown efficacy shows "unavailable - not estimated", and the preview refuses to promise a gain; recovery: the outcome summary fills it in after the spray.

## Emotional experience and pacing

- **Before:** alertness, a field walker's attention.
- **During:** suspense as pressure meets a threshold, and the pull of the familiar product.
- **After:** satisfaction when a rotated treatment works; a creeping caution as resistance grows.
- **Peak and ending:** the peak is a saved crop with a resistance-aware choice; the ending is a season summary that compares the treadmill with rotation. Remove invincibility - no spray should feel free forever.

## Juice and feedback moments

- **Threshold band moves** (level 1): the meter steps with the band name in text; reduced motion: static band; sound: none.
- **Treatment applied** (level 2): pressure falls to the settled value and the cost posts; reduced motion: final values; sound: a soft spray bed, opt-in.
- **Resistance trip** (level 3): an amber card names the mode, the efficacy left, and the alternative; reduced motion: static card; sound: one low note, opt-in.
- **Drift complaint** (level 2): the neighbours card shows the kind and the standing change; reduced motion: static card; sound: none.

## Open questions

- How do we teach the threshold idea without it feeling like a hidden number?
- Should the resistance history be per product, per mode, or both?
- Is the treadmill best taught as a whole season, or as a single field's arc?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Each label reason from the closed taxonomy blocks a spray with a distinct readable code.
- [ ] An unclean changeover is blocked, with clean and override both priced.
- [ ] The illegal rinsate path states its detection chance before the choice.
- [ ] The resistance factor after each spray is visible and the trip is flagged.
- [ ] Re-entry blocks field work with a countdown.
- [ ] A drift complaint records its kind and moves neighbour standing.
- [ ] Missing PPE and certification change the injury hazard, and buying them changes it back.
- [ ] The season outcome attributes yield, quality and score to the spray pattern, or says it found no effect.
- [ ] No product id, mode number or tool name appears on the Pest desk; products and modes read by name with the history beside them.
- [ ] Rate is bounded by the label band with its unit, the volume is derived and shown, and an unpublished efficacy is "unavailable", never 100%.
- [ ] The label checks, expected efficacy, cost and changeover are visible before the spray, and the receipt repeats them with the resistance tick.
- [ ] The clean and override paths are both priced, and the illegal rinsate's detection chance is stated before it is chosen.
- [ ] The triage wizard is keyboard-complete, 360 px overflow-free, and axe-clean with the preview open.

## Core dependencies (out of scope)

- Resistance trajectory, label checks, re-entry timing and buffer checks are engine application authority; the UI displays them.
- Sprayer hygiene, rinsate legality and contamination debit are engine authority; the UI shows the costs.
- Drift complaints and neighbour standing are community authority; the UI shows the record.
- Injury hazard and PPE effects are safety authority; the UI shows the factor.

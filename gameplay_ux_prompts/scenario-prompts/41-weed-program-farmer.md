# Weed-program farmer - gameplay UX prompt

> Adapted from `prompts/scenario-prompts/41-weed-program-farmer.md`. Focus: the Guided Farm experience of holding a clean field through a whole season without running the same chemistry into the ground.

## Player fantasy

You are the long-game field keeper. Weeds are a bank account: every escape makes a deposit, every clean pass draws it down. You want to feel the field get cleaner year on year - not by spraying harder, but by rotating what you use, mixing in steel, and reading the seedbank like a ledger.

## Goals

- **See the pressure**: scouting shows weed species, size, pressure against a threshold, and the seedbank projection.
- **Rotate modes**: never lean on one herbicide mode of action; the resistance streak is visible per product.
- **Use steel deliberately**: price a weeding or hoe pass against a spray and see the seedbank consequence of a failed pass.
- **Use tillage and rotation as tools**: understand residue, erosion and rotation memory before changing the system.
- **Stay legal**: crop stage, rate, buffer, wind, rainfast, PHI and REI checked before every pass.
- **Compare programmes**: at season end, rotated chemistry versus mechanical control versus treadmill chemistry.

## Where it appears

- **Guided Farm:** a Pest desk with a Weed program card; a scouting sheet per field; a Seedbank drawer; a Resistance strip; a Pass planner (spray, weed, hoe, till); suggestion cards ("Same mode of action three passes running - rotate"); journal and inbox.
- **Manual:** the field-work, work-order and observability tool groups - field status, scout, scouting history, spray field, start work order, set tillage system - with pickers.
- **AI cockpit:** a weed view of calls and deltas - pressure, mode-of-action streaks, resistance factor, seedbank, rejected passes with codes.

## Core loop

1. **Notice** the field card: weed species, pressure band, seedbank trend, last modes used, crop stage, any escapes.
2. **Choose** scout, spray with a new mode, weed mechanically, or till.
3. **Confirm** after a preview: rate, cost, label row, expected control, seedbank effect and resistance effect.
4. **See** the result: pressure falls or stays, the mode history updates, the journal records the pass and its cost.
5. **Plan** the next pass - often a mechanical one to break a mode streak - on the plan queue.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Scout a field | Weed card > Scout | Field, focus weed | Records species, size, pressure against the threshold |
| Read history | Weed card > History | Field | Past scouts, passes, modes and outcomes |
| Spray | Pass planner > Spray | Field, product, rate, operator | Label checks, then posts the application and its control result |
| Weed mechanically | Pass planner > Weed | Field, implement (weeder/hoe) | Creates and activates a weeding pass with cost and seedbank effect |
| Set tillage system | Field card > Tillage | System | Records whole-field policy; shows residue and erosion notes |
| Plant a crop | Season wizard > Plant | Field, crop | Writes rotation history that later changes weed pressure |
| Read resistance | Resistance strip | - | Mode-of-action streak, resistance factor, products at risk |

- Field, product, implement and tillage system are pickers with context (field with stage, product with its modes, implement with condition), never typed ids; a product the crop stage forbids is grouped under "Not allowed now" with the nearest allowed stage.
- Rate is a bounded number against the label range with a unit chip and the label range under the field; the planner tabs (spray, weed, hoe, till) are one segmented control, not four separate panels, and each tab keeps its own entered values when the player switches.

## Screens and panels

- **Weed header:** field, crop and stage, top three species, pressure band with threshold line, seedbank sparkline with "estimated" label, resistance risk chip, next enabling action.
- **Scouting sheet:** a table of species, count band, size, escape flag and recommended action - copyable, with a map toggle when zones exist.
- **Seedbank drawer:** current estimate, trend, the drivers (escapes, control, cover crop, decay) each with an arrow, and a note when the projection is unavailable.
- **Resistance strip:** one chip per mode used, streak count, and a warning when the streak is long.
- **Pass planner:** spray/weed/hoe/till tabs; each shows cost, effect preview, label rows and the seedbank consequence.
- **Programme comparison (season end):** three columns - rotated chemistry, mechanical, treadmill - with cost, pressure, seedbank and yield.
- **Empty state:** "No weeds scouted yet. Open a field and scout it to see species and pressure."

## Feedback and consequences

- **Before commitment:** rate and cost, the label row that blocks, expected control band, resistance streak after the pass, seedbank estimate.
- **After commitment:** the pressure change, the mode recorded, a journal line ("Sprayed mode 4 on Field 2: pressure 61 -> 18; streak on mode 4 now 2"), cost and work-order state.
- **Warnings:** same mode three passes running, pressure above threshold, a failed mechanical pass likely to spread seed, tillage that conflicts with a residue policy.
- **Honest gaps:** when the seedbank projection or a control number is not published, the drawer says "seedbank projection unavailable this tick" rather than showing a guess.
- **Never hide:** under-dosing, tank-mix effects on resistance, or the difference between advisory and enforced label reasons.
- **In-dialog receipt:** a pass ends on a receipt stage inside the planner - pressure before and after, the mode recorded, the cost, the seedbank estimate change and the work-order state - with a journal line and "Plan another pass" rather than a toast.
- **Deal visible before commitment:** the planner shows the rate and cost, the label row that blocks, the expected control band, the resistance streak after the pass and the seedbank estimate, before the pass can be activated.

## Progression and unlocks

- **New player:** one field, one weed species, one product; the threshold line and a single successful pass.
- **Mid game:** a second mode, mechanical passes, the resistance strip.
- **Later:** tillage policy, rotation memory, multiple fields with different pressure, and the programme comparison.
- **Unlock rule:** the resistance strip appears after the second spray; mechanical passes unlock once a weeder is owned.

## Failure and recovery

- "Same mode of action for the third pass running. Resistance risk is rising." -> show alternative modes that match the crop stage.
- "Crop stage does not allow this product. Nearest allowed stage: day 34." -> suggest a mechanical pass instead.
- "Wind below the drift minimum. Spray window closed." -> offer the next open window.
- "This weeder pass may spread seed from mature weeds. Control weeds before they set seed." -> route to a spray or a later pass.
- Every rejection stays in the journal with the reason, the kept inputs and the next valid action.

## Workers and automation

- Scouting and spraying are assignable work orders; the crew panel shows scout coverage and operator binding per field.
- The plan queue stages "scout -> spray -> weed" as a chain with each step's wait.
- Automation, when owned, shows condition and last run and never hides the manual pass.

## Accessibility and comfort

- Full keyboard path: map -> Pest desk -> field -> planner tab -> dialog -> confirm; focus is trapped and restored.
- No colour-only pressure: each band carries a word (low, watch, over) and a shape.
- Units everywhere: plants/m2, %, L/ac, $, days; tabular figures.
- The seedbank sparkline has a text summary and a table toggle.
- Reduced motion stops the pressure meter animation; the number is final.
- 8th-grade copy; "seedbank", "mode of action", "resistance", "rainfast" and "PHI" are explained on first use.
- Keyboard path is complete: map -> Pest desk -> field -> planner tab -> dialog -> confirm, with tabs reachable by arrow keys, focus trapped in the dialog and returned to the field card on Escape.
- At 360 px the weed header, scouting table and planner tabs stack in one column with no horizontal overflow; tab buttons and table rows are 44px targets; axe is clean (no serious/critical) on the planner and scouting sheet; the pressure band's accessible name matches its visible word and number, and the sparkline has a text equivalent.

## Player mental model and learnability

- **Prerequisites:** weeds compete with crops; sprays have modes of action; some control is mechanical; a season has stages.
- **Likely misconception:** more spraying means cleaner fields. The strip and the seedbank must show that repeats of one mode raise resistance and that escapes feed the bank.
- **First success:** a scouted field where one pass visibly drops pressure below the threshold.
- **Teaching order:** scout and threshold, then spray with one mode, then rotate, then mechanical, then tillage and rotation.
- **Safe practice:** practice mode with a light pressure field; scouting is free, and a pass is previewed with its cost and resistance effect before it runs.

## Usability risks

- **Pressure is sprayed below the threshold** - prevention: the meter shows the threshold line and the pass cost; recovery: the preview states the expected gain honestly, including "small".
- **Resistance builds silently** - prevention: the strip is always visible and names the streak; recovery: the warning lists at-risk products and alternative modes.
- **A failed mechanical pass spreads seed** - prevention: the planner warns when weeds are mature; recovery: the seedbank drawer shows the increase and names the pass that caused it.
- **The seedbank number is trusted as exact** - prevention: the estimate is labelled with its uncertainty; recovery: the drawer explains the projection's drivers.
- **A missing seedbank value reads as zero weeds** - prevention: an unavailable projection says "seedbank projection unavailable this tick", never 0; recovery: the scouting sheet shows the observed species and pressure.
- **A blocked pass names no reason** - prevention: the pass button is disabled with the blocking label row named under it; recovery: the planner suggests the nearest allowed stage or a mechanical alternative.
- **The streak resets invisibly after a mechanical pass** - prevention: the resistance strip records every pass with its mode or "mechanical", so the streak history stays readable; recovery: the history row explains the reset.

## Emotional experience and pacing

- **Before:** curiosity as you open the field.
- **During:** the detective work of reading species and pressure, then the deliberate choice of tool.
- **After:** quiet satisfaction when the bank trends down; caution when a streak warns.
- **Peak and ending:** the peak is a field that stays below threshold with a falling seedbank; the ending is the programme comparison. Remove the temptation to spray by default: make restraint feel like the smart move.

## Juice and feedback moments

- **Threshold crossed down** (level 2): the pressure band steps below the line and the species list shrinks to the survivors; reduced motion: static band and list; sound: none.
- **Mode rotated** (level 1): the new mode chip joins the strip with the streak reset to 1; reduced motion: static chip; sound: none.
- **Resistance warning** (level 2): a calm amber card names the mode, the streak and an alternative; reduced motion: static card; sound: one low note, opt-in.
- **Season comparison** (level 3): the three programme columns settle, seedbank last; reduced motion: final columns; sound: none.

## Open questions

- Is the threshold best shown as a line on a meter or as a written band with advice?
- Should mechanical passes be taught before sprays for first-time players?
- How much of the seedbank model should the drawer expose without overwhelming?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Pressure is always shown against the threshold, never as a bare number.
- [ ] The mode-of-action streak and resistance risk are visible before each spray.
- [ ] A mechanical pass shows its cost and its seedbank consequence before activation.
- [ ] Label rows state pass, advisory or block with a reason before any spray.
- [ ] The seedbank estimate is labelled as an estimate, with an honest unavailable state when it cannot be projected.
- [ ] No raw tool name, engine id or JSON appears on the weed card or planner; fields, products and implements are named as the player knows them.
- [ ] Rate is bounded by the label range, unit-labelled and defaulted; the crop stage and threshold are written beside the pass choice.
- [ ] The resistance streak and seedbank trend sit beside every pass choice, and the projection is visibly distinct from the observed history.
- [ ] A pass ends in an in-dialog receipt, and a test names it: a third same-mode spray shows the streak warning before the pass can be activated.

## Core dependencies (out of scope)

- Seedbank dynamics, herbicide carryover decay and resistance increments are engine models.
- Weed-control efficacy for sprays and mechanical passes is engine truth.
- Label rules, PHI/REI and worker-injury consequences are engine authority.
- Yield, quality and lot value effects flow through the general crop engine.

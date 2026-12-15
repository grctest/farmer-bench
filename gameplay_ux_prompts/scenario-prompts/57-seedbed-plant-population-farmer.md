# Seedbed and plant-population farmer - gameplay UX prompt

> Adapted from `prompts/scenario-prompts/57-seedbed-plant-population-farmer.md`. Focus: the Guided Farm experience of getting an even, resilient stand out of the ground.

## Player fantasy

You are the person who gives the crop its start. The planter is your instrument: population, depth, downforce, a level seedbed - every setting is a decision that shows up weeks later as an even row or a patchy stand. You want to feel the stand emerge like a well-tuned machine you set up.

## Goals

- **Read the seedbed**: texture, water-filled pore space, trafficability, prior stand, seed, lime and compaction state.
- **Set the population**: per crop and field, with the guide, the seed cost and the out-of-band warning.
- **Tune the planter**: depth, downforce, plate and meter, tyre pressure - and see what each one changes.
- **Settle the planting**: machine and operator bound, seed charged once, stand created with establishment factors.
- **Watch early threats**: frost, crusting, poor emergence - replant only when the advice says it truly failed.
- **Value the stand honestly**: thin stands show lower value, and a queued order is never valued as a stand.

## Where it appears

- **Guided Farm:** a Planting desk with a field card; a Population guide; a Planter setup sheet; an Emergence monitor; a Replant advisor; suggestion cards ("Field 2 crusted after the rain - check emergence"); journal and inbox.
- **Manual:** the field-work, scheduler, observability and read-tool groups - field status, soil status, seed population guide, plant field, replant advice, terminate crop - with field and machine pickers.
- **AI cockpit:** a planting view of calls and deltas - population, depth, downforce, stand factors, seed debit, replant advice, rejected calls with codes.

## Core loop

1. **Notice** the field card: trafficability with a reason, soil moisture, prior stand, seed on hand, compaction, and the planting window.
2. **Choose** a population, a depth and a downforce, or wait when the field is too wet.
3. **Confirm** after a preview: seeds per acre, total seed cost, establishment estimate, and the planter settings in plain words.
4. **See** the work order bind, the stand appear, and the emergence monitor begin.
5. **Plan** the next pass: a replant check, a crust-breaking pass, or the next field.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read field status | Planting desk > Field | Field | Texture, moisture, trafficability, prior stand, compaction, seed/lime |
| Read population guide | Population panel | Crop | Seeds per acre band by crop and field condition |
| Plant | Field card > Plant | Field, crop, seed units or target population, depth, downforce, plate, meter, machine, operator | Creates the planting work order and its preview |
| Mark tender cleanout | Planter setup > Cleanout | Checkbox | Records verified cleanout for the pass |
| Set tyre pressure | Planter setup > Tyres | kPa | Shows the compaction effect estimate |
| Read replant advice | Emergence monitor > Replant | Field | Failed-stand verdict, remaining GDD, seed needed |
| Terminate a crop | Field card > Terminate | Field, reason | Ends the stand so a replant can proceed |
| Review the pass | Field card > Plant > Review | Field, crop, target population or seed units, depth, downforce, plate, meter, machine, operator | Reads back seeds/ac and expected plants/ac as separate lines, total seed and cost, establishment band, hours, and the saturation note; population is a stepper bounded by the guide's band in seeds/ac, depth in inches on a 0.25 step, downforce in psi presets, and field, machine and operator are pickers with their available/off-shift reasons |

## Screens and panels

- **Field card:** trafficability chip with reason ("too wet - 82% field capacity"), texture, WFPS, prior stand, compaction band, seed on hand, and the next enabling action.
- **Population guide:** a band per crop with low/typical/high, the seed cost per acre at each, and a warning when the chosen rate is out of band.
- **Planter setup sheet:** depth, downforce, plate, meter, cleanout, implement weight, tyre pressure - each row with a one-line "what it changes" and a state (ok, warning, mismatch).
- **Planting preview:** seeds per acre, total seeds, seed cost, expected emergence band, machine and operator, and the field's saturation note.
- **Emergence monitor:** day-by-day emerged plants per acre against the target band, a crusting or frost event line, and the replant button when advised.
- **Replant advisor:** verdict (hold, monitor, replant), remaining GDD feasibility, seed cost, and the terminate-then-replant path.
- **Empty state:** "No field planted. Pick a field that is trafficable and open the population guide."

## Feedback and consequences

- **Before commitment:** seed cost, establishment estimate, trafficability, machine and operator hours, and warnings for a plate/meter mismatch or unverified cleanout.
- **After commitment:** the work order state, the stand card ("Field 4 planted: 34,000 seeds/ac, 2.1 in depth, 45 psi downforce; seed debited once"), and the journal line.
- **Warnings:** field too wet, population out of band, plate or meter mismatch, cleanout not verified, frost risk after planting, crusting after rain.
- **Honest gaps:** establishment is an estimate until the stand emerges; the monitor shows estimate versus actual.
- **Never hide:** a trafficability override and its extra wear, or a queued order that has not run.
- **Receipt in the dialog:** after the pass binds, the dialog keeps the stand receipt - seeds/ac and expected plants/ac, seed debited once, depth, downforce, machine and operator, and the saturation note - until dismissed, with "another field" as the next step; a queued pass's receipt says "queued for day X", never "planted".
- **The deal before the commitment:** seed cost, establishment band, machine and operator hours and the trafficability override (if any) are all in the Review pane, so Confirm introduces no new number.

## Progression and unlocks

- **New player:** one field, one crop, the guide's typical population, and a plain plant.
- **Mid game:** depth and downforce, plate and meter, the emergence monitor.
- **Later:** replant decisions, crust-breaking, multiple fields and crops.
- **Unlock rule:** the planter setup sheet opens after the first planting; the replant advisor appears once a stand exists.

## Failure and recovery

- "Field 3 is too wet to carry the planter. Next dry window: 2 days." -> plan for that day.
- "Seed short: 12 bags needed, 8 on hand. Order arrives tomorrow." -> order shortcut.
- "This plate does not match the seed size. Check the plate chart." -> chart link.
- "The stand failed: 11,000 plants/ac, below the replant threshold. Replant advised if GDD remains." -> terminate and replant path.
- Every rejection stays in the journal with the reason and the next valid action; the settings are kept.

## Workers and automation

- The planting pass is a work order with a machine and operator; the queue shows binding and run time.
- Auto-steer or precision automation, when owned, shows condition and last run - with a manual alternative.
- The plan queue stages "plant -> monitor -> replant decision".

## Accessibility and comfort

- Full keyboard path: map -> Planting desk -> field -> setup sheet -> dialog -> confirm; focus is trapped and restored.
- No colour-only setup state: each row has a word (ok, warning, mismatch) and an icon.
- Units everywhere: seeds/ac, in, psi, kPa, kg, $ - tabular figures.
- The emergence chart has a text summary and a table toggle.
- Reduced motion stops the emergence counter; final numbers appear at once.
- 8th-grade copy; "population", "downforce", "WFPS", "GDD" and "crusting" are explained on first use.
- At 360 px the setup sheet stacks one row per setting with its word and value, no horizontal scroll, and the steppers meet 44 px.
- Axe serious/critical clean on the planting dialog; each setting row's accessible name includes its state word (ok, warning, mismatch), matching the visible row.

## Player mental model and learnability

- **Prerequisites:** seed goes into the ground at a depth and spacing; the stand can fail; wet fields cannot be worked; plants come from seeds.
- **Likely misconception:** more seed is always better. The guide must show the cost band and the out-of-band warning, and the emergence monitor must show diminishing returns.
- **First success:** planting one field and seeing an even stand band appear in the monitor.
- **Teaching order:** trafficability, then population, then depth and downforce, then settlement, then replant.
- **Safe practice:** practice mode with a forgiving field; a plant can be previewed and cancelled, and terminate is confirmed with a reason.

## Usability risks

- **Seeds and plants are confused** - prevention: the preview always shows seeds/ac and the expected plants/ac separately; recovery: the monitor shows actual emerged plants.
- **A queued pass is read as planted** - prevention: the field card distinguishes queued, active and completed; recovery: the work-order row links to the queue.
- **A plate/meter mismatch only warns** - prevention: the setup sheet marks the pass as blocked until matched in the guided flow; recovery: the plate chart and a one-tap swap.
- **Field value is trusted before the stand exists** - prevention: NAV shows the queued order as an order, not a stand; recovery: the value card names its basis.
- **A disabled Plant button with no visible reason** - prevention: a blocked pass (wet field, plate mismatch, unverified cleanout) writes the reason and the enabling action on the button; recovery: the button links straight to the fix (open the plate chart, mark cleanout).
- **A missing emergence value read as zero** - prevention: before emergence the monitor shows "not emerged yet - estimate 28,000 plants/ac" with the estimate label; recovery: the estimate-versus-actual line appears as soon as the first count lands.

## Emotional experience and pacing

- **Before:** cautious optimism and a planter to set up.
- **During:** careful tuning - a mechanic's satisfaction in pairing settings with conditions.
- **After:** the quiet hope of emergence, then either relief or a hard replant call.
- **Peak and ending:** the peak is an even stand emerging on schedule; the ending is the stand-value readout before the next field. Remove tedium: never make the player re-enter the same settings per field without a "copy setup" option.

## Juice and feedback moments

- **Stand emerges** (level 2): the emerged count climbs to the settled band and the row markers turn even; reduced motion: final count and band; sound: none.
- **Planter settings match** (level 1): the setup rows step to ok together with a short summary; reduced motion: static rows; sound: none.
- **Replant call made** (level 2): the failed-stand card settles into a decision with remaining GDD; reduced motion: static card; sound: one low note, opt-in.
- **Season stand summary** (level 3): population versus target across fields settles field by field; reduced motion: final table; sound: none.

## Open questions

- Should downforce be a number or a few named presets ("soft, neutral, firm")?
- Is the emergence monitor the right first success, or should a full plant-to-harvest loop come first?
- How should crusting be taught without a dedicated seedbed tool?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Trafficability is shown with a reason before the planting dialog opens.
- [ ] Seeds per acre and expected plants per acre are shown separately.
- [ ] A queued planting is never valued as a stand.
- [ ] Plate/meter mismatch and unverified cleanout are surfaced as warnings with an enabling action.
- [ ] Replant advice shows the failed-stand verdict and remaining GDD before terminate.
- [ ] The planting preview names the machine and operator, or states the pass will queue and when it can run.
- [ ] The plant form uses pickers for field, machine and operator, and bounded steppers for population, depth and downforce with their units.
- [ ] Seeds per acre and expected plants per acre appear together in the preview and in the stand receipt.
- [ ] A blocked pass writes its reason on the Plant control, and the control offers the enabling action.
- [ ] At 360 px the setup sheet has no horizontal overflow and every control meets 44 px.
- [ ] The emergence monitor labels its band as an estimate until a count lands, and axe reports no serious or critical violation on the dialog.

## Core dependencies (out of scope)

- Field capacity, infiltration, trafficability and crusting/frost emergence loss are engine models.
- Seed-rate catalogs, population factors and establishment factors are engine/catalog truth.
- Work-order scheduling, seed debit and stand creation are engine rules.
- Stand valuation and NAV treatment are engine authority.

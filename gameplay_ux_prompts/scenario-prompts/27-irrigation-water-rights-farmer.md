# Irrigation and water-rights farmer - gameplay UX prompt

> Adapted from `prompts/scenario-prompts/27-irrigation-water-rights-farmer.md`. Focus: the Guided Farm experience of a water-led crop enterprise over a full season.

## Player fantasy

Water is your whole edge. You do not chase premiums or expand - you decide *when*, *where* and *how much*, inside a right that drought can curtail, a well that can fail, and a frost that arrives at night. You want to feel like an irrigation manager with a steady hand on the valve: reading the stage, the sensor, the sky and the meter, and making every millimetre count.

## Goals

- **See the water picture**: rights, wells, annual use, drought-adjusted flow, stage windows, frost outlook, energy cost and upcoming obligations before committing water.
- **Own and test the source**: buy a right at an honest, catalog-derived price, and test the well before you depend on it.
- **Schedule well**: irrigate bounded millimetres with machine and operator bound, stage-weighted demand, and pumping energy posted.
- **Go precise**: set per-zone variable-rate multipliers and paired fertigation orders that activate together or not at all.
- **Protect the crop and the system**: arm frost protection on freeze nights, service the pivot, set drainage, and winterise before the deadline.
- **Settle honestly**: trace water into soil water, yield, nutrient uptake, the energy ledger, right and well NAV, and the graded lot.
- **Judge the year**: did the irrigated year pay for rights, pumping, service, frost protection, winterisation and the stress it avoided?

## Where it appears

- **Guided Farm:** a Water desk with Rights, Schedule, Precision, Frost & Winter and Season tabs; a field water card; suggestion cards ("Soil water is below the stage target - a 20 mm pass fits your right"); journal lines and inbox notices.
- **Manual:** the water tool groups (`buy_water_right`, `irrigate_field`, `set_variable_irrigation`, `manage_water_ops`, `winterise_irrigation`) with entity pickers - brief here.
- **AI cockpit:** a water view showing calls, right and well state, and rejected-call codes - brief here.

## Core loop

1. **Notice** the Water card: remaining right, wells, stage, frost chip, energy so far, and the winterisation countdown.
2. **Choose** the next move: buy or test, irrigate, adjust zones, fertigate, arm frost, service, winterise.
3. **Confirm** after a preview of millimetres, hours, machine and operator, energy estimate, and the effect on the right.
4. **See** the result: the pass on the field, the energy ledger line, soil water, and the updated right.
5. **Plan** the next window - or the next season - from what the season actually yielded.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Review water status | Water desk | - | Shows rights, wells, use, curtailment, stage, frost and energy |
| Buy a water right | Rights > Buy | Field, source, acres, years | Computes the price from the source and acres, sets the annual cap and drought-adjusted flow, and changes NAV |
| Test a well | Rights > Well | Well | Reports condition and service state |
| Irrigate a field | Schedule > Irrigate | Field, millimetres, machine, operator | Creates an irrigation work order |
| Schedule from sensor advice | Schedule > Advice | Field | Shows a noisy advice range with its date, not hidden moisture |
| Inspect the pivot | Schedule > Pivot | Pivot | Reports uniformity and service state |
| Set VRI multipliers | Precision > Zones | Field, per-zone multiplier | Sets per-zone rates within bounds |
| Schedule fertigation | Precision > Fertigation | Field, rate, date | Creates paired irrigation and fertilizer orders that both activate or roll back |
| Arm frost protection | Frost & Winter > Frost | Field, night | Arms for tonight and resolves at Night against the actual temperature |
| Service the pivot / set outlet | Frost & Winter | Pivot, outlet | Records service; sets the drainage state |
| Winterise | Frost & Winter > Winterise | Date | Prepares the system before the deadline |
| Repair a burst pipe | Frost & Winter > Repair | Segment | Repairs after a missed winterisation |

- Field, pivot and well are pickers from the farm's water assets; millimetres are a bounded number with the remaining right volume as its maximum and a stepper, and the zone multiplier is bounded by the engine's VRI range with the default 1.00 shown.
- The irrigate form shows current state beside each choice: soil water now, remaining right now, well rate now - so millimetres are chosen against the field, not in the abstract.

## Screens and panels

- **Water header (always visible):** rights and remaining volume, wells, stage, frost chip, energy used today, and the winterisation countdown.
- **Rights card:** source, acres, years, annual cap, drought-adjusted flow, the purchase price breakdown and the NAV effect.
- **Field water card:** soil water, crop stage, stage-weighted demand, last pass, and the next workable window.
- **Pass preview:** millimetres, hours, machine, operator, energy estimate, a well-capacity check, and *two* water figures - "charged to your right" and "delivered per zone" - with any difference explained.
- **Precision:** zone multipliers and sensor advice shown as a range with a freshness date.
- **Frost & winter:** tonight's low, frost-protection armed state, pivot service, drainage outlet, and days to the winterisation deadline.
- **Pass receipt:** charged millimetres, delivered millimetres by zone, energy and cost, and any partial application.
- **Season:** rights, pumping energy, service, frost protection, winterisation, the yield effect and NAV.
- **Empty state:** "No water right yet. Buy a right, test the well, then schedule your first pass."

## Feedback and consequences

- **Before commitment:** the right price, annual cap, well capacity, millimetres, hours, energy estimate, frost risk and the winterisation deadline.
- **After commitment:** the work order scheduled, the completion posting, the energy ledger line, soil water, and the yield factor.
- **Warnings:** the right near its annual cap, a drought curtailment, a pump failure, frost tonight, the winterisation deadline, and a burst pipe.
- **Never hide:** charged versus delivered water, that sensor advice is noisy, or whether an energy figure is an estimate or a settled posting.
- **In-dialog receipt:** a pass ends on a receipt inside the dialog - charged millimetres, delivered millimetres by zone, hours, energy and cost, any partial application, and remaining right - staying until dismissed, with "Schedule another pass".
- **Deal visible before commitment:** the pass preview shows remaining right before -> after, energy estimate, and charged versus delivered figures with the difference explained, beside the confirm button.

## Progression and unlocks

- **New player:** one field, one right - "Buy a water right" -> "Run your first pass" -> "Read the energy line".
- **Mid game:** VRI zones, fertigation pairs, and the pivot service.
- **Later:** frost protection, winterisation, multiple wells, and a second season compared.

## Failure and recovery

- "This pass needs 40 mm but only 22 mm remain in your annual right." -> the desk shows remaining volume and the partial pass option.
- "The well cannot deliver the requested rate; the pass will take 14 hours instead of 8." -> accept or reduce the millimetres.
- "The pump failed at hour 2. The pass stopped; 9 mm were applied." -> repair, and the receipt keeps the partial pass so it cannot be double-counted.
- "Frost protection must be armed on the same day as the freeze." -> the arm action stays on the card.
- "The pivot is due for service." -> service from the card.
- "Winterisation was due on day 280. A pipe burst on day 289." -> a costed repair and a clear lesson.
- "The fertilizer leg could not be booked. The irrigation leg was rolled back; nothing was charged." -> retry when inputs arrive.
- "This field is inside a 30 m setback from the waterway." -> the map shows the boundary before the action.
- Every rejection stays in the journal with a plain-language code and the next valid action.

## Workers and automation

- Pivot moves and ditch work are work orders: the wizard shows who runs them and in which phase.
- The well and pump have condition; a failed unit appears as a service task, never a silent stall.
- Automatic irrigation timers, when owned, appear as assets with condition and last run - always with a manual override.

## Accessibility and comfort

- Full keyboard path: map -> field -> Water desk -> tab -> dialog -> confirm, with focus trapped and restored.
- No color-only state: right, well, frost, curtailment and service each carry an icon and a word.
- Units always: mm, m³, kW, $, °C, with tabular figures.
- The water chart and the energy history have text summaries and table toggles.
- Reduced motion removes the gauge and field-ring animations; the final values remain.
- 8th-grade copy; "millimetre", "ET", "curtailment", "VRI" and "fertigation" are explained on first use.
- At 360 px the Water desk tabs scroll as a row and the pass preview stacks charged above delivered per zone with the explanation under both; the millimetre stepper keeps 44 px targets and nothing overflows horizontally.
- Axe is clean on the Water desk and with the pass dialog open; the frost chip and right gauge expose their numbers as text, and field controls are named by field and crop, matching the visible card.

## Player mental model and learnability

- **Prerequisites:** water comes from a right and a well; crops need water at particular stages; frost protection uses water; pipes burst when they are not winterised.
- **Likely misconception:** "Rain means unlimited water." The card separates rainfall from soil water and rights from supply, and shows curtailment separately.
- **First success:** the first scheduled pass that completes inside the right and visibly raises soil water.
- **Teaching order:** status, right, schedule, precision, frost and winter, season.
- **Safe practice:** practice mode; a pass can be re-planned any day; the preview appears before every confirm.

## Usability risks

- **Irrigating past the right** - prevention: remaining volume is shown before the run; recovery: the refusal names the cap and offers a partial pass.
- **Sensor advice is read as measured moisture** - prevention: a range plus a freshness date, never hidden truth; recovery: cross-check the field status.
- **Charged water is mistaken for delivered water** - prevention: the preview and receipt show both figures side by side and explain any difference; recovery: the receipt keeps both.
- **Trust risk: an energy figure looks settled when it is a guess** - prevention: the estimate is labelled and the settled ledger line follows; recovery: the energy history.
- **A pass is disabled with an invisible reason** - prevention: the Irrigate button says "22 mm left in the right" or "pivot due for service" on its face; recovery: it offers the partial pass or the service action.
- **A zero value hides a missing reading** - prevention: an unread sensor or well shows "no reading", never 0 mm or 0 kW; recovery: the field card offers a manual check.

## Emotional experience and pacing

- **Before:** attention to the sky and the soil.
- **During:** focus at the valve - a satisfying kind of constraint.
- **After:** relief when a dry field recovers; acceptance when the right is curtailed.
- **Peak and ending:** the first well-timed irrigation is the peak; a season spent within the right is the ending. Remove the feeling that water vanished with no accounting.

## Juice and feedback moments

- **Pivot starts** (level 1): the field ring shows the will-run window and the rate; reduced motion: static ring; sound: none.
- **Soil water recovers** (level 2): the gauge rises to the settled value; reduced motion: final gauge; sound: soft water, opt-in.
- **Frost protection armed** (level 2): the frost chip locks with tonight's low; reduced motion: static chip; sound: one low note, opt-in.
- **Season within the right** (level 3): the right and the yield settle together; reduced motion: final numbers; sound: a warm chime, opt-in.

## Open questions

- Should water rights read as a ledger the player can audit, or as a story of drought and neighbours?
- How much engineering detail is fun before the valve becomes a spreadsheet?
- Should the charged-versus-delivered water difference be a teaching moment or only a receipt line?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Water status shows rights, wells, annual use, drought-adjusted flow, stage, frost outlook and energy before a pass.
- [ ] A right purchase previews the price, annual cap, drought-adjusted flow and NAV.
- [ ] A pass preview shows charged millimetres and delivered millimetres per zone separately.
- [ ] A pump failure leaves a partial-pass receipt that cannot be double-counted.
- [ ] Sensor advice appears as a noisy range with its date, never as hidden moisture.
- [ ] Fertigation rolls back both legs when one cannot be booked.
- [ ] Frost protection shows the freeze forecast, the armed state and the actual Night outcome.
- [ ] Winterisation has a deadline, and a burst pipe has a costed repair.
- [ ] The season reconciles rights, pumping energy, service, frost protection, winterisation and the yield effect.
- [ ] No raw well, right or tool id is shown on the Water desk; ids live only in the rights card disclosure.
- [ ] Millimetres, zone multipliers and winterisation dates are bounded, unit-labelled and defaulted where safe.
- [ ] The pass dialog shows remaining right and charged versus delivered figures, and ends on an in-dialog receipt with a repeat action.
- [ ] The Water desk is axe-clean, has no horizontal overflow at 360 px, and Escape returns focus to the field water card.
- [ ] A test names the behaviour: a partial pass receipt keeps both charged and delivered figures and can never be counted twice.

## Core dependencies (out of scope)

- ET/Ky yield factors, soil water, drought-adjusted flow and pumping energy are engine models.
- Water-right caps, well capacity and curtailment are engine authority.
- Frost-protection and burst-pipe outcomes are Night events.
- Variable-rate settlement is engine authority; the UI must show charged and delivered water separately rather than promise they reconcile.
- Water-right prices and source limits are catalog truth.

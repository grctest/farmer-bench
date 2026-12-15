# Self-propelled sprayer - gameplay UX prompt

> Adapted from `prompts/plan-prompt/equipment-04-self-propelled-sprayer.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

You are the crop doctor with a 400 L tank and a 180-day expiry on your accuracy. The fantasy is a perfectly timed, perfectly legal spray pass: wind low, calibration current, certified applicator in the seat, chemical going exactly where it should - and the quiet dread of a missed window or an overdue calibration wasting money in the field.

## Goals

- Acquire and run a sprayer as the backbone of crop protection, minding the 35-day lead.
- Make certification and calibration first-class gates, not footnotes.
- Show wind, drift and bee hazard before a pass.
- Show the cost of an overdue calibration: over-application, overlap waste and a drift notice.
- Keep the machine's wear, fuel, repair and resale legible.

## Where it appears

- **Guided Farm:** a Machinery Shop card ("Self-propelled sprayer"), a Spray Plan card on fields with pest pressure, and a Certification chip on the crew panel.
- **Manual:** spray work order, calibration panel, drift check dialog, refuel, repair and auction.
- **AI cockpit:** spray decisions with wind, certification, calibration state and crop-protection outcome.

## Core loop

1. **Notice:** a pest alert and a spray window; the sprayer card shows calibration age and applicator certification.
2. **Choose:** spray now, wait for better wind, or hire a contractor; calibrate first if overdue.
3. **Confirm:** a drift and label preview - wind, buffer, PHI/REI, bee hazard - plus chemical and fuel cost.
4. **See:** the pass result, crop-protection effect, any waste from overlap or over-application, and a drift notice if uncalibrated.
5. **Next:** refuel, recalibrate, service, or move to the next field.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Order sprayer | Shop card | Option, confirm | 35-day lead starts |
| Calibrate | Calibration panel | Kind | 180-day clock resets |
| Certify applicator | Crew panel | Training | Enables spray binding |
| Plan spray | Field card or work order | Product, field, window | Pass with drift check |
| Hire contractor | Spray dialog | Field, product | Contractor pass at a quote |
| Refuel | Machine card | Litres | Tank filled |
| Repair / sell | Machine card / Holdings | Option | Downtime or proceeds |

- Control specificity: rate is a slider bounded by the nozzle range (L/ha, min/max/step shown) with the tank-limited maximum drawn on it; product is a picker showing name and active ingredient, never a product id; the field is the locked chip that raised the alert.

## Screens and panels

- **Shop card:** T3 sprayer, spray + transport operations, $140,000 new / $73,500 used / $3,150 lease, "35-day delivery".
- **Spray planner:** field, target pest, product, wind gauge with safe/caution/unsafe bands, buffer distance, PHI and REI dates, bee-hazard chip, expected efficacy and cost.
- **Calibration panel:** each calibration kind with its interval, days remaining, and an "Overdue" chip explaining the consequences.
- **Certification card:** applicator and WPS handler status with a training action.
- **Machine card:** condition, hours, fuel, service countdown, calibration, bound spray orders.
- **Drift notice:** a persistent record on the field when a pass was made uncalibrated.

## Feedback and consequences

- **Before spraying:** wind, drift, label and bee-hazard preview; the "Spray" button is disabled with a reason when unsafe, and can be overridden only with an explicit warning where legal.
- **After spraying:** efficacy, chemical used, waste posted to crop protection for an overdue unit, and fuel and hours.
- **Overdue calibration:** a chip on the machine and a named consequence - "chemical is drifting and you are paying for it".
- **Breakdown in season:** the missed-window risk is stated, with repair, contractor or wait options.
- **Sale/auction:** net proceeds and NAV before listing.
- **Deal before commitment:** the planner's bottom block shows chemical cost, fuel, applicator hours, the round cost and cash after, next to the wind/PHI/bee gates - one consequence per line, estimates labelled as estimates.
- **Receipt in the dialog:** a pass ends on a receipt stage - hectares sprayed, litres used, efficacy, any overlap waste, the drift-notice stamp if it applies, and a "Spray another field" action - not a toast that vanishes.

## Progression and unlocks

- The sprayer Shop card appears when the first pest pressure event occurs.
- Certification and calibration tutorials follow the first spray order.
- Drift management and contractor comparison unlock after the first season.

## Failure and recovery

- No certified applicator: "No certified applicator available" with a training link; the order queues rather than disappearing.
- Wind too high: wait-for-window forecast or contractor option.
- Overdue calibration: spray is allowed but consequences are pre-shown; calibrate is one click.
- Empty tank, breakdown, lien-blocked sale: specific reasons and next tools.
- All rejections roll back without consuming chemical or cash.

## Workers and automation

- An applicator is bound from the crew panel; a contractor is a quoted fallback.
- The plan queue can stage sprays by window; the advisor can warn "calibration overdue" or "wind rising"; the copilot can propose a pass for approval.

## Accessibility and comfort

- Wind is shown as a number plus a labeled band, not color alone.
- Warnings are announced and icon-labelled.
- Keyboard path through planner, drift check and confirm.
- Tabular numbers, AA contrast, reduced motion for wind animation.
- Rate slider and drift-check fields reachable in one tab order; Escape closes the planner back to the field card with focus returned; 44 px targets on the Spray/Wait/Contractor row.
- At 360 px the planner stacks field, gates and deal into one column with no horizontal overflow; axe reports no serious or critical violations with the drift dialog open; the Spray button's accessible name matches its visible text plus the disabled reason.

## Player mental model and learnability

- **Prerequisites:** the student can read a pest alert, knows a field has a pest-pressure number, and understands that a sprayer needs a certified applicator and a calibrated boom.
- **Likely misconception:** spraying as soon as pests appear is always the right call. Wind bands, bee hazard, PHI/REI and a 180-day calibration can make a pass illegal or wasteful, so the planner must show every gate before the Spray button.
- **First success:** plan one spray on a field with pest pressure, pass the drift check, and see the efficacy result and cost on the same card.
- **Teaching order:** pest alert, applicator certification, calibration, wind/drift/label gates, contractor comparison, then machine wear and service.
- **Safe practice:** a preview can be cancelled without consuming chemical or cash, and a contractor quote is a no-equipment fallback while the student learns.

## Usability risks

- **Overriding an unsafe wind warning** - prevention: Spray is disabled with a named reason and any override needs an explicit acknowledgement; recovery: cancelling returns to the planner with chemical, cash and hours untouched.
- **Treating the "Overdue" calibration chip as a cosmetic badge** - prevention: the chip states the drift and over-application waste it causes; recovery: one-click Calibrate resets the 180-day clock and shows the new expiry date.
- **Trusting a contractor quote as the final number** - prevention: the quote is labeled an estimate with its basis (acres, product); recovery: the settled invoice appears beside the quote in the journal.
- **Spraying with no certified applicator** - prevention: the certification chip blocks binding the order; recovery: a training link, with the order queued rather than lost.
- **Reading a stale or missing wind reading as calm** - prevention: an unmeasured wind shows "wind not measured" instead of 0 kph, and a stale reading carries its age; recovery: refresh the reading or wait for the next window, and the Spray gate re-evaluates.
- **Getting stuck in the drift-check dialog** - prevention: Escape closes it and focus returns to the Spray button on the field card; recovery: cancelling leaves chemical, cash and hours untouched.

## Emotional experience and pacing

- **Before:** urgency and responsibility - the aphids are rising and the wind is picking up.
- **During:** careful focus on the drift check, with mild tension at the bee-hazard and PHI gates.
- **After:** relief on a clean pass; honest accountability, not shame, when a drift notice or waste posts.
- **Peak and ending:** the drift check resolving green is the peak; the efficacy and waste ticket is the ending. Remove the smugness of bulldozing a warning.

## Juice and feedback moments

- **Drift check settles** (level 1): the wind needle eases into its labeled band and the buffer ring closes; reduced motion: band text updates instantly; sound: none.
- **Pass completes** (level 2): boom sections sweep the field map and efficacy counts up; reduced motion: final values with a field highlight; sound: soft pump-off, opt-in.
- **Drift notice stamped** (level 1): an amber stamp lands on the field record with the reason; reduced motion: static stamp; sound: none.
- **Overdue calibration chip** (level 1): the chip pulses once in amber; reduced motion: static chip; sound: none.

## Open questions

- Does the 400 L tank actually force a refuel decision on a typical field, or is it busywork?
- Which gate - wind, PHI, bee hazard - blocks a first spray most often, and is it best explained on the field card or in the planner?
- Should a drift notice clear after a later clean pass, or stay as a permanent record?

## Acceptance criteria

- [ ] A student can spray a field legally without reading JSON.
- [ ] Certification and calibration are visible gates with plain explanations.
- [ ] Wind, drift, PHI/REI and bee hazard are previewed before confirmation.
- [ ] An overdue calibration produces a visible waste and a drift notice.
- [ ] A blocked spray offers wait, calibrate or contractor options.
- [ ] Repair and sale show net cash and NAV.
- [ ] State persists across save and year boundary.
- [ ] No raw tool name, JSON or product id appears on the planner; the product picker shows names and the field is a labelled chip.
- [ ] Rate is bounded to the nozzle range with a unit label and a tank-limited maximum, and the wind number is never colour-only.
- [ ] The deal - chemical, fuel, hours, round cost, cash after - is visible before Spray is pressed, with estimates labelled.
- [ ] The pass ends in a receipt stage with a do-another action, and a drifted pass shows its notice there.
- [ ] At 360 px the planner has no horizontal overflow, and axe is clean for serious/critical issues with the drift dialog open.
- [ ] An unmeasured wind never renders as calm, and a test names that behaviour.

## Core dependencies (out of scope)

- Certification requirements, calibration intervals and over-application postings are engine rules.
- Drift tolerance and bee-hazard conditions are server-side checks.
- Delivery lead and used condition are catalog values.
- Whether switch-trip speed is the only place the catalog speed applies is a core detail.

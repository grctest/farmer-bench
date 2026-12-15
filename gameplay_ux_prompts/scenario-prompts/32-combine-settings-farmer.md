# Combine-settings farmer - gameplay UX prompt

> Adapted from `prompts/scenario-prompts/32-combine-settings-farmer.md`. Focus: the Guided Farm experience of a harvest-loss specialist over a full season.

## Player fantasy

You are the person on the combine. The crop is ready, the window is short, and the difference between a good day and a great one is the machine: the right header, the right concave, the fan not blowing grain out the back, and no rock through the rotor. You want to feel like a harvest operator who reads the loss meter and the grain sample like gauges - and who puts every possible bushel in the tank.

## Goals

- **Know before you book**: crop maturity, field trafficability, machine condition, fuel, settings, header state, operator qualification and work window.
- **Keep the machine ready**: service, repair, parts, calibration and fuel - and understand the downtime each one costs.
- **Tune for the crop and the condition**: concave, fan, rotor, sieve and ground speed within their bounds, with the loss trade-off visible.
- **Match the header**: crop scope, power and switch time, and a rock-trap that protects the rotor.
- **Time the pass**: work window, moisture, shatter, frost and operator skill at completion.
- **Settle honestly**: loss-adjusted yield, test weight and grade, cracked grain, lot value and the machine ledger.
- **Judge the year**: did tuning pay, and did wrong headers, rocks and downtime cost real bushels?

## Where it appears

- **Guided Farm:** an Equipment desk with a Machine care wizard and a Power panel; a Combine settings panel inside the harvest order; a harvest planner; suggestion cards ("Rotor loss is rising - reduce ground speed"); journal lines and inbox alerts.
- **Manual:** the machinery and field-work tool groups (`harvest_field`, `configure_machine`, `repair_machine`, `calibrate_equipment`, `refuel`) with entity pickers - brief here.
- **AI cockpit:** a harvest view showing calls, settings used, loss deltas and rejected-call codes - brief here.

## Core loop

1. **Notice** the Equipment card: machine condition, fuel, header, operator, the next service, and the field's maturity and work window.
2. **Choose** the next move: service, repair, refuel, calibrate, change the header, adjust settings, book the harvest.
3. **Confirm** after a preview of the settings' expected loss and cracking, the header fit, the repair quote and downtime, and the fuel.
4. **See** the result: the harvest report with its loss breakdown, the ledger lines for fuel, wear and repair, and the lot quantity.
5. **Plan** the next field - or the repair that the rock just made necessary - from the report.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Check readiness | Equipment desk | - | Field maturity, trafficability, machine condition, settings, header, operator, window |
| Service or repair | Machine care | Machine, task | Quote, parts delay and downtime; a grounded machine goes out of service |
| Refuel | Machine care | Machine, gallons | Restores the fuel reserve |
| Calibrate | Machine care | Machine | Updates the calibration state |
| Choose a header | Harvest order | Header | Records crop scope, power need and switch time |
| Set combine settings | Harvest order > Settings | Concave, fan, rotor, sieve, speed | Bounds the settings and previews the loss effect |
| Book harvest | Field > Harvest | Field, machine, operator, date | Creates the harvest work order |
| Read the harvest report | Report | - | Loss-adjusted yield, cracked grain, grade |
| Sell the lot | Market | Lot, outlet | Posts the sale ticket |

- The settings levers are specific controls, not text: concave and fan as bounded steppers (mm and rpm with their engine min, max, step and default), ground speed as a bounded slider with a km/h unit chip, sieve as a select of accepted positions - each with a "reset to recommended" action.
- Machine, header and operator are pickers from the farm's own lists (machine name with condition, header with crop scope, operator with qualification), never typed ids; a header the chosen machine cannot take is grouped under "Not compatible" with the reason written out.

## Screens and panels

- **Machine header (always visible):** condition, fuel, settings summary, header, operator, next service, and any grounding.
- **Settings panel:** each lever with its bounds, a plain explanation, and a loss and grain-sample preview. A lever the engine does not accept is disabled with an honest "not available on this machine" - never a dead slider.
- **Loss meter:** header loss, rotor loss, cracked grain and dockage - the three big causes kept separate.
- **Header card:** crop scope, power, switch time and rock-trap state.
- **Timing card:** work window, moisture, shatter risk, frost and operator skill.
- **Repair card:** the quote, parts delay, downtime days, and the orders that are paused.
- **Harvest report:** gross yield, losses by cause, net bushels, grade and cracked-grain report.
- **Season view:** settings used per crop against the losses they produced, plus downtime and repair cost.
- **Empty state:** "No harvest booked yet. Check the machine and the field window first."

## Feedback and consequences

- **Before commitment:** the settings' effect on loss and cracking, the header fit, the work window, the repair quote and downtime, and the fuel.
- **After commitment:** the harvest report with the loss breakdown, ledger lines for fuel, wear and repair, and the lot quantity.
- **Warnings:** rotor loss rising, cracked grain rising, rock risk, a grounded machine, a parts delay, a closing window and forecast frost.
- **Never hide:** that a setting is unavailable, which cause each loss belongs to, or whether a figure is an estimate rather than a settled value.
- **In-dialog receipt:** the harvest order ends on a receipt stage inside the same dialog - the settings actually used, the loss lines settled, fuel and wear posted, and the lot quantity - with "Harvest another field" instead of closing into a toast.
- **Deal visible before commitment:** booking previews the chosen settings' expected loss and cracking (each marked estimate), the header fit, the work window, the repair downtime if the machine is grounded, and the fuel at current setting, before the confirm button.

## Progression and unlocks

- **New player:** one machine, one field - "Harvest a field" -> "Tune one setting" -> "Read the loss report".
- **Mid game:** headers by crop, calibration, and the repair queue.
- **Later:** a second harvest cycle with settings compared across crops.

## Failure and recovery

- "This setting is not available on this machine in this build." -> the lever is disabled with the reason, never a slider that does nothing.
- "This header does not match the crop." -> the refusal names the compatible header; a priced mismatch, if allowed, shows its cost.
- "The machine is grounded: the rotor bearing failed. Parts arrive in 2 days." -> the repair queue shows the delay.
- "This work order is paused because the machine is out of service." -> it resumes after the repair.
- "The work window closed. The queued order will revalidate conditions before it runs." -> the order stays queued.
- "The rock trap is full of stone; the feeder is damaged." -> a repair with a cost.
- "The operator is not qualified for this machine." -> assign another operator.
- Every rejection stays in the journal with a plain-language code and the next valid action.

## Workers and automation

- Operators bind to machines through work orders: the desk shows the binding, the skill and the shift.
- A breakdown pauses the dependent orders and lists them; a repair resumes them automatically and the queue shows the change.
- Maintenance can be scheduled ahead of failure; the service interval is on the machine card.

## Accessibility and comfort

- Full keyboard path: map -> Equipment desk -> machine -> settings -> confirm, with focus trapped and restored.
- No color-only state: loss, cracked grain, grounded and paused each carry an icon and a word.
- Units always: mm, rpm, km/h, %, bu/ac, $, with tabular figures.
- The loss breakdown has a text summary and a table toggle.
- Reduced motion removes the gauge and bar animations; the final values remain.
- 8th-grade copy; "concave", "rotor", "dockage" and "test weight" are explained on first use.
- Keyboard path is complete inside the settings panel: Tab moves lever by lever in field order, arrow keys change a bounded value, Enter books and Escape closes the harvest order returning focus to the field card.
- At 360 px the settings levers and the loss meter stack in one column with no horizontal overflow; every lever, stepper and row action is a 44 px target; axe is clean (no serious/critical) on the settings panel and the harvest report; each lever's accessible name matches its visible label and unit ("Concave, millimetres").

## Player mental model and learnability

- **Prerequisites:** a combine separates grain from straw; settings trade loss against damage; a header is crop-specific; machines wear and break.
- **Likely misconception:** "More speed means more done." The panel must show the trade-off in loss and cracked grain as speed rises.
- **First success:** harvesting a field and reading a loss report that names where the bushels went.
- **Teaching order:** readiness, settings, header, timing, repair and recovery.
- **Safe practice:** practice mode; settings are previewed before booking; a repair quote is shown before confirm.

## Usability risks

- **A setting looks adjustable but changes nothing** - prevention: only engine-accepted levers are enabled, and unavailable ones say so; recovery: the harvest report shows what actually changed.
- **Loss is blamed on the wrong cause** - prevention: the report separates header, rotor, cracked grain and moisture loss; recovery: the loss breakdown and the settings used.
- **A header mismatch is discovered at the field** - prevention: the header card states crop scope before booking; recovery: the refusal names the right header.
- **Trust risk: downtime is a surprise** - prevention: the repair quote shows the parts delay and downtime days; recovery: the paused-orders list.
- **A lever is disabled with an invisible reason** - prevention: "not available on this machine" is written under the disabled lever with the machine setting that would allow it; recovery: the header card or the machine care action that changes the machine.
- **The loss preview is read as the settled result** - prevention: the preview numbers carry an "(estimate)" label and the report repeats them as settled only after the pass; recovery: the report's loss breakdown names each cause and the settings used.
- **A missing loss value reads as zero loss** - prevention: an unpublished loss cause shows "not measured" rather than 0.0, and the totals say what is excluded; recovery: the text summary lists which causes are measured.

## Emotional experience and pacing

- **Before:** focused readiness - the machine and the window.
- **During:** the concentration of tuning by feel and by meter.
- **After:** pride in a clean sample; frustration when a rock wins - both honest.
- **Peak and ending:** the first tuned harvest report is the peak; the season comparison is the ending. Remove the feeling that settings are decorative.

## Juice and feedback moments

- **Settings applied** (level 1): the loss preview moves with each lever; reduced motion: static preview; sound: none.
- **Harvest report** (level 2): the loss bars settle one by one; reduced motion: final numbers; sound: a combine wind-down, opt-in.
- **Breakdown** (level 2): the machine tile shows the down badge and the blocking order; reduced motion: static badge; sound: one low note, opt-in.
- **Season comparison** (level 3): two cycles settle side by side; reduced motion: final table; sound: a warm chime, opt-in.

## Open questions

- How many settings can a student tune before it becomes a spreadsheet?
- Should the loss meter be live during the pass or only in the report?
- Is the header choice best taught as a refusal or as a priced mistake?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Every combine lever is either adjustable with a visible effect or explicitly unavailable.
- [ ] The header card states crop scope, power and switch time before the harvest order.
- [ ] The harvest report separates header, rotor, cracked-grain and moisture losses.
- [ ] A rock strike costs repair time and money and appears in the ledger.
- [ ] A grounded machine pauses its work orders and resumes them after repair.
- [ ] The work window is revalidated when a queued order runs.
- [ ] The operator's skill is shown on the order and reflected in completion.
- [ ] Fuel, wear and repair post to the ledger.
- [ ] The season view compares settings by crop with the resulting losses.
- [ ] No raw tool name, engine id or JSON appears on the settings panel, header card or harvest report; the machine and header are named as the player knows them.
- [ ] Every lever is bounded, unit-labelled and defaulted to the recommended setting; an out-of-band entry shows its error at the lever and cannot reach Review.
- [ ] The current machine state (condition, fuel, header, operator) sits beside each choice, and the estimate losses are visually distinct from the settled report.
- [ ] The harvest order ends in an in-dialog receipt, and a test names it: changing ground speed changes the previewed rotor loss and cracked grain before booking.

## Core dependencies (out of scope)

- Settings loss, rotor loss, cracked grain, header mismatch and rock outcomes are engine models.
- Machine wear, breakdown, repair quotes, parts delay and downtime are engine authority.
- Work windows, trafficability, dry-down and shatter are engine models.
- The settings schema is engine-owned; the UI must not expose a lever the engine rejects.

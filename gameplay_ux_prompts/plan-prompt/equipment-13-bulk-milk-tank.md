# Bulk milk tank - gameplay UX prompt

> Adapted from `prompts/plan-prompt/equipment-13-bulk-milk-tank.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

You are the guardian of the cold chain. The tank hums, the temperature graph stays flat, and the milk truck arrives before the tank fills. When the cooler fails at midnight, you see it, you act, and you save the load - or you lose it and learn exactly why.

## Goals

- Make the cold chain visible: volume, temperature, headroom, time-to-pickup and quality grade in one glance.
- Teach the thresholds that matter: 3 °C target, 4 °C safe maximum, 9 °C full dump.
- Make cooling failure a dramatic, recoverable event with a countdown rather than a hidden dice roll.
- Show the cost of lost milk as money, not just a log line.
- Keep the tank's condition, service, repair, winter lay-up and resale in the same asset page.
- Every pickup, dump and repair traceable in records.

## Where it appears

- **Guided Farm:** a tank gauge widget on the dairy card; a cooler-failure alert card with countdown; a "Schedule pickup" card when the tank passes a fill threshold; a post-dump loss card.
- **Manual:** the tank in the machinery roster; a pickup scheduling form; a dump form with volume and reason; thermostat calibration; repair and lay-up forms; the dairy storage panel.
- **AI cockpit:** a tank job view showing temperature history, volume, pickup timing, cooler events and the model's decisions, including dumps with their cost.

## Core loop

1. **Notice** - the gauge shows "1,340 / 2,000 L - 3.4 °C - pickup in 2 days" or an amber "Warming: 6.2 °C".
2. **Choose** - schedule a pickup, dump a spoiled load, or call a repair.
3. **Confirm** - the preview shows pickup volume and expected grade, or dump volume and money lost, or repair cost and downtime.
4. **See** - the grade and payment post, the tank empties or cools, and the temperature graph shows the event.
5. **Continue** - adjust the pickup cadence or fix the cooler before the next fill.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Buy / lease tank | Shop > Machinery | New, used or lease; delivery | Cash or lease posts; 14-day lead tracked |
| Schedule pickup | Tank card, plan queue | Pickup date, volume | Truck booked; milk graded and sold on pickup |
| Dump milk | Tank card > Dump | Volume, reason | Milk removed; loss posted; tank warmed to ambient if cooling off |
| Set thermostat | Tank detail > Settings | Target temperature | Persisted target within allowed band |
| Calibrate thermostat | Tank detail > Maintenance | Calibration | Capacity factor restored; cost posts |
| Call repair | Alert card, tank detail | Standard, express, yard | Quote, downtime, cooler restored |
| Winter lay-up | Tank card > Winter | Confirm | Fee posts; tank unavailable until reactivated |
| Sell / auction | Holdings > Tank | Private or auction | Proceeds or receivable |

- Control specificity: the pickup date comes from the truck-availability calendar, volume is defaulted to the current tank contents and bounded by them, and the buyer is a named picker; a dump's volume is bounded by tank contents with reason chips and a required acknowledgement of the money lost.

## Screens and panels

- **Tank asset page:** a big volume gauge with fill marks, a temperature line chart with the 3/4/9 °C bands, headroom, condition ring, hours, service due, cooler status and pickup ETA.
- **Cooler-failure alert:** modal card with "Cooler stopped - milk warming 3 °C per tick" and three buttons: Repair, Dump, Find pickup. Shows the projected dump time.
- **Pickup scheduler:** calendar with truck availability, volume estimate, expected grade band and payment estimate.
- **Dump confirmation:** volume, reason chips (spoiled, wrong cow, contamination), money lost, and a required confirm.
- **Shop compare card:** new / used / lease, 14-day lead, 2,000 L capacity note.
- **Records:** temperature events, pickups, dumps, repairs.

## Feedback and consequences

- **Before commitment:** pickup estimate, dump loss, repair quote and downtime. A dump always shows the money lost and cannot be undone.
- **After commitment:** the ledger posts, the gauge changes, the graph adds the event, and the inbox gets a receipt.
- **Warming is persistent:** a banner stays on the dairy card until the tank is cool again; it does not vanish after one toast.
- **Quality dock:** milk above 4 °C shows a lower expected grade and a warning; reaching 9 °C dumps automatically with a clear notice and a loss line.
- **Full tank:** blocks further milking with "Schedule pickup or dump" as the next step.
- **Condition matters:** a worn tank cools more slowly in the preview; repair restores it.
- **Deal before commitment:** the pickup preview shows volume, expected grade band, estimated payment and pickup date; the dump confirm shows volume and money lost; the repair quote shows cost and downtime - each with the estimate label where it is one.
- **Receipt in the dialog:** a pickup ends on its settlement stage (grade, volume, payment) and a dump on its loss stage (litres, money, reason), each with a next action; both persist until dismissed.

## Progression and unlocks

- Unlocks with the first dairy herd; the first pickup is guided ("Milk is ready - send it").
- Later unlocks: thermostat target, calibration, pickup timing optimization, cooler repair choices, winter lay-up.
- Knowledge cards: "The cold chain in 30 seconds", "What 4 °C costs you", "Never dump without checking the pickup calendar".

## Failure and recovery

- **Cooler failure:** the alert's three actions are always available; if no pickup can come in time, Dump is the honest choice with its cost shown.
- **Milk above 4 °C:** amber warning, not a hard stop; the grade forecast drops.
- **9 °C dump:** automatic with a notice, a loss line, and a "what to do next" link.
- **Missed pickup:** the truck reschedules with a fee if applicable; the tank headroom becomes urgent.
- **Broken cooler / grounded tank:** out-of-service card with ETA and repair.
- **Rejected repair or failed auction:** no state change; next step shown.
- **Retry:** no double-posted pickup payment or duplicate dump.

## Workers and automation

- A "milk room" duty can be assigned to crew: check temperature, schedule pickups, call repairs. The crew panel shows the next check and the last action.
- Automation (if owned) can alert the player and schedule a pickup, but dumping always requires explicit player or policy confirmation. A policy can be "auto-dump only if a pickup is impossible and the load will exceed 9 °C", with every auto-dump logged and reversible only as a lesson.
- The AI cockpit shows the temperature trace, the policy, and each automated decision with its cost.

## Accessibility and comfort

- Keyboard: the alert card traps focus with Repair / Dump / Find pickup in order; Escape returns to the dairy card.
- Temperature bands use labels and hatching as well as color; the current value is always text.
- Reduced motion: the graph updates without animation; the "hum" indicator is static.
- Numbers show L, °C, h and money; the time-to-dump estimate is spelled out ("about 2 ticks").
- Screen-reader labels for the gauge and each chart band.
- Keyboard: the alert card is a real dialog - focus lands on Repair, Tab cycles Repair, Dump, Find pickup, Escape returns to the dairy card, and the dump confirm needs its acknowledgement checked before Dump enables.
- At 360 px the gauge, temperature chart and alert actions stack without horizontal overflow; 44 px targets on the three alert actions; axe clean for serious/critical violations with the alert card open; the temperature value is always text, not only a chart point.

## Player mental model and learnability

- **Prerequisites:** the student knows milk must stay cold, that a tank has a capacity, and that a truck picks milk up.
- **Likely misconception:** cold milk stays cold by itself, or anything below 9 °C is fine. The bands are 3 °C target, 4 °C safe maximum and 9 °C automatic dump, and the grade drops before the dump.
- **First success:** schedule a guided pickup, watch the grade and payment post, and see the tank empty.
- **Teaching order:** the gauge and thresholds, pickup scheduling, the cooler-failure alert, dump as a last resort, then thermostat and calibration.
- **Safe practice:** a dump always previews volume and money lost and needs confirmation, and a rejected repair or failed auction changes nothing.

## Usability risks

- **Ignoring a warming tank until the 9 °C auto-dump** - prevention: a persistent banner, not a one-shot toast, plus a projected dump time; recovery: the alert card offers Repair, Dump or Find pickup.
- **Dumping a load that a pickup could have saved** - prevention: the dump confirmation shows the money lost and the pickup calendar shortcut; recovery: the pickup scheduler is one click away from the alert.
- **Trusting the grade estimate as final** - prevention: the pickup preview shows an expected grade band, labeled as a forecast; recovery: the settlement ticket shows actual grade and payment.
- **Letting the tank fill while milking continues** - prevention: a full tank blocks further milking; recovery: "Schedule pickup or dump" as the next step.
- **A stale temperature reading looking cool** - prevention: the reading carries its age ("3.4 °C, 2 h ago") and a stale one turns the gauge to "unknown", not to a cool value; recovery: the alert card asks for a fresh check or a repair.
- **Dumping without seeing a pickup was impossible** - prevention: the dump confirm shows the next possible pickup date beside the loss, so a dump that a pickup could have saved is visibly a choice; recovery: the pickup scheduler is one click from the confirm.
- **The alert modal trapping the player** - prevention: Escape returns to the dairy card and focus is restored; recovery: the warming banner remains, so closing does not lose the problem.

## Emotional experience and pacing

- **Before:** routine calm, with a glance at temperature and headroom.
- **During:** urgency when the cooler stops - a countdown and a real choice.
- **After:** relief on a saved load; an honest loss and a lesson if it dumped.
- **Peak and ending:** the cooler-failure alert is the peak; the pickup settlement or dump receipt is the ending. Remove the surprise of a silent dump.

## Juice and feedback moments

- **Pickup settles** (level 2): the tank gauge drains and the payment line posts; reduced motion: instant drain; sound: truck pump, opt-in.
- **Cooler failure alert** (level 1): the modal card enters with the projected dump time and three actions; reduced motion: same, no entrance animation; sound: none.
- **Temperature graph event** (level 1): a warm segment is added to the trace; reduced motion: same; sound: none.
- **Dump confirmed** (level 1): the gauge empties and a loss line stamps the record; reduced motion: static; sound: none.

## Open questions

- Is the 4 °C grade penalty steep enough that students learn it before the 9 °C dump, not after?
- Can a pickup realistically arrive faster than the dump countdown, or does the alert need to say when it cannot?
- Is the warming rate per tick understandable without a thermometer explanation?

## Acceptance criteria

- [ ] A student can keep milk saleable for a season without reading JSON or a tool name.
- [ ] The 3/4/9 °C thresholds and their meanings are explained in the UI.
- [ ] A cooler failure produces a visible countdown and at least two valid recovery actions.
- [ ] A dump always previews the lost volume and money and requires confirmation (unless a player-set policy explicitly auto-dumps).
- [ ] A full tank blocks milking and offers pickup/dump.
- [ ] Every pickup, dump and repair appears in the journal and records.
- [ ] Retrying a failed pickup/repair does not double-post money.
- [ ] Tank condition is shown to affect cooling in the preview, not only in a hidden formula.
- [ ] No raw tool name, JSON or buyer id appears on the tank card; the pickup buyer is a named picker.
- [ ] Pickup volume is bounded by tank contents and defaulted to them; the date comes from the availability calendar, not free text.
- [ ] The pickup deal - volume, grade band, payment estimate, date - is visible before booking, with the grade labelled a forecast.
- [ ] A stale temperature reading is shown as unknown, never as a cool value, and a test names that behaviour.
- [ ] Dump previews volume and money lost, shows the next possible pickup, and requires an acknowledgement.
- [ ] At 360 px the gauge, chart and alert actions have no horizontal overflow and axe is clean with the alert open.

## Core dependencies (out of scope)

- The exact warming rate, cooler-capacity math, quality grades, milk prices and dump penalties are engine-owned; the UI surfaces their outcomes.
- Ambient temperature influence must come from the engine; do not draw a weather-driven warming curve the simulation does not use.
- Thermostat calibration exists only if the engine consumes it; otherwise show temperature status as read-only.
- Auction fees, depreciation and repair quotes are engine economics.

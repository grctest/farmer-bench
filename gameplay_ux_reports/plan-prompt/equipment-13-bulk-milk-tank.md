# Bulk milk tank - gameplay UX analysis

> Re-audited 2026-12-18 against the current FarmBench dashboard for `gameplay_ux_prompts/plan-prompt/equipment-13-bulk-milk-tank.md`, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`. Every reference below was relocated this run; older line numbers are retired.

## Verdict

**Partially supported** - the Dairy desk and the herd Milk room already show tank temperature with the engine's own target/safe-max/full-dump marks, the teaching bands, cooler state, dump share, milk holds and the ordered milk sale gate, and cooler service, cool-down, binding a tank and mastitis treatment are real catalog actions. But there is no volume or headroom, no pickup scheduler, no dump confirmation, no temperature history and no cooler-failure recovery flow with a countdown, so the cold-chain guardian loop is only half playable.

## What the prompt asks for

- The cold chain visible in one glance: volume, temperature, headroom, time to pickup and quality grade.
- The thresholds that matter taught plainly: 3 °C target, 4 °C safe maximum, 9 °C full dump.
- Cooling failure as a dramatic, recoverable event with a countdown rather than a hidden dice roll.
- The cost of lost milk shown as money, not a log line.
- Tank condition, service, repair, winter lay-up and resale on one asset page.
- Every pickup, dump and repair traceable in records.
- Guided Farm: a tank gauge widget, a cooler-failure alert card with countdown, a Schedule pickup card at a fill threshold, and a post-dump loss card.
- Manual: the tank in the roster, a pickup form, a dump form with volume and reason, thermostat calibration, repair and lay-up.
- AI cockpit: a tank job view with temperature history, volume, pickup timing, cooler events and decisions, including dumps with their cost.
- Failure recovery for cooler failure, milk above 4 °C, the automatic 9 °C dump, a missed pickup, a broken cooler, rejected repairs and retries without double payment.
- Crew duty and a policy-constrained automation: dumping always needs explicit confirmation unless a player-set policy allows it, and every auto-dump is logged.
- Accessibility: a real alert dialog with focus order, labelled/hatched bands, reduced motion, units, gauge/chart alternatives, 360 px layout, axe-clean alert.
- A pickup deal (volume, grade band, payment estimate, date) before booking, with the grade labelled a forecast, and a settlement or loss receipt after.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Tank gauge with volume, temperature, headroom, pickup ETA | partial | partial | no | Temperature gauge with 0-20 °C display scale (`dairy-desk.tsx:155-176`); thermometer with engine marks (`animals-desk.tsx:1079-1126`); no volume, headroom or pickup ETA (`protocol.ts:3994-4006`) |
| 3/4/9 °C thresholds explained | yes | partial | no | Band labels and teaching text (`dairy-plan.ts:15-80`; `dairy-desk.tsx:167-174`); engine marks rendered (`animals-desk.tsx:1109,1244-1247`) |
| Cooler-failure alert with countdown and Repair/Dump/Find pickup | partial | partial | no | Cooler badge (`dairy-desk.tsx:124-134`); `Emergency cool the tank`, `Service the bulk-tank cooler` and `Check the dairy` actions (`action-catalog.ts:555-594`); no countdown, projected dump time or three-action card |
| Pickup scheduler with truck availability, volume, grade band, payment estimate | no | no | no | Pickup is a scheduled receivable booked by `sell_product` (`lifecycle-verbs.ts:75-84`); the sell action is generic (`action-catalog.ts:692-697`); no calendar or tank pickup form |
| Dump confirmation with volume, reason and money lost | no | no | no | No player dump verb exists (`lifecycle-verbs.ts:86-98`); the engine grades and auto-dumps (`dairy-operations.ts:634-710`) |
| Persistent warming banner until cool | partial | partial | no | Cold-chain block/warn rows in the sale gate (`dairy-plan.ts:458-489`); a badge on the desk, not a persistent banner |
| Full tank blocks milking with pickup/dump next step | partial | partial | no | Engine clamps held units to tank capacity (`livestock-tick.ts:481-517,582-588`); no capacity in the UI and no block message |
| Condition shown to affect cooling before the fact | partial | partial | no | Calibration board (`equipment-desk.tsx:1656-1748`); thermostat lapse is an engine factor (`dairy-operations.ts:578-630`); no cooling preview |
| Tank asset page: condition, hours, service, resale | partial | partial | no | Generic machine detail (`equipment-desk.tsx:1419-1484`); no tank-specific page |
| Records: temperature events, pickups, dumps, repairs | partial | partial | no | Generic journal/inbox; no tank event log or chart |
| AI tank job view | no | no | partial | Generic decision trace (`RunDetail.tsx:668`; `decision-trace-panel.tsx:190-232,335-337`); no tank view |

Legend: yes = the mode exposes the task end to end; partial = an action or readout exists but the information, preview or recovery is incomplete; no = absent from that mode.

## Gaps

- No volume. `BULK_TANK_CAPACITY_L` and the per-herd `tankCapacityL` exist (`dairy-operations.ts:524`; `livestock-tick.ts:481-517`) and the catalog row carries `milk_capacity_l: 2000` (`equipment.json:973-992`), but `ParlourCrewView` publishes only `tankTempC` (`protocol.ts:3994-4006`).
- No headroom and no full-tank block: milking is silently clamped (`livestock-tick.ts:582-588`), so the player never sees the milk that did not fit.
- No pickup scheduler. The prompt's truck calendar does not exist; pickup is a side effect of a product sale (`lifecycle-verbs.ts:75-84`), and no card tells the player a pickup is the next step.
- No dump decision. The engine dumps automatically and grades the share (`dairy-operations.ts:634-710`), while the UI shows only a percentage (`dairy-desk.tsx:178-182`; `animals-desk.tsx:1168-1174`) - never the litres or money lost, even though the engine can price a dumped load (`dairy-operations.ts:1350-1356`).
- No cooler-failure countdown. The failure warms the tank toward ambient (`dairy-operations.ts:187-257`), yet the UI offers no projected dump time and no "find pickup" path; the alert is a badge.
- No temperature history. Only the current value is drawn; the prompt's line chart with bands has no component.
- No grade or payment forecast. `milkGrade` and the settlement multiplier exist (`dairy-operations.ts:750-828,888-975`), but the UI shows only fat/protein from the last test (`animals-desk.tsx:1176-1180`).
- No stale-reading treatment: a missing `tankTempC` says "No bulk-tank temperature reported for this herd." (`dairy-desk.tsx:155-158`) but carries no age, and an old reading still looks cool.
- The tank is farm-wide but drawn per herd, with the same temperature repeated; the desk admits attribution is unavailable (`animals-desk.tsx:1238-1239`).
- No tank asset page, no pickup/dump receipts, no tank records.
- AI cockpit has no tank steps, temperature events or dump costs.
- (new) The teaching bands are deliberately wider than the engine limits - "Cool" up to 4.5 °C and "Warm" up to 10 °C versus the engine's 4 °C safe max and 9 °C full dump (`dairy-plan.ts:9-19`; `dairy-desk.tsx:171-173`). They are honestly labelled guidance, but a tank at 4.4 °C reads "Cool" while the engine is already above its safe maximum, a trust risk the tank card should reconcile.

## Proposed UX

- **Tank card** (Dairy desk): a large volume gauge with fill marks, a temperature line chart carrying the 3/4/9 °C bands, headroom, expected grade band, pickup ETA, condition and cooler status. Three verbs: `Schedule pickup`, `Cool the tank`, `Service cooler`.
- **Cooler-failure alert:** a real dialog - "Cooler stopped - milk warming toward ambient" - with the projected dump time and three ordered actions: `Repair`, `Find pickup`, `Dump`. Escape returns to the dairy card; the warming banner stays.
- **Pickup scheduler:** a calendar with truck availability, volume defaulted to the tank contents and bounded by them, expected grade band labelled a forecast, and a payment estimate. Confirm, then a settlement receipt (grade, volume, payment).
- **Dump confirmation:** volume bounded by contents, reason chips (spoiled, wrong cow, contamination), money lost, the next possible pickup date, and a required acknowledgement before Dump enables.
- **Warming banner:** a fixed slot on the dairy card until the tank is cool again, never a one-shot toast.
- **Full tank:** the milking action is refused with `Schedule pickup or dump` and both actions inline.
- **Tank asset page:** condition, hours, service, cooler capacity, thermostat target, pickup history and a records tab.
- Primary flow: gauge -> play is fine -> warming badge -> alert -> repair or pickup -> settlement or dump receipt.

## Data and server needs

- Project tank capacity, milk volume, headroom, dump litres and dump value into `ParlourCrewView` or a dedicated tank view (`livestock-tick.ts:481-517` already computes capacity; `dairy-operations.ts:634-678` prices the dump share).
- Add pickup scheduling and a player dump action (or a tank-prefilled `sell_product` with the truck calendar); until a dump verb exists, the UI must show the graded auto-dump with its money (`dairy-operations.ts:1350-1356`).
- Publish the temperature trace (recent points) and the reading's age; the engine has the tick history in its events.
- Publish the expected grade band and payment estimate, labelled a forecast, from `milkGrade` and the settlement multiplier (`dairy-operations.ts:750-828,888-975`).
- Publish cooler capacity, thermostat lapse and the projected dump time in the cooler-failure event (`dairy-operations.ts:263-295,578-630`).
- Return the full-tank refusal as a structured next step with the enabling actions.
- For the AI cockpit, tag tank steps in the transcript and expose volume and temperature before/after each decision with dump costs.

## Accessibility

- The alert is a real dialog: focus lands on Repair, Tab cycles Repair, Find pickup, Dump, and Escape returns to the dairy card with focus restored.
- The dump acknowledgement must be checked before Dump enables.
- Temperature is always text, not only a chart point; bands use labels and hatching as well as colour; the gauge and each band have screen-reader labels.
- Reduced motion updates the graph without animation; the hum indicator is static (`global.css:216`).
- Units (L, °C, h, $) are always shown; time-to-dump is spelled out ("about 2 ticks").
- At 360 px the gauge, chart and alert actions stack without horizontal overflow; 44 px targets on the three alert actions; axe clean with the alert open.

## Player mental model and learnability

- **Prerequisites:** the student knows milk must stay cold, that a tank has a capacity, and that a truck picks milk up.
- **Likely misconception:** cold milk stays cold by itself, or anything below 9 °C is fine. The bands are 3 °C target, 4 °C safe maximum and 9 °C automatic dump, and the grade drops before the dump.
- **First success:** schedule a guided pickup, watch the grade and payment post, and see the tank empty.
- **Teaching order:** gauge and thresholds -> pickup scheduling -> the cooler-failure alert -> dump as a last resort -> thermostat and calibration.
- **Safe practice:** a dump always previews volume and money lost and needs confirmation; a rejected repair or failed auction changes nothing.

## Usability risks

- **Ignoring a warming tank until the auto-dump** - prevention: a persistent banner, not a toast, with a projected dump time; recovery: the alert offers Repair, Find pickup or Dump.
- **Dumping a load a pickup could have saved** - prevention: the dump confirm shows the money lost and the next possible pickup beside it; recovery: the pickup scheduler is one click from the confirm.
- **Trusting the grade estimate as final** - prevention: the pickup preview shows an expected grade band labelled a forecast; recovery: the settlement ticket shows the actual grade and payment.
- **Letting the tank fill while milking continues** - prevention: a full tank blocks milking; recovery: "Schedule pickup or dump" as the next step.
- **A stale temperature reading looking cool** - prevention: the reading carries its age and a stale one turns to "unknown", never to a cool value; recovery: the alert asks for a fresh check or a repair.
- **The alert modal trapping the player** - prevention: Escape returns to the dairy card and restores focus; recovery: the warming banner remains, so closing does not lose the problem.

## Emotional experience and pacing

- **Before:** routine calm, with a glance at temperature and headroom.
- **During:** urgency when the cooler stops - a countdown and a real choice.
- **After:** relief on a saved load; an honest loss and a lesson if it dumped.
- **Peak and ending:** the cooler-failure alert is the peak; the pickup settlement or dump receipt is the ending. Remove the surprise of a silent dump.

## Juice and feedback moments

- **Pickup settles** (level 2): the tank gauge drains and the payment line posts; reduced motion: instant drain; sound: truck pump, opt-in.
- **Cooler-failure alert** (level 1): the card enters with the projected dump time and three actions; reduced motion: same, no entrance animation; sound: none.
- **Temperature graph event** (level 1): a warm segment is added to the trace; reduced motion: same; sound: none.
- **Dump confirmed** (level 1): the gauge empties and a loss line stamps the record; reduced motion: static; sound: none.

## Open questions

- Is the 4 °C grade penalty steep enough that students learn it before the 9 °C dump, not after?
- Can a pickup realistically arrive faster than the dump countdown, or does the alert need to say when it cannot?
- Is the warming rate per tick understandable without a thermometer explanation?

## Acceptance criteria

- [ ] A student can keep milk saleable for a season without reading JSON or a tool name.
- [ ] The 3/4/9 °C thresholds and their meanings are explained in the UI, and the teaching bands never contradict the engine gate without a note.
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

# Rain gauge - gameplay UX prompt

> Adapted from `prompts/plan-prompt/sensor-03-rain-gauge.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

"How much rain actually fell on this field?" The player installs a cheap tipping-bucket gauge and gets a local number instead of a farm-wide guess, so scouting and spraying decisions are made per field - while the card honestly says the gauge does not tell you soil moisture or the forecast.

## Goals

- Let the player buy and install a field-bound rain gauge with price, accuracy, focus scope, install hours and lifetime visible.
- Bind one gauge to one real field with a unique id; duplicate or unbound installs fail without taking cash.
- Be explicit about coverage: the gauge sharpens pest, weed and stand scouting reads; it is not a moisture probe and not a weather station.
- Make a reading change at least one real scouting or intervention decision, not just a prompt string.
- Price the installed device honestly in NAV (residual at or below cost), keep it through the year boundary, and post the purchase once.

## Where it appears

- **Guided Farm:** a Field sensors strip on field detail with a rain-gauge chip and recent rainfall; a scouting card that shows "local gauge" versus "farm estimate"; a Shop suggestion before the first scouting visit.
- **Manual:** Shop → Sensors & Information; My sensors; field → Sensors; the scouting form and history; the NAV breakdown.
- **AI cockpit:** the trace shows the model reading the gauge, choosing whether to scout or spray, and citing a field-local rainfall number.

## Core loop

1. **Notice** - scouting suggests a visit, but rainfall is a farm-wide estimate; the card offers a gauge.
2. **Buy** - the gauge card shows price, accuracy, focus chips ("pest, weed, stand scouting"), install hours and lifetime. Purchase posts once.
3. **Install** - pick one field; the gauge gets a unique id.
4. **Read** - the field shows local rainfall and the scouting read shows a gauge-backed band.
5. **Decide** - scout or defer, spray or wait, with the improved read visible in the decision card.
6. **Keep** - the gauge ages, persists, and stays in NAV at its honest residual.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Browse gauge | Shop → Sensors & Information | None | Price, accuracy, focuses, lifetime |
| Buy gauge | Card | Confirmation | Cash posted once |
| Install gauge | My sensors | Field | Bound to one field with a unique id |
| Read rainfall | Field sensors strip | None | Local rainfall with an error band |
| Scout using gauge | Scouting card | Field, focus | Scouting read with gauge-backed band |
| View NAV | Holdings | None | Residual counted once |
| Choose install field | My sensors → Install | Field picker showing any existing gauge and its install day; one field only | Gauge bound once or the duplicate explained |

## Screens and panels

- **Shop card:** name, price, accuracy, focus chips, "field device - one field", install hours, lifetime.
- **Field sensors strip:** gauge chip with last rain amount, days since, and a band; a "field-local" label.
- **Coverage explainer:** a small table - what the gauge covers (pest, weed, stand scouting), what it does not (soil moisture, weather forecast) - with links to the probe and station.
- **Scouting card:** before/after band, "source: rain gauge on this field" or "source: farm estimate", and the action it supports.
- **My sensors:** gauge rows with field, install day, status and lifetime.
- **NAV breakdown:** sensor residual with a "not more than purchase cost" note.

## Feedback and consequences

- **Before buying:** price, the field it will serve, the exact scope, and the NAV note.
- **After buying:** receipt, field chip, and the scouting band narrowing.
- **Warnings:** no field, duplicate gauge on field, insufficient cash, expired gauge.
- **Honesty:** the gauge never shows a moisture or forecast number; if the player asks for those, the UI points to the right device.
- **Deal visible before commitment:** the shop card shows price, scope, install hours and the field it will serve before purchase; the scouting card shows the before/after band and its source before the visit is planned.
- **In-dialog receipt:** the purchase and install keep their receipt on the card - cash, owner hours, field - and the scouting band updates in place with "source: rain gauge on this field", not a toast.

## Progression and unlocks

- Appears with the first scouting visit or first pest/weed alert.
- First task: install a gauge and scout the field it covers.
- Later layers: gauges on multiple fields, comparing local rainfall across the farm, combining with the weather station for farm-wide context.
- Teaching beat: "one instrument answers one question".

## Failure and recovery

- **No field selected:** the picker opens with an explanation.
- **Duplicate gauge:** "This field already has a rain gauge." with the existing one; no cash taken.
- **Insufficient cash:** price and cash shown.
- **Expired gauge:** the scouting band reverts to the farm estimate with a "replace" CTA.
- **Wrong device for moisture:** the card explains the difference and links to the soil probe.
- Every failure leaves cash and sensor state untouched.

## Workers and automation

- Installation consumes owner hours; the crew panel shows the duty.
- Gauge reads feed scouting and spray decisions, which may be automated by controllers; the relevant card shows which read it used.
- In the AI cockpit, the model's scouting call is shown with the rainfall source it cited.

## Accessibility and comfort

- Rainfall is shown in mm with a band and a text label.
- Coverage is a real table, not a colour legend.
- Chips are text + icon + colour.
- Dialogs trap focus; purchase receipts are announced.
- Reduced motion stops the gauge animation.
- **Keyboard and width:** the shop card, the field picker and the coverage table are reachable by Tab in order; Escape closes the install dialog and returns focus to the sensor strip; at 360 px the coverage table reflows to stacked rows without horizontal overflow and every target is 44 px.
- **Axe and names:** the shop and scouting surfaces are axe-clean for serious/critical violations, and the gauge chip's accessible name matches its visible read ("Rain 18 mm ±3, field-local").

## Player mental model and learnability

- **Prerequisites:** the student knows scouting follows rain and that a field is a specific place.
- **Likely misconception:** a rain gauge measures soil moisture or predicts weather. The coverage explainer must say plainly what it does not cover.
- **First success:** install on one field and see the scouting band narrow with "source: rain gauge on this field".
- **Teaching order:** local rainfall, scouting scope, what the gauge is not, then NAV.
- **Safe practice:** it is a cheap device on one field, and the before/after band is visible before the purchase.

## Usability risks

- **Installing on no field** - prevention: the picker opens with an explanation that the gauge needs a home; recovery: choose a field.
- **Installing a duplicate gauge** - prevention: the picker shows the existing gauge; recovery: no cash is taken and the existing one is linked.
- **Asking it for moisture** - prevention: the coverage explainer links to the probe; recovery: a wrong-device message with a link to the right device.
- **Over-trusting one field's rainfall** - prevention: the "field-local" label, not farm-wide; recovery: compare with the weather station.
- **A missing rainfall value read as 0 mm** - prevention: "no rain recorded yet" is distinguished from a real 0, with days since install; recovery: the farm estimate is shown beside it.
- **The gauge's band mistaken for farm-wide accuracy** - prevention: the "field-local" label on every read; recovery: the coverage explainer links to the station.

## Emotional experience and pacing

- **Before:** a small, practical curiosity.
- **During:** quick and local - one field, one number.
- **After:** confidence in a scouting call.
- **Peak and ending:** a scouting decision changing is the peak; the season's NAV line is the ending. Remove the feeling that it is a toy.

## Juice and feedback moments

- **Install** (level 1): the gauge chip snaps onto the field sensors strip; reduced motion: same; sound: none.
- **Rain event** (level 2): the gauge tips and the amount ticks in millimetres; reduced motion: instant number; sound: rain patter, opt-in.
- **Scouting band narrows** (level 1): before and after bands show with the source label; reduced motion: same; sound: none.

## Open questions

- Is a single-field gauge worth its price, or should it be bundled into the tutorial?
- After one purchase, do students understand the difference between the gauge, the probe and the station?
- Should the gauge show days since rain, or only the last amount?

## Acceptance criteria

- [ ] A student can buy, install and use a gauge without reading JSON or a tool name.
- [ ] The gauge's scope is explicit: scouting covered, moisture and forecast not covered.
- [ ] A duplicate or unbound install is refused without taking cash.
- [ ] A reading visibly improves at least one scouting or intervention decision.
- [ ] The purchase posts once, persists through the year boundary, and is counted once in NAV.
- [ ] The gauge never publishes hidden field truth.
- [ ] No raw tool name, JSON or sensor id appears on the shop, field or scouting surface; the device is named "Rain gauge".
- [ ] The install field is a picker that shows any existing gauge; a duplicate or unbound install is refused without cash taken.
- [ ] Rainfall is a number with a band, a unit and a field-local label; a missing value is not 0 mm.
- [ ] The scouting card shows the before/after band and its source before the visit is planned.
- [ ] A test names the scope behaviour: the gauge never renders a moisture or forecast number and points to the probe or station instead.

## Core dependencies (out of scope)

- Hidden rainfall draws, noise multipliers, scouting math and residual valuation are engine-owned. The UI displays the published band and scope.
- Sensor catalog rows are content; the UI reads them.
- Moisture and forecast truth belong to the probe and station; this prompt only points at them.

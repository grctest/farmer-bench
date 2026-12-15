# Soil-moisture probe - gameplay UX prompt

> Adapted from `prompts/plan-prompt/sensor-01-soil-moisture-probe.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

"I bought a probe, stuck it in the field, and now I water when the field actually needs it." The player feels the difference between guessing from the sky and knowing from the soil: the irrigation card gives a millimetre target with an honest error band, and the water that goes out is booked once.

## Goals

- Let the player discover, buy and install a soil-moisture probe on a real field, with price, accuracy, install time and lifetime visible in the Shop.
- Bind one probe to one field with a unique identity; a duplicate or unbound install fails kindly instead of vanishing cash.
- Make the error band honest: the probe's published accuracy shrinks the uncertainty shown to the player, and the UI never pretends the reading is exact.
- Turn the reading into an actionable irrigation target in millimetres that the feasibility check can accept - and explain the gates (no water right, burst pipe, saturated soil).
- Settle zone water and energy once per irrigation run, keep the sensor through the year boundary, and count its residual value in NAV at no more than what was paid.
- Teach that a sensor is a decision tool, not a decoration: if it changes no decision, the card should say so.

## Where it appears

- **Guided Farm:** an Irrigation card on irrigated fields with a moisture gauge, the probe status and a suggested mm target; a "Buy a soil-moisture probe" suggestion when moisture is unknown; a feasibility line under the target.
- **Manual:** Shop → Sensors & Information; My sensors list; field detail → Sensors strip; the irrigation advice panel; the water/energy receipt.
- **AI cockpit:** the trace shows the model reading the probe, choosing a mm target, passing or failing feasibility, and settling the run once.

## Core loop

1. **Notice** - the irrigation card shows "Moisture unknown" or a reading with a band and "No probe installed - advice uses the default band."
2. **Buy** - in the Shop the probe card shows price, accuracy multiplier, install hours and lifetime. Purchase posts the cash once.
3. **Install** - choose one field; the install consumes the shown owner hours and the probe gets a unique id.
4. **Read** - the field card shows moisture with an error band and a confidence word ("moist, ±4%"). The band comes from the published accuracy, never from a hidden draw.
5. **Act** - the advice card proposes "Apply N mm"; feasibility chips show water right, pipe condition and saturation. If a gate fails, the card names it.
6. **Settle** - the run posts water and energy once; the receipt shows the cost and the field moisture updates.
7. **Live with it** - the probe persists across days, its lifetime ticks down, and its residual value stays in NAV.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Browse sensors | Shop → Sensors & Information | None | Catalog cards with price, accuracy, focuses, lifetime |
| Buy probe | Probe card | Confirmation | Cash posted once; probe owned |
| Install probe | My sensors → "Install" | Field | Probe bound to one field; owner hours consumed |
| Read moisture | Field card | None | Moisture with error band and confidence |
| Get irrigation advice | Irrigation card | Crop, growth stage | Millimetre target with feasibility checks |
| Run irrigation | Advice card → "Irrigate" | Confirmation | Water and energy posted once; zone updated |
| View receipt | Ledger | None | Water, energy, cost, NAV effect |
| Remove or reassign | Sensor detail | Confirmation | Only when core allows it; otherwise the option is absent and explained |
| Choose install field | My sensors → Install | Field picker showing any existing probe and its install day; owner hours shown | Probe bound once or the duplicate explained |

## Screens and panels

- **Shop card:** name, illustration icon, price, accuracy ("reduces moisture-read error to 62% of default"), focus chips ("soil moisture"), install hours, lifetime, and "details" for the full description.
- **My sensors:** each installed device with field, install day, age/lifetime, status (active / needs service / expired) and last reading.
- **Field sensors strip:** probe chip with a sparkline of recent moisture and the band around it.
- **Irrigation advice card:** current moisture, target mm, expected soil-moisture after, feasibility chips (water right / pipe / saturated / no probe), and the run button.
- **Feasibility chips:** pass/fail with a reason and the enabling action ("Get water rights", "Repair the pivot").
- **Receipt:** mm applied, water volume, energy kWh, cost, and the moisture delta.

## Feedback and consequences

- **Before buying:** price vs residual NAV note ("the device is worth at most what you pay"), the field you will install it on, install hours and lifetime.
- **Before irrigating:** mm target, band, cost estimate, and the gates.
- **After irrigating:** water and energy receipts, moisture change, and any alert cleared.
- **Warnings:** no field chosen, duplicate probe on the field, insufficient cash, no water right, saturated soil, burst pipe, probe expired.
- **Honesty:** a reading is always shown as a band, never as a false-precision number; the hidden soil moisture is never exposed.
- **Deal visible before commitment:** the shop card shows price, install hours, lifetime and the field's current sensor before purchase; the irrigation advice shows the mm target, the band and the water and energy estimate before the run button is enabled.
- **In-dialog receipt:** the purchase, install and irrigation run keep their receipt on the card - cash posted, owner hours, water mm, kWh and cost - with the sensor strip updated in place, not a toast.

## Progression and unlocks

- Appears when the player first irrigates or owns a pivot.
- First task: buy and install a probe on one field.
- Later layers: probes on several fields, combining with the weather station and rain gauge, and using variable-rate irrigation.
- Teaching beat: "better information changes the amount you apply".

## Failure and recovery

- **No field selected:** the field picker opens and explains that a probe needs a home.
- **Duplicate probe:** "This field already has a soil-moisture probe (installed day X)." with the existing sensor shown; no cash is taken.
- **Not enough cash:** price and current cash are shown; nothing is purchased.
- **Saturated field:** "The field is saturated; irrigation is not needed" with the reading.
- **No water right / burst pipe:** the gate names the problem and the enabling tool.
- **Probe expired:** advice falls back to the default band with a "replace probe" CTA.
- Every failure leaves cash, field and sensor state untouched.

## Workers and automation

- Installation consumes owner hours; the crew panel shows the install duty.
- The irrigation controller automation can act on the advice within its threshold rules; the automation card shows the last run it triggered.
- In the AI cockpit, the model's reading, mm choice and settlement are shown; a run that ignores a failed gate is visibly refused.

## Accessibility and comfort

- Moisture is shown as a number plus band plus a word, never colour alone.
- Millimetres, kWh and dollars carry units and tabular figures.
- The sparkline has a text summary ("moisture fell from 34% to 28% over 6 days").
- Feasibility chips are text + icon + colour.
- Dialogs trap focus; the install receipt is announced.
- Reduced motion disables the gauge animation; the band stays.
- **Keyboard and width:** the shop card, the field picker and the advice buttons are reachable by Tab in order; Escape closes the install dialog with a discard guard and returns focus to the sensor strip; at 360 px the advice chips wrap without horizontal overflow and every target is 44 px.
- **Axe and names:** the shop and irrigation surfaces are axe-clean for serious/critical violations, and the gauge's accessible name includes the band ("Moisture 28%, ±4%, moist").

## Player mental model and learnability

- **Prerequisites:** the student knows irrigation applies water and costs energy.
- **Likely misconception:** the probe gives an exact moisture number. Every reading must pair the number with an error band and a confidence word.
- **First success:** buy, install on one field, and see the irrigation target in millimetres with a tighter band than the default.
- **Teaching order:** buy, install, read the band, act on the mm target, settle the run.
- **Safe practice:** the probe card shows install hours and lifetime before purchase, and the first irrigation previews water and energy cost.

## Usability risks

- **Installing twice on one field** - prevention: the field picker shows any existing sensor; recovery: the duplicate message with the existing probe and no cash taken.
- **Treating a reading as exact** - prevention: number plus band plus word everywhere; recovery: the band stays visible in the advice card.
- **Ignoring a failed feasibility gate** - prevention: gate chips name water right, pipe and saturation; recovery: each chip links to its enabling action.
- **Expecting the probe to be worth its price in NAV** - prevention: "the device is worth at most what you pay"; recovery: the residual line in NAV shows the honest value.
- **A missing reading read as dry** - prevention: "Moisture unknown" with the default band, never 0%; recovery: the buy-a-probe suggestion and the fallback band.
- **An expired probe silently keeping its old band** - prevention: the status chip says expired and the band widens; recovery: a replace CTA from the advice card.

## Emotional experience and pacing

- **Before:** curiosity - buying a tool that turns a guess into a measurement.
- **During:** growing confidence as the band narrows and the mm target appears.
- **After:** satisfaction when the target saves a pass or protects a crop.
- **Peak and ending:** the first decision the probe changes is the peak; the season's water receipt is the ending. Remove false precision.

## Juice and feedback moments

- **Install** (level 2): the probe glyph plants into the field and the moisture sparkline starts; reduced motion: instant chip; sound: soft thunk, opt-in.
- **Reading updates** (level 1): the band narrows and the confidence word changes; reduced motion: same; sound: none.
- **Irrigation settled** (level 2): the receipt posts millimetres, water and kWh; reduced motion: final values; sound: water, opt-in.

## Open questions

- Does a ± band actually change behaviour, or do students anchor on the number?
- How many fields before probes feel like a fleet rather than a single purchase?
- Is "worth at most what you pay" the right way to talk about NAV?

## Acceptance criteria

- [ ] A student can buy, install and read a probe without reading JSON or a tool name.
- [ ] The probe's accuracy is shown as an error band, not false precision.
- [ ] A duplicate install is refused without taking cash.
- [ ] The advice gives a mm target and names every failed feasibility gate.
- [ ] Irrigation water and energy post once and appear in the journal.
- [ ] The probe persists through the year boundary and its residual value is counted in NAV at most once.
- [ ] An expired or missing probe falls back to the default band and says so.
- [ ] No raw tool name, JSON or sensor id appears on the shop, field or advice surface; the device is named "Soil-moisture probe".
- [ ] The install field is a picker that shows any existing probe; a duplicate is refused without cash taken.
- [ ] Moisture is always a number with a band and a word; a missing reading is stated, not zero.
- [ ] The advice card shows the mm target, the gates and the water and energy estimate before the run is enabled.
- [ ] A test names the band behaviour: the displayed band comes from the published accuracy and never from hidden moisture.

## Core dependencies (out of scope)

- Hidden soil moisture, noise draws, the accuracy multipliers, feasibility rules, water rights, pivot condition and settlement are engine-owned. The UI displays what is published.
- Sensor catalog rows (price, accuracy, focuses, lifetime) are content; the UI reads them.
- Whether a sensor can be resold or reassigned is a core capability; the UI exposes it only if it exists.

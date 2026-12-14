# Stale observation - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/observability/09-stale-observation-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine dates every imagery reading, applies the exact expiry boundary, derives confidence from sensor noise and raises stale alerts that name `order_imagery`, but the dashboard has no Field Imagery card, freshness badge, valid-until line, prescription action, imagery confidence meter, sensor picker or map overlay; a flat alert string is the only trace.

## What the prompt asks for

- Every imagery reading shows when it was taken and the day it stops being valid.
- A reading is stale only after its valid-until day - never before and never only on the exact day.
- A stale or unusable reading names the tool that refreshes it or applies its prescription.
- An installed sensor's noise level is reflected in the reading's confidence, not hidden.
- A fresh reading still supports the prescription action it was bought for.
- A field with no reading says so instead of showing an empty chart.
- The Field Imagery card, freshness badge, valid-until line, prescription button, confidence meter and the inbox alert exist on the field drawer.
- A field-map overlay dims fields whose latest reading is stale.
- Manual has the imagery order form with a field picker and revisit band, the prescription form and a sensor picker of installed sensors.
- The AI job view lists each reading with ordered day, valid-until day, freshness, sensor, confidence and the tool named for refresh or application.
- Expiry flips the badge after the valid-until day, fires the alert, and keeps the reading visible as stale.
- A low-confidence reading warns before a prescription is applied and suggests a better sensor.
- Every failed order stays in the journal with its reason.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Ordered day and valid-until day shown | partial | partial | no | `ImageryOrder` stores `orderedYearIndex`, `orderedDay`, `validUntilDay` and `validUntilYearIndex` (`imagery.ts:70-83`); `get_imagery_status` publishes `expiresAt`, `daysToExpiry` and `fresh` (`registry/imagery.ts:88-99`); no imagery card renders them, only generic record fields (`record-page.tsx:19-90`) |
| Stale only after the valid-until day | no | no | no | The engine boundary is `current <= expires` (`info-state.ts:324-332` via `imageryFresh`, `imagery.ts:95-102`), so the badge would flip the day after; no UI shows it |
| Stale reading names the next tool | partial | partial | no | The alert names `order_imagery` (`imagery.ts:364-390`); Manual's `ToolChip` can open it (`evidence-lists.tsx:124-141`); a failed prescription names `order_imagery` too (`imagery.ts:273-280`) but no UI surfaces that reason |
| Sensor noise reaches confidence | partial | partial | no | Confidence is `1 - noiseScale*2` where noise includes `weatherSensorMultiplier` (`imagery.ts:169-197`); the water desk shows generic sensor confidence rows (`water-desk.tsx:1085-1140`, `water-plan.ts:770-800`); nothing ties a sensor to an imagery reading |
| Fresh reading supports its prescription | partial | partial | no | `apply_imagery_prescription` applies per-zone irrigation multipliers for $450 (`imagery.ts:264-330`, `registry/imagery.ts:56-71`); no Guided card offers it and the tool is only reachable through the generic tool form |
| Honest empty state for no reading | no | no | no | No imagery surface exists, so there is neither an empty chart nor an order action |
| Freshness badge | no | no | no | No Fresh / Expiring today / Stale badge anywhere |
| Field-map overlay for stale fields | no | no | no | The map draws fields by acres with no imagery state (`farm-board.tsx:118-330`) |
| Order form with revisit band and sensor picker | no | partial | no | The generic generated tool form can send `fieldId` and `productId`; the revisit band (14/7/7 days, `imagery.ts:24-47`) and installed sensors are not shown |
| Inbox imagery alert | partial | partial | no | The alert is merged into `allAlerts` (`observe-views.ts:4409`) and appears as flat text in the journal tab (`journal-panel.tsx:346-360`) and `AlertList` (`evidence-lists.tsx:143-231`) |
| Dismiss the alert without hiding the reading | no | no | no | No dismiss concept; there is no reading surface to keep |
| Low-confidence warning before applying | no | no | no | The tool applies without a confidence gate (`imagery.ts:264-330`); no UI could warn |
| AI job view of readings | no | no | no | The AI screen has logs and a timeline only (`AIScreen.tsx:806-838`) |

Legend: yes = the mode has a working surface for this; partial = raw data or a generic form exists but not the described experience; no = nothing renders it.

## Gaps

- `src/_astro/src` has no imagery component: no card, badge, meter or overlay; the only mentions are a sensor regex in `water-plan.ts:763` and the merged alert.
- `src/_astro/src/components/game/field-desk.tsx:305-350` is a record browser for fields; it never shows imagery even though `FieldObservation` carries the field id the orders key on.
- The imagery alert is rendered as one string with no valid-until day, confidence or action (`journal-panel.tsx:346-360`).
- There is no sensor picker: `sensorRows` exists (`sensor-plan.ts:69-109`) and the info desk lists sensors (`info-desk.tsx:471-534`), but neither is connected to an imagery order.
- The revisit band is engine data only (`imagery.ts:24-47`); no copy explains how long a scan stays useful.
- The prescription's failure reasons - expired, no management zones, insufficient funds (`imagery.ts:270-285`) - are raw codes in the Manual result and never explained in player language (`language.ts:1-60` has no imagery codes).
- The 12-order cap (`imagery.ts:52`) is invisible; a 13th order fails with `RECORD_CAP_EXCEEDED` and no guidance.
- Confidence is stored per reading but no surface compares it across readings or sensors (`imagery.ts:191-197`).

## Proposed UX

- **Field Imagery card** on the field drawer: crop and field name, a thumbnail placeholder, "Taken day 120 - valid until day 127" with tabular figures, a freshness badge (Fresh / Expiring today / Stale) as icon plus word plus day count, and a confidence meter labelled High / Medium / Low with the sensor's noise in plain words.
- **Prescription panel:** what the reading supports ("irrigation multipliers for 4 zones"), the expected effect, the $450 cost, and an Apply button that is disabled with a plain reason and a refresh shortcut when stale; a low-confidence reading shows a warning and a better-sensor suggestion before applying.
- **Refresh action:** opens the order form with the field preselected, the three products with cost, revisit band ("stays useful 7-14 days") and their noise, and the installed sensors for this field with cost per scan; the preview states cost, expected capture days and the valid-until day the band implies.
- **Expiry behaviour:** after the valid-until day the card stays, turns stale with an amber note, the prescription disables, and the inbox alert appears; dismissing the alert hides it until the next expiry, never the reading.
- **Field-map overlay:** stale fields get a dimmed hatch and a small badge; hovering names the valid-until day.
- **Empty state:** "No imagery for this field. Order a scan to see crop stress and prescriptions." with the order action.
- **Primary flow:** field -> imagery card -> read dates and confidence -> apply or refresh with preview -> new dates appear, the old alert clears, the meter updates.
- **Manual:** a labelled imagery section with field picker, product and revisit band, sensor picker and the prescription action beside the raw tool form.
- **AI cockpit:** job view lists each reading with ordered day, valid-until day, freshness state, sensor, confidence and the named tool.

## Data and server needs

- Expose imagery orders in `TurnContext` - either a `desks.imagery` view or typed records - with `fieldId`, `productId`, ordered day, valid-until day, values, confidence and advice (`imagery.ts:70-83`, `246-262`); today they live only in `FarmState.extendedSystems.imagery` and in tool output.
- Expose the installed-sensor list for a field with its noise contribution so the picker and the confidence explanation are honest (`info-sensors.ts` via `sensor-plan.ts:69-109`).
- Keep the freshness comparison in the engine: the UI must display `fresh`/`daysToExpiry` from `get_imagery_status` rather than recompute the boundary (`info-state.ts:324-332`).
- Carry the revisit band and per-product cost/noise from `IMAGERY_PRODUCTS` (`imagery.ts:24-47`) into the order form's tool view or a desk projection.
- Type the prescription failure reason and its `enablingTool` into the result details so the UI can offer refresh (`imagery.ts:273-280`).
- Add the reading id to the alert data (`imagery.ts:364-390`) so the inbox alert can deep-link to the card.
- The AI job view needs the reading fields in the job event stream, not scraped from logs.

## Accessibility

- The card and its actions are keyboard reachable; the field picker supports typed search.
- Freshness and confidence use icon plus text plus number, never colour alone.
- Dates, day counts and money use tabular figures with units.
- Reduced motion removes the thumbnail cross-fade; the new reading simply appears (`global.css:216-226`).
- "Revisit band" is explained as "how long this scan stays useful" on first use, with a glossary link.
- A disabled prescription states its reason in text next to the button, not only in a tooltip.

## Player mental model and learnability

- **Prerequisites:** the student knows a reading can go out of date and that sensors vary in quality.
- **Likely misconception:** "A scan is good forever." The valid-until line and the stale badge teach that imagery has a short life, and the revisit band explains why.
- **First success:** refreshing an expired scan and applying the prescription it unlocks.
- **Teaching order:** fresh reading -> valid-until date -> stale alert -> refresh -> confidence -> sensor choice.
- **Safe practice:** practice exists only on the Manual session setup (`PlayScreen.tsx:136`, `400`); ordering a scan costs in-game money but never changes the field, so the card can be rehearsed there.

## Usability risks

- **A stale reading is used as if fresh** - prevention: the badge, the valid-until line and the disabled prescription with a reason; recovery: refresh from the card.
- **The stale alert fires too late or too early** - prevention: the valid-until day is always visible and the warning window is labelled; recovery: the alert history shows when it fired and why.
- **Low confidence looks like a precise number** - prevention: the meter is qualitative plus a plain explanation, and the raw value sits behind an inspect control; recovery: inspect the sensor and rescan.
- **Trust risk: a prescription is applied from a noisy reading** - prevention: a warning and a better-sensor suggestion before applying; recovery: the field history shows the outcome.

## Emotional experience and pacing

- **Before:** the slight uncertainty of holding old information.
- **During:** clarity - dates, confidence and one next action.
- **After:** confidence when the reading is fresh; patience when it is not.
- **Peak and ending:** the peak is spotting a stale scan before a wasted spray; the ending is the field drawer with a fresh reading and a clean alert list. Remove the fear of acting on old data.

## Juice and feedback moments

- **Fresh scan arrives** (level 2): the thumbnail settles in and the dates tick to their final values; reduced motion: instant values; sound: soft shutter, opt-in.
- **Stale alert** (level 2): the badge flips with a calm amber note - no flash; reduced motion: static badge; sound: none.
- **Prescription applied** (level 3): the field overlay updates and the reading stamps "used"; reduced motion: static stamp; sound: quiet chime, opt-in.

## Open questions

- How long should imagery stay valid for a student to still remember why they ordered it?
- Should confidence be a word, a number, or both - and is the sensor's noise better shown at order time or on the reading?
- Is a dimmed map overlay enough to notice staleness, or does every field need an inbox alert?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Every reading shows its ordered day and valid-until day.
- [ ] A reading is flagged stale only after its valid-until day, never before and not only on that day.
- [ ] A stale or unusable reading names the refresh or prescription tool and opens it.
- [ ] Sensor noise reaches the reading's confidence for an installed sensor, and the meter explains it in words.
- [ ] A field with no reading shows an order action instead of an empty chart.
- [ ] Applying a prescription from a low-confidence reading warns first and suggests a better sensor.
- [ ] A failed order or prescription stays in the journal with a plain reason.

## Core dependencies (out of scope)

- Validity arithmetic and the comparison boundary are engine-owned.
- Imagery order bands, revisit timing and the alert filter are engine simulation.
- Sensor noise and confidence are engine model outputs.
- The prescription's effect on variable irrigation is engine state.
- If a stale alert never names an enabling tool, that is an engine observation fix, not a UI guess.

## Progress (2026-12-13)

- **Ledger:** **Partially supported** · status `open` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-03-observability-operations-spatial.md`.
- **Delivered since the report** (wave run, per the area plan): notices/domains/capacity/cash-flow/spatial projections, Farm Desk shell, Zone Board with quality, Work Orders desk with coverage receipt, Grid telemetry drawer, Day Clock/sleep dialog, Night desk, spatial evidence card.
- **Still open:**
  - `src/_astro/src` has no imagery component: no card, badge, meter or overlay; the only mentions are a sensor regex in `water-plan.ts:763` and the merged alert.
  - `src/_astro/src/components/game/field-desk.tsx:305-350` is a record browser for fields; it never shows imagery even though `FieldObservation` carries the field id the orders key on.
  - The imagery alert is rendered as one string with no valid-until day, confidence or action (`journal-panel.tsx:346-360`).
  - There is no sensor picker: `sensorRows` exists (`sensor-plan.ts:69-109`) and the info desk lists sensors (`info-desk.tsx:471-534`), but neither is connected to an imagery order.
  - The revisit band is engine data only (`imagery.ts:24-47`); no copy explains how long a scan stays useful.
  - The prescription's failure reasons - expired, no management zones, insufficient funds (`imagery.ts:270-285`) - are raw codes in the Manual result and never explained in player language (`language.ts:1-60` has no imagery codes).
  - The 12-order cap (`imagery.ts:52`) is invisible; a 13th order fails with `RECORD_CAP_EXCEEDED` and no guidance.
  - Confidence is stored per reading but no surface compares it across readings or sensors (`imagery.ts:191-197`).
- **Verification:** 2026-12-13 wave audit (area plan wave status); not spot-checked in source in this pass.

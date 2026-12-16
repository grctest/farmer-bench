# Soil-texture water physics - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/07-soil-texture-water-physics-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The texture badge, the capacity band and an irrigation preview with volume, energy and cost already exist; the infiltration split, the stress-onset line, a right-aware refill default and the recap water balance do not, so the player cannot yet see the soil as a sponge.

<!-- test-run-evidence:start -->
## Test run evidence

> 2026-12-16 · `ux_playwright/specs/environmental-prompts/07-soil-texture-water-physics-farmer.e2e.ts` · 13 expected · 1 unexpected · 0 flaky · 275 s · seed per test, Guided Farm, slot 1

| Test | Outcome | Evidence |
|---|---|---|
| the Guided Farm reads as plain language, with no JSON or tool names | verified | passed end to end; probe annotation: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS |
| an expensive or irreversible action shows a preview before it is confirmed | verified | passed end to end |
| a turn result is visible in the farm journal and can be inspected | verified | passed end to end |
| Each field shows its texture and the water properties derived from it | gap holds | gap: the texture and capacity/wilting point show, but infiltration is parsed and dropped at render and hydraulic conductivity is never read - no mm/h rate appears; the observation publishes all four properties as plain numbers with no evidence flag (TEX-05), and six texture names collapse to three capacity/wilting-point pairs (TEX-04) [assertion: Error: expect(locator).toBeVisible() failed] |
| A rain event shows infiltrated and runoff mm at the texture's rate | gap holds | gap: no rain-event history reaches the client and no surface splits a storm into infiltrated and runoff mm at the texture rate (the engine computes both per event); at the production six-hour window the texture cap almost never binds, so infiltration-excess runoff is effectively inert (TEX-03), and profile drainage ignores texture entirely (TEX-02) [assertion: Error: expect(locator).toBeVisible() failed] |
| The water band marks the stress onset line and the crossing day is attributed | gap holds | gap: the water band is a plain progress element with min and target only - no stress marker, no crossing day, no stage or yield attribution; only sorghum publishes a waterStress index (TEX-06), and water above field capacity is silently discarded after partial drainage, so leaching, ponding and stress read an understated drainage depth (TEX-01) [assertion: Error: expect(locator).toBeVisible() failed] |
| Irrigation previews volume, cost, right and the expected band change | gap holds | gap: the irrigation preview names volume, energy and cost, but the water right appears only in ML and the expected band change is never previewed; the need is also computed on a water budget that loses the undrained excess (TEX-01) [assertion: Error: expect(locator).toBeVisible() failed] |
| The texture's yield effect is reconciled at harvest, not only described | UNEXPECTED FAIL | Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Season recap' }) · Expected: visible · Timeout: 20000ms (artifact: ux_playwright/.campaign/artifacts/chunk-014/environmental-prompts-07-s-93007-harvest-not-only-described-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-014/environmental-prompts-07-s-93007-harvest-not-only-described-/error-context.md) |
| Any property, band or rate the engine does not publish shows an honest unavailable state | gap holds | gap: conductivity is never read, infiltration is dropped, and there is no dedicated empty state for a field with no water events; the published texture-derived numbers carry no evidence flag, so a provisional lookup looks measured (TEX-05) [assertion: Error: expect(locator).toBeVisible() failed] |
| No raw tool name, JSON or field id appears on the texture card or irrigation planner;… | gap holds | gap: the Field desk lists the field as the raw engine id F-001, and there is no texture card or irrigation planner that names it with its texture [assertion: Error: the tool name "get_grid_status" must not appear] |
| Every water figure is mm or mm/h with a unit, the volume is bounded by the water right,… | gap holds | gap: no mm/h rate is rendered, the irrigation depth is a fixed 12 mm default on a 0-100 slider that is not capped by the water right, and it does not default to the gap to field capacity; conductivity is published in mm/h by the observation but never read by the client (stage 1) [assertion: Error: expect(locator).toBeVisible() failed] |
| The planner previews mm, cost, right and band before Confirm, and the receipt repeats… | gap holds | gap: the irrigation preview omits the right remaining in mm and the expected band, so the receipt cannot repeat them either; the band it would project is built on the water budget that discards undrained excess (TEX-01) [assertion: Error: expect(locator).toBeVisible() failed] |
| The stress line is text plus marker, and an unpublished property says so instead of… | gap holds | gap: there is no stress marker with a text label, and a missing conductivity or infiltration is simply absent rather than stated; MetricGauge supports only min and target anchors, and most crops publish no stress-onset value at all (TEX-06) [assertion: Error: expect(locator).toBeVisible() failed] |
| A test names the behaviour: the same storm splits differently on two textures and the… | gap holds | gap: one texture is farmed, no event split is shown, and the band cannot be shown following infiltration rather than rainfall; the infiltration cap almost never binds (TEX-03) and profile drainage is texture-blind (TEX-02), so the two textures would not actually diverge [assertion: Error: expect(locator).toBeVisible() failed] |

- **New truth** - Probe annotation on `the Guided Farm reads as plain language, with no JSON or tool names`: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS
- **New truth** - `The texture's yield effect is reconciled at harvest, not only described` fails before its gap marker: Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Season recap' }) · Expected: visible · Timeout: 20000ms.



### Notes

- The `Season recap` dialog never opened, so the texture-to-harvest reconciliation could not be read.
<!-- test-run-evidence:end -->

## What the prompt asks for

- Read each field's texture and the water properties it implies - field capacity, wilting point, infiltration rate, hydraulic conductivity - before deciding anything.
- A water band gauge between wilting point and field capacity, with the stress-onset line and a refill suggestion marked.
- A rain-event card splitting rainfall into infiltrated and runoff millimetres at the texture's rate, with a plain sentence such as "Clay loam took 6 mm/h; 14 mm ran off."
- A stress-onset card naming the crossing day, the crop stage and the estimated yield effect with its uncertainty label.
- An irrigation planner whose rows carry the band, the need in mm, the water right remaining and the cost per pass, expanding into a preview.
- A preview naming mm, cost, right consumed and the expected band change as an estimate, and a receipt repeating them after the pass.
- Trafficability with the moisture reason, plus warnings for a crossed stress line, runoff above half the rain and a field too wet to work.
- A season-recap water balance: rain in, irrigation in, ET out, drainage out and the yield link.
- An empty state, a teaching order texture -> capacity -> band -> infiltration -> conductivity -> stress -> timing, and an honest unavailable state for any property the engine does not publish.
- Units in mm and mm/h with the texture spelled out, band projections labelled as estimates, a keyboard path and a 360 px layout that keeps the labelled scale.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Texture and derived properties (FC, WP, infiltration, conductivity) | partial | partial | partial | `field-desk.tsx:1219-1256` shows the texture badge, the band and FC/WP; `field-desk.tsx:1157-1163` parses infiltration but never renders it; `observe-views.ts:3665-3681` publishes all four properties |
| Water band with stress line and refill point | partial | no | no | `game-ui.tsx:136-205` supports only `min` and `target` markers, so there is no stress marker or refill chip |
| Rain event split into infiltration and runoff | no | no | no | `soil.ts:537-584` computes both per event, but no observation key carries the event history |
| Stress onset day, stage and yield effect | partial | no | no | `water-plan.ts:786-803` turns the deficit factor into a stress percent; the planner shows it (`water-desk.tsx:1498-1502`) with no stage, day or yield attribution |
| Irrigation planner rows with need, right and cost | partial | partial | partial | `water-plan.ts:1102-1182` sorts rows and carries band/stress/source; `water-desk.tsx:1428-1544` renders them, but the header admits depth and days-left are not published |
| Irrigation preview and receipt with band before -> after | partial | partial | partial | `irrigation-pass-wizard.tsx:320-419` previews volume, energy, cost and a settled receipt; `irrigation-pass-wizard.tsx:242-246` shows the right only in ML |
| Trafficability with the moisture reason | yes | yes | partial | `field-desk.tsx:1222-1230,1295-1299`; `field-stand-card.tsx:353-365`; `crop-plan.ts:99-109` |
| Season-recap water balance | partial | partial | partial | `season-recap.ts:355-415` reports rain and regime; `season-recap.ts:512-527` reports irrigation settlement; ET, drainage and the yield link are absent |
| Warnings: stress line, runoff share, too wet | partial | no | no | Trafficability is warned in `field-desk.tsx:1295-1299`; no stress-crossing or runoff warning exists |
| Empty state and unavailable states | partial | partial | partial | `field-desk.tsx:1232-1255` prints "not published" rows; there is no dedicated empty state for a field with no water events |
| Teaching texture as a mechanism | no | no | no | `glossary.ts:43-57` defines GDD and vernalization only; texture, field capacity, wilting point and conductivity have no handbook entry |
| Estimate labelling | yes | partial | partial | `irrigation-pass-wizard.tsx:400-419` tags volume, energy and cost; `MetricGauge` supports an `estimate` tag (`game-ui.tsx:154-156`) that the band does not use |

Legend: yes = the surface exists and covers the requirement; partial = something is shown but a named part is missing; no = nothing player-facing exists.

## Gaps

- The Field desk is a stack of cards, not tabs: `FieldEnvironmentBoard` (`field-desk.tsx:1197-1326`) is the only texture surface, capped at six fields (`field-desk.tsx:1199,1320-1322`) with no per-field drill-in.
- `infiltrationCapacityMmPerHour` is read into `FieldEnvironmentRow` (`field-desk.tsx:1157-1163`) and dropped at render; `hydraulicConductivityMmPerHour` (`observe-views.ts:3668-3674`) is never read by the frontend at all.
- `MetricGauge` has no stress marker: `min` and `target` are the only anchors (`game-ui.tsx:151-156,197-201`), so the band cannot mark where the crop starts to hurt.
- The irrigation wizard's depth is a fixed 12 mm default on a 0-100 slider (`irrigation-pass-wizard.tsx:121,605-627`); it is not capped by the water right and does not default to the gap between soil water and field capacity.
- The preview shows volume, energy and cost but not the expected band change or the right remaining in mm; the right appears as `leftMl` of `limitMl` (`irrigation-pass-wizard.tsx:242-246,288-316`).
- No rain-event history: the field block publishes only today's capacity and pool, so the infiltration card has nothing to read even though the engine splits each storm (`soil.ts:537-584`).
- The season recap has no water-balance section: weather rows are rain, regional gap, regime and heat dome (`season-recap.ts:355-415`), and the inputs section stops at an irrigation settlement line (`season-recap.ts:512-527`).
- The water band is a one-line `progress` element inside a six-field grid (`field-desk.tsx:1235-1249`); at 360 px the property rows and the scale compete with the trafficability and spray rows in the same card.
- The glossary offers no plain-language bridge from "field capacity" to "full sponge" or from "wilting point" to "the crop can no longer drink" (`glossary.ts:43-57`).

## Proposed UX

- Add a **Soil water** tab to the Field desk, one field at a time, with the field name and texture as its title and three earned panels: Band, Events, Balance.
- **Texture card:** texture name spelled out with a sand-silt-clay ribbon and four property rows - field capacity, wilting point, infiltration, conductivity - each with its unit and a one-line meaning ("holds 140 mm at full", "the crop stops drinking at 42 mm", "rain enters at 26 mm/h", "water moves down at 5 mm/h").
- **Band gauge:** the existing gauge gains a dashed `stress` marker with a text label, a `refill` chip at field capacity, and the available-water figure in mm beside the percent; the value carries "estimate" only when projected from today's ET.
- **Infiltration card:** for the latest rain or irrigation event, a stacked bar of infiltrated versus runoff mm with both labels and the texture rate; when the engine has no event record, say "No event split published yet - the band still shows the net change."
- **Stress-onset card:** the day the band crossed the line, the stage at that day, and the estimated yield effect with a range label; if the engine has no crossing record, say so and show the current distance to the line.
- **Irrigation planner:** rows carry band percent, need in mm (capped by the right and the band gap), right remaining, and cost per pass; the chosen row expands into the preview.
- **Primary flow:** Office -> Fields -> pick a field -> Soil water -> read texture -> read band -> "Irrigate this field" -> depth prefilled to the need -> preview (mm, cost, right left, band 41% -> 79% est.) -> Confirm -> receipt with the same lines and the trafficability the pass leaves.
- **Receipt:** "Irrigated Home 18 mm · $32 · right 96 mm left · band 41% -> 79% (est.). The field stays trafficable."
- **Warnings:** a crossed stress line posts to the Journal as an alert with the field and the mm; runoff above half the rain is a warning on the infiltration card; a field at capacity replaces the Irrigate verb with "At field capacity - irrigation would run off".
- **Season recap:** a water-balance panel per field - rain in, irrigation in, ET out, drainage out, the ending band - and one line linking the ending deficit to the yield factor.
- **Progressive disclosure:** new players see the texture card and band; the infiltration card appears after the first rain event, the planner after the first irrigation, and multi-field comparison once two textures are farmed.

## Data and server needs

- `TurnContext.fields` already carries `soilTexture`, `fieldCapacityMm`, `wiltingPointMm`, `infiltrationCapacityMmPerHour`, `hydraulicConductivityMmPerHour`, `solarMjToday`, `soilWaterMm` and `trafficable` (`observe-views.ts:3665-3681`); type them on the field projection instead of reading them ad hoc.
- Add a bounded rain/irrigation event list per field (day, mm in, infiltrated mm, runoff mm, rate used) projected from the water-event history the engine already computes (`soil.ts:537-584`).
- Add `stressOnsetDay`, `stressOnsetStage` and a band projection with a range from the water-stress engine; expose the water right remaining in mm alongside ML.
- Add season water-balance totals (rain, irrigation, ET, drainage) to the recap input rows; the existing settlement line stays as the money receipt.
- No redaction change is needed: all of these are player-visible farm facts.

## Accessibility

- Keyboard path: Office -> Fields -> field row -> Soil water tab -> texture rows -> band -> Irrigate -> depth -> Confirm; the tab order follows the visual order and Escape returns to the field.
- The band's accessible name includes the value, the capacity, the stress marker and the estimate state, e.g. "soil water 58 of 140 millimetres, stress onset at 60, estimate".
- The stress marker is a dashed line with the word "stress", never colour alone; runoff is named in words beside its fill.
- Units are always mm or mm/h and the texture name is always beside the ribbon; numbers use tabular figures.
- Reduced motion: the rain split animates once and can be skipped; the band snaps to its final value; no sound requirement.
- At 360 px each property row wraps under its name, the band keeps its labelled scale, and the planner rows expand in place with 44 px steppers.

## Player mental model and learnability

- **Prerequisites:** the student knows plants take water from soil and that soils differ.
- **Likely misconception:** that all soil holds water the same way, or that a heavy rain refills every field equally.
- **First success:** predicting which of two fields crosses the stress line first after the same storm, then seeing the band confirm it.
- **Teaching order:** texture name -> field capacity and wilting point -> the band -> infiltration and runoff -> conductivity -> stress onset -> irrigation timing.
- **Safe practice:** Practice mode; irrigation is previewed, the first season's water right is generous, and the band projection is free to change.

## Usability risks

- **Texture read as a label, not a mechanism** - prevention: each property row pairs its value with its consequence in the same card; recovery: the infiltration card ties the mechanism back to one storm.
- **The stress line is missed** - prevention: the band marks it with text and the onset card posts the crossing day; recovery: the recap shows the yield effect with its attribution.
- **Runoff mistaken for infiltration** - prevention: the split bar separates them with labels and mm; recovery: the field history keeps each event.
- **Trust risk: the band and yield effect look exact** - prevention: both carry estimate labels and name their inputs; unavailable properties are stated, not zeroed.
- **A missing conductivity read as perfect drainage** - prevention: "conductivity not published for this texture" keeps the other rows; recovery: the measured event split is the fallback.

## Emotional experience and pacing

- **Before:** curiosity about what the soil is made of.
- **During:** a quiet reasoning loop - read the band, choose the field, set the pass.
- **After:** relief when the band refills, or a useful sting when the stress line was crossed.
- **Peak and ending:** the peak is the first correct irrigation on a droughty texture; the ending is the recap's balance. Remove the sense that water is magic: every millimetre has a path.

## Juice and feedback moments

- **Rain splits across textures** (level 2): the stacked bar fills infiltration first, then runoff, and the rate label ticks up; reduced motion: final bar; sound: soft rain patter, opt-in.
- **Irrigation pass starts** (level 1): the pivot ring shows the planned mm and the right meter decrements; reduced motion: static ring; sound: none.
- **Stress line crossed** (level 2): the marker pulses once and the onset card posts; reduced motion: static marker and card; sound: one low note, opt-in.

## Open questions

- Should the band be the primary number, or should available water in mm lead?
- How much texture chemistry is useful before the card becomes a soil-science lecture?
- Does the stress line teach better as a hard line or as a shaded zone of rising risk?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Each field shows its texture and the water properties derived from it, with an honest unavailable state.
- [ ] A rain event shows infiltrated and runoff mm at the texture's rate.
- [ ] The water band marks the stress-onset line and the crossing day is attributed.
- [ ] Irrigation previews volume, cost, right and the expected band change, and the receipt repeats them.
- [ ] The texture's yield effect is reconciled at harvest, not only described.
- [ ] No raw tool name, JSON or field id appears on the texture card or planner; fields are named with their texture.
- [ ] Every water figure is mm or mm/h with a unit, the volume is bounded by the water right, and the default refills toward field capacity.
- [ ] A test names the behaviour: the same storm splits differently on two textures and the band follows infiltration, not rainfall.

## Core dependencies (out of scope)

- Texture-derived field capacity, wilting point, infiltration and conductivity are engine soil physics; the UI displays them.
- Water stress and its yield response, and the soil-class yield multiplier, remain engine authority.
- Irrigation rights and allocation are engine systems; the UI shows what remains.
- Harvest settlement remains engine authority.

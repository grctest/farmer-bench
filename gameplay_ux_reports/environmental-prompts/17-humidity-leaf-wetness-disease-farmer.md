# Humidity, leaf wetness and disease - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/17-humidity-leaf-wetness-disease-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The Pest desk has a real pressure-versus-threshold meter, scouting and treatment compare, and the greenhouse card shows humidity with a disease factor, but humidity is absent from the Guided weather surface, leaf-wetness hours and infection pressure are projected and unread, and there is no canopy card, pressure band or rainfast treatment preview.

<!-- test-run-evidence:start -->
## Test run evidence

> 2026-12-16 · `ux_playwright/specs/environmental-prompts/17-humidity-leaf-wetness-disease-farmer.e2e.ts` · 12 expected · 3 unexpected · 0 flaky · 84 s · seed per test, Guided Farm, slot 1

| Test | Outcome | Evidence |
|---|---|---|
| the Guided Farm reads as plain language, with no JSON or tool names | verified | passed end to end; probe annotation: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS |
| an expensive or irreversible action shows a preview before it is confirmed | verified | passed end to end |
| a turn result is visible in the farm journal and can be inspected | verified | passed end to end |
| The field card shows humidity, rain and leaf-wetness hours as engine values, not a… | UNEXPECTED FAIL | Error: the weather view publishes relative humidity · expect(received).toBeGreaterThan(expected) · Expected: > 0 · Received: 0 (artifact: ux_playwright/.campaign/artifacts/chunk-016/environmental-prompts-17-h-5db9b-stant-or-a-neutral-default-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-016/environmental-prompts-17-h-5db9b-stant-or-a-neutral-default-/error-context.md) |
| Infection pressure is a labelled estimate with its driver, and scouting is the… | UNEXPECTED FAIL | Error: field status publishes the infection pressure · expect(received).toContain(expected) // indexOf · Expected substring: "infectionPressure" · Received string: "{\"turnId\":\"0b3be288-812e-47a4-af6e-5f2fc1825564\",\"ok\":true,\"code\":\"OK\",\"roundsUsed\":1,\"roundsLeft\":9,\"results\":[{\"ok\":true,\"name\":\"get_field_status\",\"details\":{\"total\":… (artifact: ux_playwright/.campaign/artifacts/chunk-016/environmental-prompts-17-h-8602f-g-is-the-confirmation-path-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-016/environmental-prompts-17-h-8602f-g-is-the-confirmation-path-/error-context.md) |
| A spray previews cost, rainfast interval and expected pressure reduction before commit | gap holds | gap: the spray dialog is the generic action dialog - it previews engine dry-run output but no rainfast interval and no expected pressure reduction, because infection pressure is not modelled on the surface and action-fields.ts has no rainfast or re-entry line; the engine does suppress pressure to 30% for 21 days after a completed fungicide, but none of that is previewed [assertion: Error: the preview should name the rainfast interval] |
| The greenhouse shows its own humidity-driven disease factor and air levers | gap holds | gap: GreenhouseBoard exists but renders only when a covered crop does, and its air levers depend on a greenhouse action in the session list; there is no dedicated air panel previewing a humidity change, and HL-04 shows the greenhouse humidity helpers bypass the regime-aware weather resolver [assertion: Error: expect(locator).toBeVisible() failed] |
| Disease-attributed quality and yield loss appear in the harvest summary | gap holds | gap: attribution accepts disease records in the engine and harvest prices the persisted pressure into quantity, grade and lot price, but the Crop desk summary lists lots and alert text only - no harvest summary attributes quality or yield loss to disease (HL-05 prices a latched pressure) [assertion: Error: expect(locator).toBeVisible() failed] |
| Any value the engine does not publish shows an honest unavailable state | gap holds | gap: wetness has no published field on the Guided surface at all, so no unavailable state can render - the shared NotPublished component is used for other values but never for humidity, wetness or pressure; HL-05 means a latched wet-day pair can even read as fresh, and HL-08 omits humidity from the microclimate readout entirely [assertion: Error: expect(locator).toBeVisible() failed] |
| A scout or spray ends in an in-dialog receipt with the field, wetness hours, the… | UNEXPECTED FAIL | TimeoutError: locator.click: Timeout 20000ms exceeded. (artifact: ux_playwright/.campaign/artifacts/chunk-016/environmental-prompts-17-h-7d2ed--after-and-the-cost-posted-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-016/environmental-prompts-17-h-7d2ed--after-and-the-cost-posted-/error-context.md) |
| The treatment dialog preselects the field, derives acres read-only, and uses a product… | gap holds | gap: the spray dialog is the generic action dialog - no field is preselected with its band, acres are typed rather than derived read-only, and there is no product picker with label rate or rainfast interval and no bounded rate stepper [assertion: Error: expect(locator).toBeVisible() failed] |
| An unavailable scout is a disabled option grouped with its reason, and the default… | gap holds | gap: the scout action has no scout picker, so a busy scout is neither listed grouped with "busy until tomorrow" nor skipped by default [assertion: Error: expect(locator).toBeVisible() failed] |
| Missing wetness hours read "not reported", distinct from 0 hours | gap holds | gap: no wetness-hours value renders at all - the field card has no wetness field, so "not reported" cannot be distinguished from 0 hours and no last-measured day is kept; HL-05 makes it worse because a stale pair survives a dry spell [assertion: Error: expect(locator).toBeVisible() failed] |
| The treatment dialog at 360 px has no horizontal overflow, is axe serious/critical… | gap holds | gap: no treatment dialog and no pressure band exist; the band has no accessible name of its level word plus value ("moderate, 62") [assertion: Error: no serious or critical axe violations] |
| A test names the behaviour: a spray inside the rainfast interval warns and offers the… | gap holds | gap: no spray form knows the rainfast interval, so it never warns about rain inside it nor offers the next label window before commit [assertion: Error: expect(locator).toBeVisible() failed] |

- **New truth** - Probe annotation on `the Guided Farm reads as plain language, with no JSON or tool names`: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS
- **New truth** - `The field card shows humidity, rain and leaf-wetness hours as engine values, not a…` fails before its gap marker: Error: the weather view publishes relative humidity · expect(received).toBeGreaterThan(expected) · Expected: > 0 · Received: 0.
- **New truth** - `Infection pressure is a labelled estimate with its driver, and scouting is the…` fails before its gap marker: Error: field status publishes the infection pressure · expect(received).toContain(expected) // indexOf · Expected substring: "infectionPressure" · Received string: "{\"turnId\":\"0b3be288-812e-47a4-af6e-5f2fc1825564\",\"ok\":true,\"code\":\"OK\",\"roundsUsed\":1,\"roundsLeft\":9,\"results\":[{\"ok\":true,\"name\":\"get_field_status\",\"details\":{\"total\":….
- **New truth** - `A scout or spray ends in an in-dialog receipt with the field, wetness hours, the…` fails before its gap marker: TimeoutError: locator.click: Timeout 20000ms exceeded..



### Notes

- `get_observation` carried no `relativeHumidityPct` value (regex matched 0 occurrences; expected > 0).
- `get_field_status` details carried no `infectionPressure`, only `{"total":1}`.
- `runAction(page)` opened the `Apply lime` dialog, where `Review` stayed disabled because the required `Tons per acre` spinbutton was empty (slider "0"); `review.click()` timed out after 20000ms with "element is not enabled".
<!-- test-run-evidence:end -->

## What the prompt asks for

- Daily humidity and rain on the field card, distinct from a neutral default, so a dry spell and a disease-window week look different.
- Leaf-wetness hours that rise after humid nights and rain and fall on dry, windy days, shown as hours rather than a constant badge.
- Infection pressure as a band on the stand with its driver named (hours, temperature, crop stage).
- Scout, then treat or hold, with cost, window and expected effect previewed.
- Covered crops showing their own humidity-driven disease factor, so the player learns that glass changes the physics.
- Untreated pressure carried into crop quality and yield and reconciled in the harvest summary.
- The spray-versus-hold trade-off in the recap, so a student can argue from a season.
- A 14-day humidity/rain strip, a five-step pressure band, a scout report, a treatment dialog with rainfast interval and re-entry note, and a greenhouse air panel.
- An in-dialog receipt (field, wetness hours, pressure before -> after, cost), a preselected field with read-only acres, a product picker with label rate, and a bounded rate stepper.
- Busy scouts grouped with their reason; missing wetness hours reading "not reported", distinct from 0 hours; a pressure band announced as level word plus value.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Humidity and rain on the field surface | no | partial | no | `relativeHumidityPct` is in the weather payload (`protocol.ts:3184`) and shown on the Manual weather card (`weather-card.tsx:80,104-106`) and the apiary weather tab (`apiary-desk.tsx:598-600`); the Guided weather strip omits it (`weather-strip.tsx:95-141`) |
| Leaf-wetness hours | no | no | no | Published on the stand outlook (`observe-views.ts:3865-3867`) and read by nothing in `src/_astro` |
| Infection pressure with driver | partial | no | no | `infectionPressure` is published (`observe-views.ts:3868-3870`); the alert states a percent and points at `get_spray_stop_status` (`observe-alerts.ts:1365`) |
| Pressure band with window opened date | partial | no | no | The Pest desk shows a pressure/threshold meter for the selected record (`pest-desk.tsx:1650-1686`); no five-step band and no opening date |
| Scout then treat or hold | partial | partial | no | Scout and spray actions (`action-catalog.ts:231-248`); protection compare with spray/release/re-scout (`pest-desk.tsx:1412-1430,1452-1465`); no hold verb |
| Treatment preview with rainfast interval | partial | partial | no | The action dialog previews engine dry-run output (`action-dialog.tsx:443-520`); no rainfast or re-entry line in the fields (`action-fields.ts`) |
| Greenhouse humidity and disease factor | partial | partial | no | `GreenhouseBoard` shows humidity against target and the disease factor with vent/heat mode (`field-desk.tsx:283-420`) |
| Disease loss in the harvest summary | partial | partial | partial | Attribution accepts disease records (`harvest-attribution.ts:8,170-300`); the Crop desk summary lists lots and alert text (`crop-desk.tsx:1426-1505,2148-2182`) |
| Leaf-wetness threshold context | partial | no | no | One line in the Pest decide view (`pest-desk.tsx:1552-1554`) read from the profile (`pest-plan.ts:1207-1240,1303-1315`) |
| Honest unavailable values | partial | partial | no | `NotPublished` is used in the stand card and Greenhouse board (`game-ui.tsx`); wetness has no field at all |

Legend: yes = the surface exists and covers the requirement; partial = something is shown but a named part is missing; no = nothing player-facing exists.

## Gaps

- `leafWetnessHours` and `infectionPressure` are projected (`observe-views.ts:3865-3870`) and no frontend module reads them, while `field-stand-card.tsx` shows pest pressure only (`field-stand-card.tsx:179-190,386`).
- The weather strip never shows humidity although the payload carries it (`protocol.ts:3184`; `weather-strip.tsx:95-141`), so a humid week does not look different from a dry one on the Guided surface.
- No 14-day strip exists; the weather strip has 7 daily cells with temperature, rain and band only (`weather-strip.tsx:37-64`).
- The Pest desk meter is a single record's pressure against its threshold (`pest-desk.tsx:1650-1686`), not a stand-wide infection band with a driver sentence and an opening date.
- There is no scout report surface listing disease found, severity, plants sampled and unreachable blocks; the scout result arrives as an inbox entry.
- The treatment path is the generic action dialog (`action-dialog.tsx:443-520`); no product picker carries a label rate or rainfast interval, and there is no re-entry note in `action-fields.ts`.
- The Greenhouse board shows the disease factor (`field-desk.tsx:396-420`) but the air levers depend on a greenhouse action being present in the session's action list; there is no dedicated air panel with a previewed humidity change.
- No in-dialog receipt with pressure before -> after and cost; the generic receipt stage reports the tool result (`action-dialog.tsx:883-930`).
- The busy-scout case is not modelled in a picker: scouts are not a grouped option list with reasons.
- The harvest summary does not reconcile treated, held and neglected blocks; the recap has no pressure-day tally.

## Proposed UX

- **Canopy wetness card** on the Crop desk field view: a 14-day strip of humidity and rain above a wetness-hours bar; the current hours large (`11 wet h`), the pressure band beside it, and one driver sentence (`11 wet hours at 14 °C after a warm humid night`).
- **Pressure band:** five steps (low, watch, moderate, high, severe) with colour and label, the pressure value, and `window opened Jun 3`; the band's accessible name is `moderate, 62`.
- **Scout report:** rows per field with disease found, severity, plants sampled and a plain note when a block could not be reached; a busy scout is grouped with `busy until tomorrow` and the nearest window offered.
- **Treatment dialog:** the field preselected and shown with its band, acres derived read-only, product picker with label rate and rainfast interval, a bounded rate stepper with its unit, cost, re-entry note, and the expected pressure reduction as a range - never a promised yield. A rain-inside-rainfast warning offers the next label window.
- **Hold is a verb:** it records the decision and keeps the pressure trend visible, so holding is a choice with a consequence rather than an omission.
- **Greenhouse card:** inside humidity, leaf wetness, disease factor and vent/heat levers with the effect previewed; an alert when humidity has been above the threshold for days opens the card.
- **Receipt** inside the dialog: field, wetness hours at the time, pressure band before -> after and the cost posted, with `Do another field` and `Done`.
- **Harvest summary:** quality grade, yield effect and one line for disease-attributed loss connecting the wet week to the money.
- **Empty state:** `No disease pressure this week. Humid nights and rain drive leaf wetness - watch the canopy after the next warm wet spell.` with the scout action.
- **Primary flow:** Crop desk -> field -> Canopy card -> Scout or Treat -> preview -> Confirm -> receipt -> harvest summary -> recap.
- **Progressive disclosure:** humidity and wetness first, then the pressure band, then treatment trade-offs, the greenhouse card at the first covered crop, and multi-field comparison in the recap later.

## Data and server needs

- Surface `relativeHumidityPct` and rain in the Guided weather strip; the payload already has them (`protocol.ts:3184`).
- Read `leafWetnessHours` and `infectionPressure` into the field/canopy projection (`observe-views.ts:3865-3870`) and publish the pressure band, its driver inputs and the window-open date.
- Publish a 14-day humidity, rain and wetness-hours series, not only today's value.
- Publish the scout report as structured rows (disease, severity, plants sampled, confidence, unreachable blocks).
- Publish product label rate, rainfast interval and re-entry interval on the treatment inputs so the dialog is not inventing them.
- Publish the greenhouse humidity, leaf wetness and disease factor with the vent/heat effect deltas.
- Keep the pressure calculation and the greenhouse factor in the engine; the UI displays and never recomputes them.

## Accessibility

- Keyboard path: field card -> canopy card -> scout/treat -> confirm, with focus trapped in the dialog and restored on close.
- Pressure, moisture and disease status are icon plus text, never colour alone; the band names its level.
- Wetness hours, humidity percent, temperature and money use tabular figures with units; estimates are visually distinct from settled values.
- Reduced motion: the wetness bar snaps to its value and the pressure band cross-fades without sliding.
- At 360 px the canopy card, greenhouse card and treatment dialog fit with no horizontal overflow, and band steps and product rows keep 44 px targets.
- Axe serious/critical clean with the treatment dialog open; the pressure band's accessible name is its level word plus value (`moderate, 62`), and the wetness strip is described as hours and humidity in text, not only bar height.
- Plain 8th-grade copy for "leaf wetness", "infection pressure" and "rainfast", with first-use tooltips; sound is opt-in and never the only carrier.

## Player mental model and learnability

- **Prerequisites:** humidity and rain wet the leaves; wet leaves plus warmth let disease infect; a fungicide protects for a while and rain can wash it off.
- **Likely misconception:** "if it rained, the crop is fine"; rain can open a disease window, and the canopy card separates rainfall from wetness hours and shows pressure rising.
- **First success:** scouting a field after a humid night and watching the pressure band move with the report.
- **Teaching order:** humidity -> wetness hours -> pressure band -> scout -> treat -> rainfast -> greenhouse humidity -> harvest reconciliation.
- **Safe practice:** a practice run on a small block; the first scout is free, sprays are previewed and cancelable before the window closes.

## Usability risks

- **Pressure is read as a diagnosis** - prevention: label it an estimate with its inputs and the scout as the confirmation; recovery: the scout report reconciles the band.
- **The spray is treated as a guaranteed save** - prevention: the preview shows cost and an expected reduction range, not a promise; recovery: the harvest summary reconciles treated against untreated.
- **A greenhouse humidity spike is missed while the player is in the field** - prevention: a cross-desk alert naming house, factor and enabling action; recovery: the greenhouse card opens from the alert.
- **A pressure number with no source** - prevention: every number names weather inputs and stand stage, and unavailable values say so; recovery: the driver sentence.
- **A scout option is disabled with no visible reason** - prevention: a busy or off-shift scout stays grouped with `busy until tomorrow` and the default skips them; recovery: the nearest window is offered.
- **A missing wetness value reads as "dry"** - prevention: `not reported` renders distinctly from `0 h`, with the last measured day; recovery: the band's driver names what is unknown.

## Emotional experience and pacing

- **Before:** calm vigilance - the forecast is humid and the player knows something may be brewing.
- **During:** focused attention as the wetness bar climbs, the scout walks and the spray window narrows.
- **After:** either the satisfaction of a treated hot spot or the honest weight of a missed window; both are earned.
- **Peak and ending:** the peak is the scout report landing on a high-pressure day; the ending is the harvest line that attributes quality and loss. Remove panic: no flashing red and no auto-spray.

## Juice and feedback moments

- **Wetness bar climbs overnight** (level 2): the bar fills to the new hours with humidity and rain ticks marked; reduced motion: final bar with the number; sound: soft night insects, opt-in.
- **Scout report lands** (level 2): the report unfolds with a severity stamp and the pressure band steps; reduced motion: static stamp; sound: one paper rustle, opt-in.
- **Spray pass completes** (level 3): the treated block gets a brief protective sheen and the pressure band settles; reduced motion: final band and a 150 ms highlight; sound: one engine pass, opt-in.

## Open questions

- Is a five-step band the right resolution, or does the student need the raw pressure number beside it?
- Should greenhouse humidity share the field pressure model or read as a separate "under glass" factor?
- How early must harvest attribution appear for a student to connect a humid week to a grade drop?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The field card shows humidity, rain and leaf-wetness hours as engine values, not a constant or a neutral default.
- [ ] Infection pressure is a labelled estimate with its driver, and scouting is the confirmation path.
- [ ] A spray previews cost, rainfast interval and expected pressure reduction before commit.
- [ ] The greenhouse shows its own humidity-driven disease factor and air levers.
- [ ] Disease-attributed quality and yield loss appear in the harvest summary.
- [ ] Any value the engine does not publish shows an honest unavailable state.
- [ ] A scout or spray ends in an in-dialog receipt with the field, wetness hours, the pressure band before -> after and the cost posted.
- [ ] The treatment dialog preselects the field, derives acres read-only, and uses a product picker with label rate and rainfast interval plus a bounded rate stepper.
- [ ] An unavailable scout is a disabled option grouped with its reason, and the default skips it.
- [ ] Missing wetness hours read "not reported", distinct from 0 hours.
- [ ] The treatment dialog at 360 px has no horizontal overflow, is axe serious/critical clean, and the pressure band is announced as its level word plus value.
- [ ] A test names the behaviour: a spray inside the rainfast interval warns and offers the next label window before commit.

## Core dependencies (out of scope)

- Daily humidity, rain and leaf-wetness hours are engine weather and pest model outputs; the UI displays them.
- Infection pressure, the greenhouse disease factor and their effect on quality and yield are engine calibration.
- Spray efficacy and rainfast rules are engine authority; the UI shows the window, not its own chemistry.
- Pest advisory and observation alerts come from the engine alert system; the UI presents them with source and time.

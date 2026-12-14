# Greenhouse - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/equipment-38-greenhouse.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - `manage_greenhouse` is a complete agent tool and the field projection already carries climate and disease data, but no greenhouse panel, night line, scout report or release validation exists, and the nested projection is dropped before it reaches the player.

## What the prompt asks for

- Make the greenhouse a place with a climate, a crop, pests and a daily rhythm.
- Teach setpoints and their cost: temperature, humidity, ventilation, irrigation, lighting.
- Make scouting and beneficial releases real actions with visible pest pressure.
- Make disease pressure rise from bad conditions and hit yield/grade.
- Keep protected structures separate from the field seam: structures are assets; climate is a field feature.
- Make cold nights, controller faults, storms and floods recoverable.
- Guided Farm: Greenhouse card on the selected field, chores "Set climate", "Scout", "Release beneficials", pest/disease inbox alerts, journal, and the suggestion "Humidity high - vent tonight".
- Manual: `manage_greenhouse` form with enable/disable, set climate, scout, release; structure repair and sale forms.
- AI cockpit: a trace of setpoints, nightly advance, scouting results, releases and disease outcome.
- Before/after feedback, warnings for high humidity, heat failure, cold-night energy and invalid releases, disease as a concrete grade or quantity number, energy/water ledger lines and structure damage alerts.
- Accessibility: keyboard setpoints and night advance, climate text with units, disease text plus meter, chart summaries, reduced motion, screen-reader labels.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Greenhouse card on the selected field | no | no | no | No greenhouse component; FieldDesk renders generic field records and hint groups (`field-desk.tsx:80-160`) |
| Enable/disable climate as a persisted seam | partial | partial | no | `manage_greenhouse action=enable/disable` (`greenhouse.ts:60-73`) opens the generic action form (`action-dialog.tsx:458-535`) |
| Set bands with safe ranges and energy/water cost preview | partial | partial | no | `action=climate` validates mode, setpoint and target humidity (`greenhouse.ts:89-111`); the form shows no safe range or cost |
| Night line: temperature, RH, disease factor, plain cause | no | no | no | The field projection publishes a nested `greenhouse` object (`observe-views.ts:3099-3119`), but record metrics keep scalars only (`record-context.ts:37-78`; `records.ts:139-155`) |
| Scout report: pest, severity, affected plants, recommended beneficial | partial | partial | no | `action=scout` returns a sticky count (`greenhouse.ts:112-126`); no pest list or report card exists |
| Beneficial release validated against crop and pest | partial | partial | no | The tool rejects `INCOMPATIBLE_BENEFICIAL` (`greenhouse.ts:150-156`); the form's species select has no validity state or reason |
| Field seam visually distinct from a structure asset | no | no | no | Both are generic records; structures appear in the same lists (`storage-desk.tsx:319-361`, `equipment-desk.tsx:668-684`) |
| Cold night, controller fault, storm and flood observable and recoverable | partial | partial | no | `action=service` repairs a fault (`greenhouse.ts:74-88`) and fault data is in `status` (`greenhouse.ts:234-252`); no alert panel or cold-night view |
| Produce to storage gated by capacity | partial | partial | no | Storage structure capacity exists (`storage-desk.tsx:319-361`); no greenhouse hand-off or gating message |
| Journal daily climate and disease lines grouped by field | no | no | no | Generic journal; `language.ts:21-45` has no greenhouse codes |
| AI cockpit replay of a greenhouse week | no | no | no | Decision trace groups tool calls by round only (`decision-trace.ts:166-243`) |

Legend: yes = the mode exposes the task end to end; partial = something exists but the information, preview or recovery is incomplete; no = absent from that mode.

## Gaps

- The data is published and then dropped. `observe-views.ts:3099-3119` emits humidity, mode, setpoint, target humidity, degree hours, sticky count, releases, disease factor and the next tool, but `liveMetricsFor` keeps only top-level scalars (`record-context.ts:37-78`) and the record collector does the same (`records.ts:139-155`), so the greenhouse block never renders.
- No setpoint editor. The climate action takes `mode`, `setpointC` and `targetHumidityPct` (`greenhouse.ts:89-111`), but the form has no safe ranges, no unit labels beyond the raw key, and no energy or water cost preview.
- No night line. The disease factor is computed each night (`greenhouseDiseaseFactorForDay`, `greenhouse.ts:235-242`) and appears nowhere with a cause; the player sees only a generic alert in the inbox.
- No scout report. A sticky count is not a pest name, severity, affected plants or recommended beneficial, so the scouting loop has no readable result.
- No release validity. Incompatibility is discovered only after submit; a valid-species list with greyed invalid choices and a reason is missing.
- The seam and the structure asset are indistinguishable: a field climate record and a greenhouse structure record look like any other record, with no icon, label or grouping.
- No fault or cold-night surface. The controller fault and its service action are buried in a status tool; a cold night shows as a weather alert, not as a greenhouse event with an energy cost.
- The automation card lists controllers generically (`equipment-desk.tsx:1334-1375`) with no greenhouse link.
- No hint or tutorial: `hints.ts:3-32` has no greenhouse entry and `tutorial.ts:70-107` has no greenhouse objective.
- The suggestion engine adds only the generic alert fallback "Handle manage_greenhouse" (`suggestions.ts:288-305`), never "Humidity high - vent tonight".

## Proposed UX

- **Greenhouse panel** on the selected field: a climate header (current temperature, RH, ventilation mode, setpoint, target humidity), a disease-pressure meter, a pest list, and one next-action hint.
- **Setpoint editor**: sliders or steppers for temperature and humidity with the safe range drawn on the track, a mode segmented control (`vent / heat / closed`), and a live cost line ("tonight's energy: $X, water: Y L") before saving.
- **Night line**: "Night 3 - 18 °C, 82% RH, disease factor 0.12 - damping-off pressure low", explicitly labelled as last night's result, not a forecast, grouped under the field.
- **Scout report card**: pest name, severity, affected plants and a recommended beneficial, with a `Release` button.
- **Release panel**: species list with the active crop and pest at the top; invalid species are greyed with a one-line reason ("does not target damping-off"), and the cost and expected pressure drop are shown.
- **Structure card** separate from the seam: a greenhouse icon and `Structure` label for the asset (condition, storm damage, flood exposure, resale), versus a `Climate` label on the field panel; the journal groups climate lines by field and damage lines by structure.
- **Fault banner** with `Service controller` and the drift consequence in plain words.
- **Primary flow:** select a field with a greenhouse -> enable climate -> set bands -> scout -> read the pest card -> release a valid beneficial -> advance the night -> read the climate/disease line -> harvest or repair.
- **Mode labels:** set/scout/release read `Guided Farm · Human`; a controller-run climate reads `Hybrid`; the cockpit replay reads `AI`.

## Data and server needs

- Add a typed `greenhouse` slice to `TurnContext` and `protocol.ts` instead of a nested unknown field: fieldId, mode, setpointC, humidityPct, targetHumidityPct, degreeHours, stickyCount, beneficialReleases, diseaseFactor, fault and nextTool (`observe-views.ts:3099-3119` is the source).
- Project greenhouse alerts with id, code, severity, message and enabling tool (`greenhouseAlerts`, `greenhouse.ts:268`), not just inbox prose.
- Add named preview details to `manage_greenhouse`: climate cost and disease-risk delta (`greenhouse.ts:89-111`), scout pest list (`112-126`), and release validity, cost and expected pressure drop (`127-214`).
- Surface the structure asset's storm/flood/resale fields beside the seam so the two can be labelled differently (`protocol.ts:832-833`).
- Include the controller/automation status in the panel from the existing automation records (`equipment-desk.tsx:1334-1375`).
- Read the night forecast from the existing weather view for the cold-night warning; no new route is needed.

## Accessibility

- Keyboard: setpoint steppers, mode segmented control, scout and release buttons and night advance are all reachable in one tab order with visible focus.
- Climate values always carry units and text: "18 °C", "82% RH", "vent mode".
- Disease pressure is a word plus a meter plus a number, never colour alone.
- Charts have a text summary; the night line is itself the summary.
- Reduced motion: the disease meter jumps to its value and the release chip appears without travel.
- Screen readers get a labelled climate region and a polite announcement after each night advance.

## Player mental model and learnability

- **Prerequisites:** the student knows a crop grows in a field and that a greenhouse changes the climate around it.
- **Likely misconception:** more heat and humidity always help. High humidity drives disease, and a heat failure on a cold night can freeze the crop; the panel pairs each setpoint with the disease meter and energy cost.
- **First success:** enable climate on one field, set the bands, scout once and release one matching beneficial.
- **Teaching order:** enable and set bands -> scout and read pest pressure -> release a valid beneficial -> advance the night -> repair or protect the structure.
- **Safe practice:** a starter greenhouse seam with a tolerant crop survives a first clumsy setpoint.

## Usability risks

- **Setting humidity high for "comfort"** - prevention: the editor shows the safe range and a disease-risk hint beside the value; recovery: the night line shows the disease factor and a `Vent` action.
- **Releasing a beneficial that does not target the pest** - prevention: the release panel checks the active crop and pest and greys invalid species with a reason; recovery: the message names a valid species.
- **Confusing the field seam with the structure asset** - prevention: the panel and structure card use different labels and icons; recovery: the journal groups climate lines by field and damage lines by structure.
- **Trust risk: trusting the night line as a forecast** - prevention: label it as last night's result; recovery: the disease meter shows current pressure against the published factor.

## Emotional experience and pacing

- **Before:** cozy ownership of a small protected farm.
- **During:** attentive daily walks - set, scout, release, advance.
- **After:** pride when disease stays low; a fair lesson when it spikes.
- **Peak and ending:** the first successful beneficial release is the peak; the harvest grade line is the ending. Remove the feeling of an opaque overnight change.

## Juice and feedback moments

- **Night advance** (level 2): the climate line prints and the disease meter moves; reduced motion: the meter jumps to the value; sound: soft rain on glass, opt-in.
- **Beneficial release** (level 2): the species chip flies to the pest row and pressure drops; reduced motion: instant pressure change; sound: none.
- **Cold night** (level 2): the heat indicator strains and the temperature dips below the line; reduced motion: a static dip marker; sound: wind, opt-in.
- **Scout report** (level 1, decision surface): pest name, severity and recommended species in one card; reduced motion: same; sound: none.

## Open questions

- Do students connect humidity setpoints to disease, or does it need a named cause in the night line?
- Which pest should the first scout show so that one beneficial release visibly works?
- Is the seam-versus-structure distinction better taught by journal grouping or by one labelled diagram?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can enable, set, scout, release and advance a night without JSON.
- [ ] Setpoints are range-checked and costed.
- [ ] Disease pressure responds to climate and affects yield/grade.
- [ ] Beneficial releases are validated against crop and pest before submit.
- [ ] The field seam is visually distinct from a protected structure asset.
- [ ] Cold nights, controller faults and storms are observable and recoverable.
- [ ] Produce sent to storage is gated by capacity.

## Core dependencies (out of scope)

- Climate progression, disease math and pest pressure live in the engine.
- A cold-night degree-hour term may not match the published disease factor; the UI must show the value the engine produces.
- Energy and water consumption rules and protected-structure damage are engine-side.
- Beneficial inventory lots and incompatibility codes are engine and catalog facts.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-08-equipment-fleet.md`):
  - No delivered highlight clearly matches this report's surfaces. Area wave delivered: dealer browser/compare, machine identity page, calibration state, structure detail, loader bay, work-order receipt.
- **Still open** (this report's own Gaps):
  - The data is published and then dropped. `observe-views.ts:3099-3119` emits humidity, mode, setpoint, target humidity, degree hours, sticky count, releases, disease factor and the next tool, but `liveMetricsFor` keeps only top-level scalars (`record-context.ts:37-78`) and the record collector does the same (`records.ts:139-155`), so the greenhouse block never renders. - still open
  - No setpoint editor. The climate action takes `mode`, `setpointC` and `targetHumidityPct` (`greenhouse.ts:89-111`), but the form has no safe ranges, no unit labels beyond the raw key, and no energy or water cost preview. - still open
  - No night line. The disease factor is computed each night (`greenhouseDiseaseFactorForDay`, `greenhouse.ts:235-242`) and appears nowhere with a cause; the player sees only a generic alert in the inbox. - still open
  - No scout report. A sticky count is not a pest name, severity, affected plants or recommended beneficial, so the scouting loop has no readable result. - still open
  - No release validity. Incompatibility is discovered only after submit; a valid-species list with greyed invalid choices and a reason is missing. - still open
  - The seam and the structure asset are indistinguishable: a field climate record and a greenhouse structure record look like any other record, with no icon, label or grouping. - still open
  - No fault or cold-night surface. The controller fault and its service action are buried in a status tool; a cold night shows as a weather alert, not as a greenhouse event with an energy cost. - still open
  - The automation card lists controllers generically (`equipment-desk.tsx:1334-1375`) with no greenhouse link. - still open
  - No hint or tutorial: `hints.ts:3-32` has no greenhouse entry and `tutorial.ts:70-107` has no greenhouse objective. - still open
  - The suggestion engine adds only the generic alert fallback "Handle manage_greenhouse" (`suggestions.ts:288-305`), never "Humidity high - vent tonight". - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.

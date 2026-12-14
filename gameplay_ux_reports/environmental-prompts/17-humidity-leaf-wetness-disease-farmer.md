# Humidity, leaf wetness and disease - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/17-humidity-leaf-wetness-disease-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine computes leaf-wetness hours and infection pressure per stand, publishes them on the field observation, drives spray-window and head-rot alerts, and models a greenhouse disease factor, but the dashboard never shows wetness or pressure: the Pest desk lists profile metadata only, humidity appears only on the Manual weather card, and the greenhouse block is unrendered.

## What the prompt asks for

- A canopy signal on the field card: daily humidity and rain, distinct from a neutral default, with leaf-wetness hours.
- A 14-day humidity and rain strip above a wetness-hours bar, with the driver sentence (`11 wet hours at 14 C after a warm humid night`).
- A five-step pressure band with colour and label, the pressure value and the date the window opened.
- A scout report with disease found, severity, plants sampled and a note when a block could not be reached.
- A treatment dialog with product, rate, acres, cost, rainfast interval, re-entry note and expected pressure reduction as an estimate.
- A greenhouse card with inside humidity, leaf wetness, disease factor and vent/heat levers previewed.
- A harvest summary that attributes quality and yield loss to the wet week.
- Warnings for a pressure jump, a closing spray window, greenhouse humidity above threshold and rain inside the rainfast interval.
- Honest trust: pressure is an estimate from weather and stand, not a lab result; unavailable values say so.
- Accessibility: keyboard path, icon plus text bands, tabular units, estimate styling, reduced motion, plain copy with tooltips, and sound always opt-in.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Humidity and rain on the field card | no | partial | no | Today's weather carries `relativeHumidityPct` (`src/farmbench/engine/observe-views.ts:1788-1795`); only the Manual `WeatherCard` prints `humidity N%` (`src/_astro/src/components/play/weather-card.tsx:80,104-108`); `Hud` shows high/low/rain only (`src/_astro/src/components/game/farm-summary.tsx:83-89`) |
| Leaf-wetness hours per stand | no | no | no | Computed from rain, dew gap and humidity (`src/farmbench/engine/pests.ts:777-806`), stored on the stand (`src/farmbench/engine/observe.ts:1126-1135`) and projected (`observe-views.ts:3244-3251`); no `src/_astro` file reads `leafWetnessHours` |
| Infection pressure with driver | no | no | partial | `diseaseInfectionPressure` combines degree-days, wetness, canopy and inoculum (`src/farmbench/engine/pests.ts:872-913`); `get_disease_risk` returns it per field with a treatment band (`src/farmbench/tools/registry/quotes.ts:873-923`); not a curated action |
| Five-step pressure band | no | no | no | The tool publishes only `clear / watch / treat` (`quotes.ts:893-901`); no five-step band or opening date exists in any view |
| Scout report | partial | partial | no | Scout chore (`src/_astro/src/game/action-catalog.ts:116-123`) calls `scout_field` with a provisional threshold (`src/farmbench/tools/registry/field-work.ts:698-704`); results land in the generic inbox/journal, not a report card |
| Treatment dialog with cost and expected reduction | partial | partial | no | Spray chore (`action-catalog.ts:106-114`) opens the generic form; label PHI/REI/buffer rows are read from records (`src/_astro/src/game/input-plan.ts:552-600`); rainfast is a hard engine gate (`src/farmbench/engine/application-constraints.ts:540-543`) but is not previewed as an interval |
| Greenhouse humidity, factor and air levers | no | partial | no | `greenhouse` block with humidity, mode, setpoint and disease factor is projected (`src/farmbench/engine/observe-views.ts:3097-3120`); `manage_greenhouse` is the enabling tool but no frontend reads the block (no `greenhouse` match under `src/_astro/src`) |
| Warnings and cross-desk alerts | partial | partial | partial | Infection alert at 50% (`src/farmbench/engine/observe-alerts.ts:1275-1281`), head-rot alert (`1283-1300`), crop spray window (`1321-1328`), next-day infection forecast (`2018-2076`), greenhouse humidity/fault/pest alerts (`src/farmbench/engine/greenhouse-climate.ts:665-722`); the journal shows a summary line only (`src/_astro/src/components/game/journal-panel.tsx:346-360`) |
| Harvest summary attribution | partial | partial | no | Harvest lots carry quality and yield fields (`src/farmbench/engine/crop-completion-harvest.ts:1184-1188`); `FieldPerformanceCard` attributes from record factors only (`src/_astro/src/game/harvest-attribution.ts:174-311`) |
| Season recap | no | no | no | `buildSeasonRecap` has no disease or weather section (`src/_astro/src/game/season-recap.ts:295-303`) |
| Empty state | no | n/a | n/a | No canopy surface owns one |

Legend: yes = dedicated player-facing surface; partial = reachable through a generic form, list or log; no = absent.

## Gaps

- **Wetness and pressure are dead data.** The stand's `leafWetnessHours` and `infectionPressure` are projected into `context.fields` (`src/farmbench/engine/observe-views.ts:3244-3251`) but no `src/_astro` file reads either key; the field card shows moisture, nutrients and pest hints from raw scalars only.
- **The Pest desk does not know the live pressure.** `pestDeskView` publishes profile metadata (threshold, max yield loss, provisional flag) but not the stand's current pressure (`src/_elysia/app/src/sessions/observation.ts:841-873`); the desk's pressure gauge therefore only works when a selected record happens to carry a `pressure` field (`src/_astro/src/components/game/pest-desk.tsx:120-132,760-800`).
- **No canopy card and no driver sentence.** Humidity, rain and wet hours are never joined into `11 wet hours at 14 C after a warm humid night`, so the mechanism - warm wet leaves - is never taught.
- **The pressure band is three words in a tool nobody opens.** `clear / watch / treat` sits in `get_disease_risk`, not in the game.
- **The scout report is not a report.** Scouting returns a generic tool result; there is no per-field severity, plants sampled or unreachable note.
- **The treatment preview lacks the disease numbers.** Cost, rainfast interval and expected reduction are label-level engine data but the dialog shows only generic form fields.
- **The greenhouse is invisible.** The whole block, its disease factor and its vents are projected and never rendered, even though the humidity alert fires.
- **The harvest line drops the wet week.** Quality/yield effects settle but the summary says nothing about disease.
- **No glossary.** "leaf wetness", "infection pressure" and "rainfast" are absent from `src/_astro/src/game/glossary.ts`.

## Proposed UX

- **Canopy card on the Crop desk field row:** a 14-day strip of small humidity and rain ticks above a wetness-hours bar; the current number large (`Wet hours 11`), the pressure band beside it (`Moderate`), and one driver sentence. Collapsed by default to two lines with `Why this number?` expanding the strip.
- **Pressure band:** five steps (low, watch, moderate, high, severe) with icon plus word, the numeric pressure, the date the window opened, and a tooltip `an estimate from weather and stand - scout to confirm`.
- **Scout report card:** rows per field with `Disease found: yes/no`, severity, plants sampled and `not reached - crew busy, next window tomorrow`.
- **Treatment dialog:** product, rate, acres, `Cost $240`, `Rainfast 4 h - rain expected in 6 h`, `Re-entry 12 h`, and `Expected pressure reduction: moderate (estimate)`, never a promised yield. A `Hold and watch` button records the decision.
- **Greenhouse card** on the Field desk when a covered crop exists: inside humidity, leaf wetness, disease factor, and vent/heat levers with a before/after preview.
- **Harvest summary line:** `Disease: 2 wet weeks before flowering - quality down 1 grade, about $X` linked to the canopy events.
- **Recap row:** treated, held and neglected blocks compared against pressure days.
- **Empty state:** `No disease pressure this week. Humid nights and rain drive leaf wetness - watch the canopy after the next warm wet spell.` with a Scout button.
- **Primary flow:** read the canopy card -> decide scout, hold or treat -> confirm with cost and window -> read the report or receipt -> follow the loss to harvest.

## Data and server needs

- Project `leafWetnessHours`, `infectionPressure` and the pest profile's wetness threshold into `PestDeskView` rather than profile metadata only (`src/_elysia/app/src/sessions/observation.ts:841-873`).
- Curate `get_disease_risk` as a read-only Guided Farm action or publish its per-field rows (`infectionPressure`, `leafWetnessHours`, `treatmentBand`, `enablingTool: scout_field`) in the context (`src/farmbench/tools/registry/quotes.ts:873-923`).
- Add a five-step band and opening date as a server-derived label if the engine can own it; otherwise keep the client mapping explicit and labelled an estimate.
- Surface the greenhouse block through `FieldDeskView` or `CropDeskView` (`src/_elysia/app/src/protocol.ts:964-966`) with `diseaseFactor`, humidity and the enabling tool (`src/farmbench/engine/observe-views.ts:3097-3120`).
- Carry quality/yield loss fields from the harvest lot into the bounded crop desk projection; the record walk caps fields (`src/_elysia/app/src/sessions/records.ts:126-165`).
- Attach `rainfastHours` and the next rain band to the spray preview details (`src/farmbench/engine/application-constraints.ts:211-212,540-543`).
- Keep `redactSeeds` unchanged (`src/_elysia/app/src/sessions/observation.ts:69`): humidity and pressure are not seeds.

## Accessibility

- Keyboard path: field card -> canopy card -> Scout/Treat -> confirm, with focus trapped in the dialog and restored on close.
- Pressure, moisture and disease status are icon plus text, never colour alone; the band names its level.
- Wetness hours, humidity, temperature and money use tabular figures with units; estimates are visually distinct from settled values.
- Reduced motion: the wetness bar snaps to its value and the pressure band cross-fades without sliding.
- Plain 8th-grade copy for "leaf wetness", "infection pressure" and "rainfast", each with a glossary entry and first-use tooltip.
- Sound is opt-in; a scout result or a pressure alert is never conveyed by sound alone.

## Player mental model and learnability

- **Prerequisites:** humidity and rain wet the leaves; wet leaves plus warmth let disease infect; a fungicide protects for a while and rain can wash it off.
- **Likely misconception:** "if it rained, the crop is fine". Rain can open a disease window - the canopy card separates rainfall from wetness hours and shows pressure rising.
- **First success:** scouting after a humid night and watching the pressure band move with the report.
- **Teaching order:** humidity -> wetness hours -> pressure band -> scout -> treat -> rainfast -> greenhouse humidity -> harvest reconciliation.
- **Safe practice:** practice mode on a small block; the first scout is free and sprays are previewed and cancelable before the window closes.

## Usability risks

- **Pressure is read as a diagnosis** - prevention: label it an estimate with its inputs, and the scout as the confirmation; recovery: the scout report reconciles the band.
- **The spray is treated as a guaranteed save** - prevention: the preview shows cost and a reduction range, not a promise; recovery: the harvest summary reconciles treated against untreated.
- **A greenhouse humidity spike is missed while the player is in the field** - prevention: a cross-desk alert naming house, factor and enabling action; recovery: the greenhouse card opens from the alert.
- **Trust risk: a pressure number with no source** - prevention: every number names its weather inputs and stand stage; unavailable values say so.

## Emotional experience and pacing

- **Before:** calm vigilance - the forecast is humid and something may be brewing.
- **During:** focused attention as the wetness bar climbs, the scout walks and the spray window narrows.
- **After:** either the satisfaction of a treated hot spot or the honest weight of a missed window; both should feel earned.
- **Peak and ending:** the peak is the scout report landing on a high-pressure day; the ending is the harvest line that attributes quality and loss. Remove panic: no flashing red, no auto-spray.

## Juice and feedback moments

- **Wetness bar climbs overnight** (level 2): the bar fills to the new hours with humidity and rain ticks marked; reduced motion: final bar with the number; sound: soft night insects, opt-in.
- **Scout report lands** (level 2): the report unfolds with a severity stamp and the pressure band steps; reduced motion: static stamp; sound: one paper rustle, opt-in.
- **Spray pass completes** (level 3, milestone): the treated block gets a brief protective sheen and the pressure band settles; reduced motion: final band and a 150 ms highlight; sound: one engine pass, opt-in.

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

## Core dependencies (out of scope)

- Daily humidity, rain and leaf-wetness hours are engine weather and pest model outputs; the UI displays them.
- Infection pressure, the greenhouse disease factor and their effect on quality and yield are engine calibration.
- Spray efficacy and rainfast rules are engine authority; the UI shows the window, not its own chemistry.
- Pest advisory and observation alerts come from the engine alert system; the UI presents them with source and time.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: open.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-02-weather-water-environment.md`.
- **Delivered since the report:** regime-aware 7-day weather strip; band gauge; field environment board; storage threshold honesty; weather recap. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - **Wetness and pressure are dead data.** The stand's `leafWetnessHours` and `infectionPressure` are projected into `context.fields` (`src/farmbench/engine/observe-views.ts:3244-3251`) but no `src/_astro` file reads either key; the field card shows moisture, nutrients and pest hints from raw scalars only.
  - **The Pest desk does not know the live pressure.** `pestDeskView` publishes profile metadata (threshold, max yield loss, provisional flag) but not the stand's current pressure (`src/_elysia/app/src/sessions/observation.ts:841-873`); the desk's pressure gauge therefore only works when a selected record happens to carry a `pressure` field (`src/_astro/src/components/game/pest-desk.tsx:120-132,760-800`).
  - **No canopy card and no driver sentence.** Humidity, rain and wet hours are never joined into `11 wet hours at 14 C after a warm humid night`, so the mechanism - warm wet leaves - is never taught.
  - **The pressure band is three words in a tool nobody opens.** `clear / watch / treat` sits in `get_disease_risk`, not in the game.
  - **The scout report is not a report.** Scouting returns a generic tool result; there is no per-field severity, plants sampled or unreachable note.
  - **The treatment preview lacks the disease numbers.** Cost, rainfast interval and expected reduction are label-level engine data but the dialog shows only generic form fields.
  - **The greenhouse is invisible.** The whole block, its disease factor and its vents are projected and never rendered, even though the humidity alert fires.
  - **The harvest line drops the wet week.** Quality/yield effects settle but the summary says nothing about disease.
  - **No glossary.** "leaf wetness", "infection pressure" and "rainfast" are absent from `src/_astro/src/game/glossary.ts`.
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.

# Soil-texture water physics - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/07-soil-texture-water-physics-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported on readout, not on understanding. The Field environment board is a real per-field water surface: it publishes `soilTexture`, `fieldCapacityMm`, `wiltingPointMm`, `soilWaterMm`, `infiltrationCapacityMmPerHour`, ponding, drainage retention, season rain and microclimate, and draws the soil water as a `MetricGauge` with wilting point as `min` and field capacity as `target` (`src/_astro/src/components/game/field-desk.tsx:1034-1064,1128-1136,1218-1257`). That covers much of the prompt's "sponge" frame. But there is no texture card with the four properties and their meanings, no infiltration-vs-runoff split, no stress-onset line or crossing day, no irrigation planner with right/cost/band preview, and no recap water balance. The daily flux and band helpers that exist are generic or client-derived (`src/_astro/src/game/water-plan.ts:297-330,899-926`), and plain-language terms such as field capacity, wilting point, conductivity and stress onset are absent from the glossary (`src/_astro/src/game/glossary.ts`, which has GDD/Vernalization/Trafficable only at `:44-79`). A student can read a number but cannot yet predict which of two fields needs water first.

## What the prompt asks for

- Each field's texture and the properties it implies: field capacity, wilting point, infiltration, conductivity.
- A rain event split into infiltrated and runoff mm at the texture's rate.
- An available-water band between wilting point and field capacity with a stress-onset line.
- Texture changing the work window and irrigation need, with actions on both.
- Texture/class effect flowing into harvest and explained in the recap.
- A textured irrigation planner: field rows, need in mm, water right remaining, cost per pass, expanded preview.
- Warnings for stress crossing, runoff above half the rain and a too-wet field.
- Honest unavailable states for unpublished properties, bands and rates.
- Accessibility: band plus labelled scale, dashed stress marker with the word "stress", mm/mm/h units, 360 px reflow, 44 px targets, axe clean.
- Manual soil/irrigation forms and an AI cockpit view of calls and returned values.

## Current UX support

Legend: yes = dedicated labelled surface; partial = reachable via a generic card/chip; no = absent.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Texture name per field | partial | partial | partial | `src/_astro/src/components/game/field-desk.tsx:1155-1157,1220-1222` shows a texture badge beside a monospace id. |
| Field capacity / wilting point | partial | partial | partial | `field-desk.tsx:1131-1136,1252-1257` prints both in mm and uses them as gauge markers. |
| Infiltration rate | partial | partial | partial | `infiltrationCapacityMmPerHour` is projected (`field-desk.tsx:1158-1164`) but never rendered in the board body (`field-desk.tsx:1233-1309`). |
| Hydraulic conductivity | no | no | no | No conductivity key is read anywhere in the frontend. |
| Soil-water band gauge | partial | partial | partial | `MetricGauge` with `min`/`target` (`src/_astro/src/components/common/game-ui.tsx:138-207`; `field-desk.tsx:1236-1250`); no stress-onset marker. |
| Infiltration vs runoff split | no | no | no | `crop-plan.ts:78-90` shows rain 24/48 h only; no split or texture rate is rendered. |
| Stress onset day and yield effect | no | no | no | No stress line, crossing day or yield projection in any view; `droughtBand` is a client heuristic (`src/_astro/src/game/water-plan.ts:899-926`). |
| Irrigation planner with right/cost | partial | partial | partial | `IrrigationPassWizard` uses `water-plan.ts` helpers (`src/_astro/src/components/game/irrigation-pass-wizard.tsx:14-23`); `irrigationEstimate` computes cost from mm/acres (`src/_astro/src/game/water-plan.ts:297-330`); no per-field right-remaining row or band preview. |
| Trafficability reason | partial | partial | partial | `field-desk.tsx:1179-1184,1223-1231,1296-1300`; crop chip "blocked until dry" (`src/_astro/src/game/crop-plan.ts:101-111`). |
| Texture effect at harvest | no | no | no | `attributeLosses` sums loss percentages (`src/_astro/src/game/harvest-attribution.ts:239-289`); `inputRows` reports amendments with factors but says the share of yield change is not published (`src/_astro/src/game/season-recap.ts:503-544`). |
| Water-balance recap | partial | partial | partial | `season-recap.ts:393-427` is farm-level rain/gap; `inputRows` lists settled irrigation per field (`:546-559`) but no infiltration/ET/drainage balance. |
| Unavailable property handling | partial | partial | partial | `NotPublished` exists (`src/_astro/src/components/common/game-ui.tsx:209-219`) and the board says "Soil water not published." (`field-desk.tsx:1233-1235`), but conductivity/stress have no row to mark. |
| Units and named fields | partial | partial | partial | mm/mm/h used where values appear; field ids are monospace (`field-desk.tsx:1219`). |
| 360 px / 44 px / axe | partial | n/a | n/a | `md:grid-cols-2` wraps (`field-desk.tsx:1211`); buttons 24-36 px (`src/_astro/src/components/ui/button.tsx:21-31`). |

## Gaps

- **Texture is a badge, not a mechanism.** The board shows the class name (`field-desk.tsx:1220-1222`) but none of the four derived properties sits beside it with a consequence; the one-line meanings the prompt asks for do not exist.
- **Infiltration is projected but hidden.** `infiltrationCapacityMmPerHour` is read at `field-desk.tsx:1158-1164` and never used in the render block (`:1233-1309`).
- **No rain split.** `fieldStress` shows total rain and a crust chip (`src/_astro/src/game/crop-plan.ts:78-99`), not infiltrated vs runoff at the texture's rate.
- **No stress line.** `MetricGauge` can draw `min` and `target` markers (`src/_astro/src/components/common/game-ui.tsx:169-203`) but has no arbitrary threshold marker, so a stress-onset line cannot be drawn from published data.
- **The irrigation estimate is client-derived.** `irrigationEstimate` multiplies mm × acres × litres-per-acre and kwh × price (`src/_astro/src/game/water-plan.ts:297-330`); the prompt requires an engine-bounded right and a labelled band estimate, neither of which is published to this helper.
- **Drought severity is a heuristic.** `droughtBand` matches keys like `/pct.?of.?normal/` and clamps them into a tone (`src/_astro/src/game/water-plan.ts:899-926`); it is not a published water balance.
- **Harvest story is severed.** Amendments report factors with an explicit non-public share (`src/_astro/src/game/season-recap.ts:541-543`); no texture/class effect reaches the harvest card by field.
- **Missing plain language.** The glossary has no field capacity, wilting point, infiltration, conductivity, texture or stress-onset entry (`src/_astro/src/game/glossary.ts:44-79,73-79`).

## Proposed UX

- **Soil water tab on the Field desk, built from the environment board.** Keep one field block per card; add a `Texture` row that spells out the class beside the ribbon and four labelled rows — field capacity (full sponge), wilting point (crop can no longer drink), infiltration (mm/h), conductivity (how fast water moves down) — each with unit and one-line meaning. Show `conductivity not published for this texture` when absent.
- **Water-band gauge with a stress marker.** Extend `MetricGauge` with a third `threshold` marker named from an engine-published stress-onset value; `aria-valuetext` becomes `soil water 32 mm of 80 mm, wilting 15 mm, field capacity 70 mm, stress onset at 35 percent`. Never a client-chosen cutoff.
- **Infiltration event card.** A stacked bar: rain mm split into infiltrated and runoff, plus `Clay loam took 6 mm/h; 14 mm ran off.` Sorted field history keeps each rain event so runoff is not mistaken for infiltration.
- **Irrigation planner as a table on the Water desk.** Field rows with band, need in mm, water right remaining and cost per pass; expand a row into a preview naming mm, cost, right consumed and expected band labelled *estimate* with its range. Volume is capped by the right and the band gap, defaulting to a refill toward field capacity.
- **Stress onset card** with the crossing day, crop stage and estimated yield effect with uncertainty, linked to the glossary.
- **Season water balance** in the recap: rain in, irrigation in, ET out, drainage out and the yield link per field, replacing the farm-max rain line (`src/_astro/src/game/season-recap.ts:393-427`).
- **Empty state:** `No water events yet. Rain and irrigation will fill the band.` linking to the field.
- **Primary flow:** Field desk → Soil water → read texture rows → read band and stress line → open an infiltration event → plan irrigation → preview → confirm → read receipt → review balance.
- **Reused building blocks and mode treatment:** the Field environment board for the texture/band, `MetricGauge` for the water band and its new stress marker, the Water desk irrigation planner with schema-driven field pickers, `NotPublished` for an unpublished conductivity, the plan queue and crew panel for the irrigation work order, the journal/inbox for the posted line, Records for rain-event history and the season recap for the water balance. Guided Farm gets the reasoning loop at level 2; Manual exposes field-status and soil-report forms plus the irrigation work order at level 1; the AI cockpit shows soil, water and irrigation calls with returned values and rejected codes in its log (`src/_astro/src/components/ai/live-output.tsx:71-99`) at level 0-1. Suggestions may flag a stress crossing but never spend the water right.

## Data and server needs

- Publish the four texture-derived properties with units and a `published` flag into the field observation (`src/_astro/src/game/field-desk.tsx:1155-1164` already reads two of them; `src/_elysia/app/src/sessions/observation.ts:17-77` assembles it).
- Publish a stress-onset threshold and crossing day, plus an estimated yield effect with uncertainty. Add `threshold` support to `MetricGauge` (`src/_astro/src/components/common/game-ui.tsx:138-207`).
- Publish an infiltration event with rain mm, infiltrated mm, runoff mm and the rate that split them; do not derive the split in the client.
- Publish a per-field water right remaining and an engine cost quote; retire the client `irrigationEstimate` as a source of truth (`src/_astro/src/game/water-plan.ts:297-330`) and the `droughtBand` heuristic (`:899-926`).
- Add a water-balance view to the recap (`src/_astro/src/game/season-recap.ts:393-452`) with per-field lot links so texture effects can be attributed at harvest.
- Keep seed redaction (`src/_elysia/app/src/sessions/preview-details.ts:8,30`); publish display names for fields.

## Accessibility

- Keyboard path: Field desk → Soil water → texture row → band → planner → confirm; dialog focus/trap behaviour is in `src/_astro/src/components/game/action-dialog.tsx:282-285` and `src/_astro/src/hooks/use-focus-trap.ts:54-57`.
- Band uses a fill plus a labelled scale; stress line is a dashed marker with the word "stress", not colour alone; runoff named in words beside its colour.
- Water figures mm, rates mm/h, tabular figures; texture name always spelled out beside the ribbon.
- Reduced motion: gauge snaps to final values; rain split animates once and can be skipped (`src/_astro/src/styles/global.css:216-218,263-264`).
- 360 px: property rows wrap under names, band keeps its scale, planner rows expand in place, 44 px steppers — current buttons are 24-36 px (`src/_astro/src/components/ui/button.tsx:21-31`).
- Axe serious/critical clean with the planner open; extend `aria-valuetext` for the new threshold marker.
- Add glossary entries for field capacity, wilting point, infiltration, conductivity, texture and stress onset.

## Player mental model and learnability

- **Prerequisites:** plants take water from soil and soils differ.
- **Likely misconception:** all soil holds water the same way, or a heavy rain refills every field equally. The infiltration card shows one storm splitting differently on two textures.
- **First success:** predicting which of two fields crosses the stress line first and seeing the gauge confirm it.
- **Teaching order:** texture name → capacity/wilting → band → infiltration/runoff → conductivity → stress → irrigation timing.
- **Safe practice:** Practice mode; irrigation previewed and the first season's right generous.

## Usability risks

- **Texture treated as a label** - prevention: each row shows value and consequence in one card; recovery: the infiltration card ties the mechanism back to a storm. Today the board shows only a badge (`field-desk.tsx:1220-1222`).
- **The stress line missed** - prevention: mark it and post the crossing day; recovery: recap shows attributed yield effect. No threshold exists today.
- **Runoff mistaken for infiltration** - prevention: separated, labelled split bar; recovery: field history keeps each event.
- **Trust risk: band and yield look exact** - prevention: both carry an estimate tag and inputs; recovery: the gauge settles on the real value at the next day tick. `MetricGauge` already supports an `estimate` flag (`src/_astro/src/components/common/game-ui.tsx:180-187`).
- **Missing conductivity read as perfect drainage** - prevention: "conductivity not published for this texture" keeps the other properties; recovery: the measured split is the fallback.
- **The post-irrigation band dressed as settled** - prevention: "estimate" tag and inputs; recovery: the real value at the next day tick.

## Emotional experience and pacing

- **Before:** curiosity about what the soil is made of.
- **During:** a quiet, satisfying reasoning loop — read band, choose field, set pass.
- **After:** relief when the band refills, or a useful sting when stress was crossed.
- **Peak and ending:** the first correct irrigation decision on a droughty texture; the ending is the water balance. Remove the sense that water is magic: every mm has a path.

## Juice and feedback moments

- **Rain splits across textures** (level 2): the stacked bar fills infiltration then runoff and the rate label ticks; reduced motion: final bar; sound: soft rain patter, opt-in.
- **Irrigation pass starts** (level 1): the pivot ring shows planned mm and the right meter decrements; reduced motion: static ring; sound: none.
- **Stress line crossed** (level 2): the marker pulses once and the card posts with stage; reduced motion: static; sound: one low note, opt-in.
- Keep the band-reading surface at level 1 (`src/_astro/src/game/juice.ts:4-16`); no motion while the planner is open.

## Open questions

- Should the band be the primary number, or available water in mm?
- How much texture chemistry is useful before the card becomes a soil-science lecture?
- Does the stress line teach better as a hard line or a shaded risk zone?
- Can a stress marker be honest before the engine publishes an onset threshold?

## Acceptance criteria

- [ ] A student completes the core task without JSON or a tool name.
- [ ] Every expensive action has a preview and confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Each field shows texture and derived water properties with units.
- [ ] A rain event shows infiltrated and runoff mm at the texture's rate.
- [ ] The band marks stress onset and the crossing day is attributed.
- [ ] Irrigation previews volume, cost, right and expected band.
- [ ] Texture effect is reconciled at harvest, not only described.
- [ ] Unpublished property/band/rate shows an unavailable state.
- [ ] No raw tool name, JSON or field id appears; fields are named with texture.
- [ ] Water figures are mm/mm/h, volume bounded by the right, default refills toward capacity.
- [ ] At 360 px rows wrap with no overflow, controls are 44 px and axe is serious/critical clean.
- [ ] A test names the behaviour: the same storm splits differently on two textures and the band follows infiltration.

## Core dependencies (out of scope)

- Texture-derived field capacity, wilting point, infiltration and hydraulic conductivity are engine soil physics; the UI displays them.
- Water stress, yield response and the soil-class yield multiplier remain engine authority.
- Irrigation rights and allocation are engine systems; the UI shows what remains.
- Harvest settlement remains engine authority.
- `irrigationEstimate` and `droughtBand` are client helpers (`src/_astro/src/game/water-plan.ts:297-330,899-926`) and must not be used to fabricate a physics value the engine did not publish.

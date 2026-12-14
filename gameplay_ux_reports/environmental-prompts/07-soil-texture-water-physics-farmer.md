# Soil texture and water physics - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/07-soil-texture-water-physics-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the field observation already publishes texture, field capacity, wilting point, infiltration and conductivity, and the Irrigation pass wizard previews depth, volume, energy, cost and water right, but the dashboard has no texture card, water-band gauge, infiltration split, stress-onset card or water-balance recap, so the sponge metaphor never reaches the player.

## What the prompt asks for

- Read each field's texture and the water properties it implies: field capacity, wilting point, infiltration and conductivity, each with its unit and a one-line meaning.
- Watch a rain event split into infiltrated and runoff mm at the texture's rate, with the split labelled.
- See available water as a band between wilting point and field capacity, with the stress-onset line marked and the refill point suggested.
- Time decisions from texture: the work window (trafficability) and the irrigation need, both actionable.
- Preview an irrigation pass with mm, cost, water right consumed and the expected band change, labelled as an estimate with a range where the engine has one.
- Settle the yield: the texture and class effect flows into the harvest result and the recap explains it in a water balance (rain in, irrigation in, ET out, drainage out).
- Teach the difference so the student can predict which of two fields crosses the stress line first after the same rain.
- Provide a Field desk Soil water tab (texture card, band gauge, Infiltration event card, Stress onset card, irrigation suggestion chip), a Water desk planner and a recap water-balance panel.
- Keep Manual field-status and soil-report forms plus irrigation work orders usable, with field pickers and texture shown as a named class.
- In the AI cockpit, show soil, water and irrigation calls, the values returned, and any rejected call with its code.
- Never hide the runoff share, the stress-onset day, or that a band projection is an estimate.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Texture and derived water properties | partial | partial | no | `soilTexture`, `fieldCapacityMm`, `wiltingPointMm`, `hydraulicConductivityMmPerHour`, `infiltrationCapacityMmPerHour` are published per field (`src/farmbench/engine/observe-views.ts:3044-3060`; typed at `src/farmbench/engine/observe.ts:1193-1197`); no frontend module reads any of them (zero matches under `src/_astro/src`), and the Field desk only prints whatever scalar keys survive its 10-hint cap (`src/_astro/src/components/game/field-desk.tsx:83-86,131,216-227`) |
| Water band between wilting point and field capacity | partial | partial | no | `soilWaterMm` is chipped beside an optional `low`/`high` word derived from `wiltingPointMm`/`fieldCapacityMm` (`src/_astro/src/game/crop-plan.ts:39-62,133-147`); the Water desk table shows raw `soilWaterMm` with Kc, stress and stage weight (`src/_astro/src/components/game/water-desk.tsx:1014-1081`); no gauge, no fill band |
| Stress-onset line and crossing day | no | no | no | `waterStressKyStage`, `waterStressKy`, `etDeficitMm` are published (`src/farmbench/engine/observe-views.ts:3262-3288`) and the `crop:water_stress` alert fires below factor 0.85 (`src/farmbench/engine/observe-alerts.ts:1492-1512`), but no card marks a line or attributes the crossing day |
| Rain event split into infiltration and runoff | no | no | no | Rain is only a 24h/48h total chip (`src/_astro/src/game/crop-plan.ts:76-88`; `field-desk.tsx:184-191`); ponding is shown (`observe-views.ts:2928-2938`); the per-event split is computed in the soil update (`src/farmbench/engine/soil.ts:537,580-584`) but not retained on the observation |
| Irrigation preview with volume, cost, right and expected band | partial | partial | no | `IrrigationPassWizard` shows the budget gauge, depth, acres, estimated litres/kWh/cost, water right and trafficability (`src/_astro/src/components/game/irrigation-pass-wizard.tsx:243-349,423-520`); the expected band change and a field-capacity runoff bypass are absent |
| Trafficability with a moisture reason | partial | partial | no | `trafficabilityReason` is published (`observe-views.ts:2939`) and shown as a danger chip (`src/_astro/src/game/crop-plan.ts:99-109`; `field-desk.tsx:172-182`); no next-dry estimate |
| Harvest yield reconciliation | no | no | no | The engine publishes a settlement-derived explain block with soil-grading and shatter limiters (`observe-views.ts:2546-2617`; `observe.ts:850-862`) and no UI reads `explain`; the Field performance card attributes only pest/alert records (`src/_astro/src/game/harvest-attribution.ts:8-9,241-291`; `crop-desk.tsx:569-733`) |
| Season water balance | no | no | no | The recap has summary, money, score and decisions only (`src/_astro/src/game/season-recap.ts:295-303`; `components/game/season-recap.tsx:86-152`) |
| Empty state | no | no | no | No soil-water surface owns one; the Field desk falls back to "No live values reported for this record" (`field-desk.tsx:380-383`) |

Legend: yes = a dedicated, labeled player-facing surface; partial = the value is reachable only through a generic list, form or log; no = absent.

## Gaps

- **No Soil water tab.** `FieldDesk` is a records list plus a details card and a quick-action row (`src/_astro/src/components/game/field-desk.tsx:231-430`); the only water surface is the separate Water desk (`src/_astro/src/components/game/water-desk.tsx:435`), so per-field texture and band have no home.
- **Texture is a bare string.** Even when `soilTexture` appears in the generic list it reads `SoilTexture Loam` with no sand-silt-clay ribbon and no consequence beside the value (`field-desk.tsx:56-78`).
- **The band has no visual.** `MetricGauge` (`src/_astro/src/components/common/game-ui.tsx:45-85`) is a horizontal percent bar with a max; the wilting-to-capacity band, the stress line and the refill suggestion need a two-anchor scale that no component provides.
- **Infiltration is invisible.** A student sees rain mm and ponding mm but never the runoff share, so "the same storm refills every field equally" is never contradicted (`src/_astro/src/game/crop-plan.ts:76-88`).
- **Irrigation is blind to the band.** The wizard does not show the expected band after the pass, nor warn that a field at capacity would run off; the depth slider defaults to 12 mm regardless of the field (`irrigation-pass-wizard.tsx:117,428-455`).
- **No stress onset narrative.** `waterStressKy` and the water-stress alert exist, but nothing ties the crossing to a crop stage and an estimated yield effect (`src/farmbench/engine/observe-alerts.ts:1492-1512`).
- **Harvest attribution is engine-rich and UI-poor.** `explain.yieldLimiters` includes soil-grading and shatter losses (`observe-views.ts:2546-2617`) yet only generic alert sentences reach the desk (`src/_astro/src/components/game/crop-desk.tsx:1144-1178`).
- **No texture compare.** Field cards sit in a grid (`crop-desk.tsx:983-1071`) but nothing puts two textures side by side to answer "which needs water first".
- **No glossary support.** `glossary.ts` has GDD, vernalization, trafficable and moisture (`src/_astro/src/game/glossary.ts:43,51,72,86`) but no field capacity, wilting point, infiltration or conductivity.

## Proposed UX

- **Field desk becomes tabbed:** `Summary | Soil | Water | Light` with the existing records list demoted to the Summary panel; each tab is one screen of cards, never all open at once. Tabs are keyboard-navigable with `role="tablist"` and remembered per field.
- **Texture card (Soil tab):** the texture name as the heading, a horizontal sand/silt/clay ribbon with each share labelled, then four rows - `Field capacity 240 mm (full sponge)`, `Wilting point 110 mm (the crop can no longer drink)`, `Infiltration 16 mm/h (how fast rain enters)`, `Conductivity 8 mm/h (how fast water moves down)` - each with its unit and one-line meaning.
- **Water band gauge (Water tab):** a vertical band from wilting point to field capacity, the current level as a fill with `168 mm` and `61% of available water`, a dashed marker labelled `stress` at the stress onset, and a `refill to 85%` ghost line. The numeric readout is the primary value; the band is redundant encoding.
- **Infiltration event card:** a stacked bar per rain event - `18 mm rain = 10 mm in + 8 mm runoff` - with the sentence "Loam took 10 mm at 9 mm/h; 8 mm ran off" and the texture named. Rows are sorted newest first and capped at five events with a "history" link.
- **Stress onset card:** `Crossed stress line on day 142 · flowering · estimated yield effect -7% (±4)`, with the estimate tag and the stage weight named. If the engine has no crossing, the card says `No stress crossing this season` rather than hiding.
- **Irrigation suggestion chip:** on the Water tab header, `Irrigation would raise the band 61% -> 92% · 18 mm · $41 · 12 ML right left`, opening the planner; a field at capacity shows `At field capacity - water would run off` in warning tone.
- **Irrigation planner (Water desk):** one row per field with band, need in mm, water right remaining and cost per pass; selecting a row expands the existing wizard preview, which gains the expected band change and the right consumed as estimate lines (`src/_astro/src/components/game/irrigation-pass-wizard.tsx:275-349`).
- **Season recap water panel:** `Rain in 312 mm · Irrigation in 84 mm · ET out 356 mm · Drainage out 40 mm · Harvested 9,120 bu`, followed by the texture's yield note; the row uses the recap's existing settled/estimated row style (`src/_astro/src/game/season-recap.ts:11-17,78-93`).
- **Compare:** a small `Compare textures` toggle in the Water tab that pins two field cards side by side with band, rate and stress line aligned on the same scale.
- **Primary flow:** open Field desk -> pick field -> Water tab -> read the band and stress line -> open the irrigation chip -> review the band estimate, right and cost -> confirm the irrigation form -> read the journal line `Irrigated Home 18 mm. Band 32% -> 71%. Right 120 ML left.` -> revisit the recap.

## Data and server needs

- Texture, capacity, wilting point, conductivity and infiltration are already projected on `FieldObservation` (`src/farmbench/engine/observe-views.ts:3044-3060`); the frontend needs a typed reader, not a new route.
- The sand/silt/clay composition is not published - only the texture class name (`observe.ts:1193`). Add composition to the soil catalog projection or display the class alone and drop the ribbon; do not re-derive it in the client.
- Per-event infiltration/runoff is discarded after the soil update (`src/farmbench/engine/soil.ts:537,580-584`). Persist a bounded ring of `{day, rainMm, infiltratedMm, runoffMm}` per field on the observation, or expose it through a `get_field_water_history` read.
- Stress-onset day is not persisted. Project the first crossing from stand history, or add `stressOnsetDay`, `stressOnsetStage` and the yield-response estimate to the field observation.
- The irrigation tool already returns a dry-run preview through `PreviewResult` (`src/_elysia/app/src/protocol.ts:1240-1248`); extend its details with `expectedBandPct`, `rightConsumedMl` and a `runoffBypass` flag so the wizard quotes engine numbers, not UI arithmetic.
- The recap needs a per-field water-balance projection (rain, irrigation, ET, drainage) in `CropDeskView` (`protocol.ts:964-966`) so the panel does not recompute physics in the client.
- Redaction: texture and water figures are not secrets, but keep the existing seed redaction (`redactSeeds`, `observation.ts:1028`) untouched.

## Accessibility

- Keyboard path: Field desk -> tab list (arrow keys) -> field record -> Water tab -> band -> irrigation chip -> planner -> confirm; every step keeps focus on the tab panel it opened.
- The band is a labelled scale with text anchors (`wp 110`, `fc 240`), not a colour fill; the stress marker is a dashed line with the word `stress`, and the current level is announced as "168 of 240 mm, 61 percent".
- Units are always shown - mm for water, mm/h for rates, ML for rights - with tabular figures and one decimal for the band.
- Reduced motion: the gauge snaps to its final value and the rain-split bar animates once at most; `prefers-reduced-motion` already gates `fb-rise` (`src/_astro/src/styles/global.css:216-219`).
- Plain copy: field capacity is "full sponge", wilting point "the crop can no longer drink", conductivity "how fast water moves down"; all four are glossary terms.

## Player mental model and learnability

- **Prerequisites:** the student knows plants take water from soil and that soils differ; the game's Moisture and Trafficable glossary entries (`glossary.ts:72,86`) cover the rest.
- **Likely misconception:** that a heavy rain refills every field equally and that soil water is one number. The infiltration card must show the same storm splitting differently on two textures before the band is introduced.
- **First success:** predicting which of two fields crosses the stress line first, then seeing the gauge confirm it.
- **Teaching order:** texture name -> field capacity and wilting point -> the band -> infiltration and runoff -> conductivity -> stress -> irrigation timing, each taught on the field the player already has.
- **Safe practice:** Practice mode with a generous first-season water right; every irrigation is previewed before it is committed and the band projection is labelled an estimate.

## Usability risks

- **Texture is treated as a label, not a mechanism** - prevention: each property row pairs the value with its consequence in the same card; recovery: the infiltration card ties the mechanism back to a storm the player lived through.
- **The stress line is missed** - prevention: the band marks it and the onset card posts the crossing day; recovery: the recap shows the yield effect with its attribution.
- **Runoff is mistaken for infiltration** - prevention: the split bar separates them with labels and mm and names the rate; recovery: field history keeps each rain event.
- **The band and yield projection look exact** - prevention: both carry an `estimate` tag and list their inputs; unavailable properties say `not reported` instead of showing zero.
- **A pass is booked on a field that cannot take more water** - prevention: the at-capacity warning and a disabled confirm with the reason; recovery: the planner suggests waiting or a lighter depth.

## Emotional experience and pacing

- **Before:** curiosity - what is this soil made of, and why does the sand field dry first.
- **During:** a quiet reasoning loop - read the band, compare two fields, set the pass - with the planner keeping the screen calm.
- **After:** relief when the band refills, or a useful sting when the stress line was crossed and the recap explains it.
- **Peak and ending:** the peak is the first correct irrigation on a droughty texture; the ending is the recap's water balance. Remove the sense that water is magic: every mm has a path.

## Juice and feedback moments

- **Rain splits across textures** (level 2): the stacked bar fills infiltration first, then runoff, and the rate label ticks up; reduced motion: final bar only; sound: soft rain patter, opt-in.
- **Irrigation pass starts** (level 1): the pivot ring shows the planned mm and the right meter decrements; reduced motion: static ring; sound: none.
- **Stress line crossed** (level 2): the gauge marker pulses once and the onset card posts with the stage; reduced motion: static marker and card; sound: one low note, opt-in.
- **Band refills after a pass** (level 2): the fill rises to the settled level, the percentage counts up and stops exactly on the engine value; skippable; sound: none.

## Open questions

- Should the band be the primary number, or should available water in mm lead with the band as supporting context?
- How much texture chemistry is useful before the card becomes a soil-science lecture - is the ribbon worth its space at all?
- Does the stress line teach better as a hard line or as a shaded zone of rising risk?
- Is comparing two textures enough to teach the difference, or does the student need the same storm replayed on both?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Each field shows its texture and the water properties derived from it, each with a unit.
- [ ] A rain event shows infiltrated and runoff mm at the texture's rate.
- [ ] The water band marks the stress onset line and the crossing day is attributed.
- [ ] Irrigation previews volume, cost, right and the expected band change.
- [ ] The texture's yield effect is reconciled at harvest, not only described.
- [ ] Any property, band or rate the engine does not publish shows an honest unavailable state.

## Core dependencies (out of scope)

- Texture-derived field capacity, wilting point, infiltration and hydraulic conductivity are engine soil physics (`src/farmbench/engine/soil.ts:275-299`); the UI displays them.
- Water stress and its yield response (`src/farmbench/engine/yield.ts:308-322`), and the soil-class yield multiplier (`src/farmbench/engine/soil-grading.ts:82`), remain engine authority.
- Irrigation rights and allocation (`src/farmbench/engine/water-rights.ts`) are engine systems; the UI shows what remains.
- Harvest settlement and the settlement-derived explain block remain engine authority; the UI attributes, it does not calculate.
- Texture composition and the soil catalog's property table are catalog data; the ribbon depends on them.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: open.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-02-weather-water-environment.md`.
- **Delivered since the report:** regime-aware 7-day weather strip; band gauge; field environment board; storage threshold honesty; weather recap. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - **No Soil water tab.** `FieldDesk` is a records list plus a details card and a quick-action row (`src/_astro/src/components/game/field-desk.tsx:231-430`); the only water surface is the separate Water desk (`src/_astro/src/components/game/water-desk.tsx:435`), so per-field texture and band have no home.
  - **Texture is a bare string.** Even when `soilTexture` appears in the generic list it reads `SoilTexture Loam` with no sand-silt-clay ribbon and no consequence beside the value (`field-desk.tsx:56-78`).
  - **The band has no visual.** `MetricGauge` (`src/_astro/src/components/common/game-ui.tsx:45-85`) is a horizontal percent bar with a max; the wilting-to-capacity band, the stress line and the refill suggestion need a two-anchor scale that no component provides.
  - **Infiltration is invisible.** A student sees rain mm and ponding mm but never the runoff share, so "the same storm refills every field equally" is never contradicted (`src/_astro/src/game/crop-plan.ts:76-88`).
  - **Irrigation is blind to the band.** The wizard does not show the expected band after the pass, nor warn that a field at capacity would run off; the depth slider defaults to 12 mm regardless of the field (`irrigation-pass-wizard.tsx:117,428-455`).
  - **No stress onset narrative.** `waterStressKy` and the water-stress alert exist, but nothing ties the crossing to a crop stage and an estimated yield effect (`src/farmbench/engine/observe-alerts.ts:1492-1512`).
  - **Harvest attribution is engine-rich and UI-poor.** `explain.yieldLimiters` includes soil-grading and shatter losses (`observe-views.ts:2546-2617`) yet only generic alert sentences reach the desk (`src/_astro/src/components/game/crop-desk.tsx:1144-1178`).
  - **No texture compare.** Field cards sit in a grid (`crop-desk.tsx:983-1071`) but nothing puts two textures side by side to answer "which needs water first".
  - **No glossary support.** `glossary.ts` has GDD, vernalization, trafficable and moisture (`src/_astro/src/game/glossary.ts:43,51,72,86`) but no field capacity, wilting point, infiltration or conductivity.
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.

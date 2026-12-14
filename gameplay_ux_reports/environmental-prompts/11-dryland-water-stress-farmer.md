# Dryland water stress - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/11-dryland-water-stress-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine publishes soil water, ET demand, ET deficit, the Ky factor and its stage per field, and the Water desk derives a stress percent and a drought gauge, but there is no Drought tab, deficit chart with Ky bands, dry-spell alert with uncertainty, planting moisture fit, no-irrigation note or harvest stress attribution.

## What the prompt asks for

- Read the balance in one place: soil water, recent rain, ET demand and the forecast dry spell.
- See the deficit form day by day against crop demand, not as one flat penalty.
- Respect the stage: convert the deficit to yield loss through a stage-weighted Ky factor and make the sensitive stage visible.
- Plan within the moisture: planting date, stand size and crop choice are the levers, because irrigation is deliberately absent.
- Settle honestly: the water-stress factor flows into harvested bushels and revenue, and the recap explains the loss.
- Teach the lesson: the student can say why the same dry spell cost more at flowering than at emergence.
- Provide a Drought tab (soil water card, ET demand card, deficit chart with Ky bands, dry-spell alert, harvest water-stress line), a planting moisture-fit note and a recap drought panel.
- Keep Manual field-status and climate forms plus planting work orders usable with field pickers and soil water in mm.
- In the AI cockpit, show the soil water, ET and planting calls, the stress values returned, and rejected calls with codes.
- Never hide the stage attribution, the forecast uncertainty, or that irrigation is not an option in this scenario.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Soil water, rain and ET demand together | partial | partial | no | `soilWaterMm` (`src/farmbench/engine/observe-views.ts:2743`), rain chips (`src/_astro/src/game/crop-plan.ts:76-88`) and `etDemandMm`, `etActualMm`, `etDeficitMm`, `etDeficitFactor` (`observe-views.ts:3275-3296`) are published; the Water desk shows soil water beside Kc, stress and stage weight (`src/_astro/src/game/water-plan.ts:687-754`; `components/game/water-desk.tsx:1014-1081`), but no card combines water, rain and ET |
| Deficit accumulated day by day | no | no | no | Only the current day's ET values exist on the observation; no history or accumulation is rendered anywhere |
| Ky stage weight and sensitive stage named | partial | partial | no | `waterStressKyStage`, `waterStressKy`, `kyStageFallback` are published (`observe-views.ts:3262-3274`) and the `crop:water_stress` alert carries the Ky and factor (`src/farmbench/engine/observe-alerts.ts:1492-1512`); they surface only as generic scalars or an alert sentence, never as a band or "flowering: high sensitivity" label |
| Dry-spell forecast with uncertainty | no | partial | no | Seven weather days are projected (`src/_elysia/app/src/sessions/observation.ts:1118-1135`) and only the Manual weather card renders them (`src/_astro/src/components/play/weather-card.tsx:116-134`); the per-field `weatherOutlook` band (`observe-views.ts:3206-3229`) is consumed only by the stand card (`field-stand-card.tsx:69-95,133-154`); no dry-run length is published |
| Planting moisture fit | partial | partial | no | The planting plan shows soil water, soil temperature and a cold-soil warning (`src/_astro/src/game/season-plan.ts:30-88`) through the generic wizard (`crop-season-wizard.tsx:34-67`); no good/marginal/poor verdict |
| No-irrigation note | no | no | no | Irrigation UI is gated by available actions (`water-desk.tsx:421-461`) and nothing states that a rainfed scenario has no rescue - the absence reads as a bug |
| Harvest water-stress line | no | no | no | The field `explain` block carries the settlement-side quality split (`src/farmbench/engine/observe.ts:850-862`) and no UI reads it; the performance card shows pest/alert factors only (`crop-desk.tsx:569-733`) |
| Drought panel in the recap | no | no | no | The recap has summary, money, score and decisions only (`src/_astro/src/game/season-recap.ts:295-303`) |
| Empty state | no | no | no | No drought surface owns one |

Legend: yes = a dedicated, labeled player-facing surface; partial = the value is reachable only through a generic list, form or log; no = absent.

## Gaps

- **No Drought tab.** The Field desk is records plus details and quick actions (`src/_astro/src/components/game/field-desk.tsx:231-430`); the nearest water surface is the separate Water desk (`water-desk.tsx:435`), which is farm-wide, not per field.
- **No deficit history.** The Ky factor exists for today only, so the player cannot see the deficit build through a dry run or attribute the loss to a stage (`observe-views.ts:3262-3296`).
- **Ky is a naked number.** Even where the generic list shows `waterStressKy`, there is no scale, no band by stage and no plain-language sensitivity.
- **No dry-spell read.** The seven-day weather exists but nothing counts consecutive dry days, overlaps them with stages, or labels the forecast uncertain (`observation.ts:1118-1135`).
- **The planting wizard gives no fit verdict.** Soil water and temperature are shown without a good/marginal/poor judgement or the crop's early demand (`season-plan.ts:30-88`).
- **Irrigation absence is silent.** In a rainfed scenario the wizard and Water desk simply have fewer actions; nothing says "This scenario is rainfed: irrigation is not available" (`water-desk.tsx:421-461`).
- **No harvest attribution.** The water-stress factor that settled the yield is not on the harvest summary or the sale ticket.
- **No recap drought panel**, so the stage lesson dies at the season boundary (`season-recap.ts:295-303`).

## Proposed UX

- **Field desk gains a Drought tab** (Summary | Drought | Soil | Water) with the field selector pinned; at most three cards are visible and the chart opens one layer down.
- **Soil water card:** a wilting-to-capacity band with the current level, `recent rain 6 mm` and an ET arrow `demand 5.2 mm · actual 3.1 mm · deficit 2.1 mm`, all in mm with one decimal.
- **Deficit chart (one layer down):** cumulative deficit as a line, the Ky weight as a shaded band behind each stage, the stage marker, and the sensitive stage named in text - `flowering: high sensitivity`. Hatching and labels carry the bands, not shade alone.
- **Dry-spell alert:** `7 dry days forecast · would overlap flowering` with an uncertainty state (`low confidence beyond day 5`) and a plain sentence, never a confident day count when the band is wide.
- **Planting moisture fit:** a three-word verdict in the planting plan - `Moisture fit: marginal` - with the stored water, the crop's early demand and the threshold that produced it; a later date or shorter-season crop is offered, and planting anyway stays possible with the risk stated.
- **No-irrigation note:** stated once, plainly, at the top of the Drought tab and in the planting plan - `This scenario is rainfed: irrigation is not available.` - never as a disabled tease.
- **Harvest water-stress line:** `Water stress 0.84 · -16% yield · flowering deficit 31 mm` on the harvest summary, repeated on the sale ticket context.
- **Recap drought panel:** deficit by stage, yield loss, and the dry-spell timeline as a small strip, each row in the recap's settled/estimated style.
- **Primary flow:** Field desk -> field -> Drought -> read soil water and ET, open the chart, see the sensitive stage, open the planting plan, compare two dates by moisture fit, confirm, watch the dry run overlap flowering, harvest, read the attribution.

## Data and server needs

- Soil water, ET demand/actual/deficit, the deficit factor, Ky and the Ky stage are already projected (`observe-views.ts:3262-3296`); add a typed `drought` block to `CropDeskView` rather than a new route.
- A per-field deficit history ring (day, deficit mm, ET actual/potential, stage) is needed for the chart; it does not exist on the observation today.
- A dry-run projection with an uncertainty band is needed - count consecutive dry days from the seeded forecast and publish the band from the existing forecast-confidence machinery (`observe-views.ts:3206-3229`), never a bare point.
- The planting preview needs `moistureFit` (`good | marginal | poor`), the crop's early demand and the threshold, computed by the engine from stored water; the UI must not invent the verdict.
- A `rainfed` scenario flag or a capability read is needed so the UI can say irrigation is unavailable instead of merely hiding it; the engine already distinguishes irrigated counterfactuals (`src/farmbench/engine/agronomy.ts:185-191,1895-1907`).
- The harvest attribution needs the settled water-stress factor, the bushel loss and the stage that caused it, from the same settlement helpers that produced the yield (`src/farmbench/engine/yield.ts:294-322`).
- The recap panel needs a per-field, per-stage drought projection; do not recompute Ky in the client.

## Accessibility

- Keyboard path: Field desk -> Drought tab (arrow keys) -> chart -> planting plan -> confirm; the chart has a table alternative and a text summary.
- Ky bands use labels and hatching as well as shade; the sensitive stage is named in text and announced as "flowering, high sensitivity".
- Soil water and deficit use mm, yield loss names bushels and percent, and the stress factor is shown as a decimal and a percent; all figures are tabular.
- Reduced motion: the deficit line appears in full and the dry-spell alert has no pulsing; `fb-rise` stays gated by `prefers-reduced-motion` (`src/_astro/src/styles/global.css:216-219`).
- Plain copy: "ET demand" is "water the crop and soil want to lose to the air", and "Ky" is "how much a dry stage costs this crop", both in the glossary.

## Player mental model and learnability

- **Prerequisites:** the student knows crops need water and that some stages are more fragile than others; the Moisture and Harvest window glossary entries (`src/_astro/src/game/glossary.ts:79,86`) are the vocabulary.
- **Likely misconception:** that all dry days are equal. The Ky bands show the same deficit costing more at flowering than at emergence, and the recap replays it.
- **First success:** planting into a good moisture fit and reaching a sensitive stage with water still in the bank.
- **Teaching order:** soil water -> ET demand -> deficit -> stage weight -> planting fit -> harvest attribution -> recap.
- **Safe practice:** Practice mode with a fixed seed; a planting decision is previewed and compared across dates before confirming, and no irrigation rescue is implied.

## Usability risks

- **The forecast dry run is read as certain** - prevention: every run shows its uncertainty state; recovery: the alert compares forecast with the realized run.
- **Yield loss is blamed on the last hot day** - prevention: the harvest line names the stages and the deficit that caused it; recovery: the recap timeline shows each stage.
- **The player hunts for an irrigation rescue that does not exist** - prevention: the no-irrigation note is stated once and the planting levers are prominent; recovery: the note links to the Drought tab.
- **The stress factor looks precise** - prevention: it is labelled an engine estimate with its stage inputs; unavailable Ky is stated as unavailable.
- **The dry-spell alert cries wolf early** - prevention: the uncertainty label and the overlap-with-stage filter; recovery: the alert explains why a run was dismissed.

## Emotional experience and pacing

- **Before:** resolve - this is a gamble with the sky, but a reasoned one.
- **During:** slow-building tension as the dry run lengthens toward a sensitive stage, held calm by the chart rather than pulsing alarms.
- **After:** either relief when rain arrives in time, or the honest grief of a lost stage with a clear cause.
- **Peak and ending:** the peak is the sensitive-stage forecast showing rain or none; the ending is the harvest attribution. Remove helplessness: the player always has a lever, even if it is only the next planting.

## Juice and feedback moments

- **Dry run enters a sensitive stage** (level 2): the Ky band brightens under the deficit line and the stage marker moves; reduced motion: static band and marker; sound: one dry wind note, opt-in.
- **Rain breaks the run** (level 2): the soil water band rises and the deficit line bends down; reduced motion: final band; sound: a soft rain burst, opt-in.
- **Harvest stress line** (level 3, milestone): the factor settles and the bushel loss counts down to the final number; reduced motion: final numbers; sound: none.

## Open questions

- Should the Ky weight be shown as a multiplier, a percent, or a plain sensitivity word?
- Does the planting moisture fit teach better as three words or as a small band with the threshold marked?
- How early should the sensitive-stage warning appear without making the season feel scripted?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Soil water, recent rain, ET demand and the dry-spell outlook are visible together.
- [ ] The daily balance updates from infiltration, ET and drainage rather than a fixed moisture.
- [ ] The deficit is weighted by stage and the sensitive stage is named.
- [ ] Irrigation is absent and stated as unavailable, never implied as a rescue.
- [ ] The water-stress factor flows into the harvest settlement and the recap explains it.
- [ ] Every forecast dry run shows uncertainty, and any unpublished Ky value shows an unavailable state.

## Core dependencies (out of scope)

- The soil water balance, evapotranspiration, crop coefficient and stage-weighted Ky factors are engine systems (`src/farmbench/engine/yield.ts:195-322`; `src/farmbench/engine/agronomy.ts:202-254`); the UI displays their values.
- Yield settlement from the water-stress factor remains engine authority.
- The irrigated flag and the default seed's dormancy are engine concerns; this prompt neither promises nor designs around them.
- A day-by-day deficit history and a dry-run projection with an uncertainty band are engine projections the UI cannot manufacture.


## Progress (2026-12-13)

- **Ledger:** Partially supported - status: open.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-02-weather-water-environment.md`.
- **Delivered since the report:** regime-aware 7-day weather strip; band gauge; field environment board; storage threshold honesty; weather recap. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - **No Drought tab.** The Field desk is records plus details and quick actions (`src/_astro/src/components/game/field-desk.tsx:231-430`); the nearest water surface is the separate Water desk (`water-desk.tsx:435`), which is farm-wide, not per field.
  - **No deficit history.** The Ky factor exists for today only, so the player cannot see the deficit build through a dry run or attribute the loss to a stage (`observe-views.ts:3262-3296`).
  - **Ky is a naked number.** Even where the generic list shows `waterStressKy`, there is no scale, no band by stage and no plain-language sensitivity.
  - **No dry-spell read.** The seven-day weather exists but nothing counts consecutive dry days, overlaps them with stages, or labels the forecast uncertain (`observation.ts:1118-1135`).
  - **The planting wizard gives no fit verdict.** Soil water and temperature are shown without a good/marginal/poor judgement or the crop's early demand (`season-plan.ts:30-88`).
  - **Irrigation absence is silent.** In a rainfed scenario the wizard and Water desk simply have fewer actions; nothing says "This scenario is rainfed: irrigation is not available" (`water-desk.tsx:421-461`).
  - **No harvest attribution.** The water-stress factor that settled the yield is not on the harvest summary or the sale ticket.
  - **No recap drought panel**, so the stage lesson dies at the season boundary (`season-recap.ts:295-303`).
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.

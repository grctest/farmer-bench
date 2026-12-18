# Dryland water stress - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/11-dryland-water-stress-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported on the water balance, not on the stress lesson. The Field environment board gives a soil-water band with wilting point and field capacity, ponding, drainage retention and season rain against a regional normal (`src/_astro/src/components/game/field-desk.tsx:1034-1064,1128-1136,1233-1284`), and the weather strip labels a dry run with its day count and a farm-level 7-day outlook (`src/_astro/src/components/game/weather-strip.tsx:106-122,172-184`). Irrigation is genuinely absent as a rescue: no irrigation verb is bound to the guided planting flow, and the water desk presents rights and services rather than a rescue action (`src/_astro/src/components/game/water-desk.tsx`, `src/_astro/src/game/water-plan.ts:297-330`). But there is no deficit chart, no stage-weighted Ky band, no sensitive-stage naming, no moisture-fit verdict on the planting date, no one-sentence rainfed note, and no harvest water-stress line. The only "drought" logic in the frontend is a key-matching heuristic (`src/_astro/src/game/water-plan.ts:899-926`), and the season recap reports a farm maximum rain (`src/_astro/src/game/season-recap.ts:393-427`). The central lesson — the same deficit costs more at flowering than at emergence — cannot be shown.

## What the prompt asks for

- Soil water, recent rain, ET demand and forecast dry spell in one place.
- Dry spells accumulating a deficit against crop demand day by day, not one flat penalty.
- Deficit converted to yield loss through a stage-weighted Ky factor, with the sensitive stage visible.
- Planting date, stand size and crop choice as the levers; irrigation deliberately absent.
- Water-stress factor flowing into bushels and revenue, explained in the recap.
- A deficit chart with Ky bands behind each stage and a stage marker.
- A dry-spell alert with uncertainty, overlapped stages and a plain "this would hit flowering" sentence.
- A three-word planting moisture-fit verdict and a one-sentence no-irrigation note.
- Honest unavailable states for Ky and uncertain forecasts; mm/bushel/% units, 360 px chart reflow, 44 px controls, axe clean.
- Manual field/climate and planting forms and an AI cockpit view of soil-water and stress calls.

## Current UX support

Legend: yes = dedicated labelled surface; partial = via a generic card/heuristic; no = absent.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Soil water with band | partial | partial | partial | `src/_astro/src/components/game/field-desk.tsx:1128-1136,1233-1257` — gauge with wilting/field-capacity markers. |
| Recent rain / ET demand | partial | partial | partial | 24/48 h rain chips (`src/_astro/src/game/crop-plan.ts:78-90`); no ET demand arrow anywhere. |
| Forecast dry run | partial | partial | partial | `weather-strip.tsx:111-121` shows `dry run · day N` and `p(wet tomorrow)`, with a 7-day estimate outlook (`:172-184`). |
| Deficit accumulating daily | no | no | no | No deficit line projects; `droughtBand` is a key heuristic (`src/_astro/src/game/water-plan.ts:899-926`). |
| Ky stage bands / sensitive stage | no | no | no | No Ky value is read in the frontend; `work-window.ts` supports a `shatter` window kind, not a stress weight. |
| Planting moisture-fit verdict | no | no | no | Plant dialog is generic (`src/_astro/src/components/game/action-dialog.tsx:477-524`); stand rate has bounds (`src/_astro/src/game/action-fields.ts:541-556`) but no fit verdict. |
| No-irrigation note stated once | no | n/a | n/a | No such note exists; the irrigation wizard is a separate optional surface (`src/_astro/src/components/game/irrigation-pass-wizard.tsx:1-24`). |
| Water-stress factor at harvest | no | no | no | `attributeLosses` sums loss percentages (`src/_astro/src/game/harvest-attribution.ts:239-289`); no stress factor line. |
| Recap drought panel | partial | partial | partial | `src/_astro/src/game/season-recap.ts:393-427` gives farm max rain and gap, not stage-by-stage loss. |
| Forecast uncertainty | partial | partial | partial | Weather cells carry `est.`/settled and temperature bands (`weather-strip.tsx:43-66`); dry-run length has no range. |
| Unavailable Ky | partial | partial | partial | `NotPublished` exists (`src/_astro/src/components/common/game-ui.tsx:209-219`) but no Ky row to mark. |
| Units / named fields / 360 px | partial | partial | partial | mm used in the board, raw monospace ids (`field-desk.tsx:1219`); `md:grid-cols-2` wraps (`:1211`); buttons 24-36 px (`src/_astro/src/components/ui/button.tsx:21-31`). |

## Gaps

- **No deficit or ET chain.** `fieldStress` shows soil water as a chip (`src/_astro/src/game/crop-plan.ts:135-149`) and the board shows a gauge (`src/_astro/src/components/game/field-desk.tsx:1236-1250`), but nothing accumulates a daily deficit against ET demand.
- **Drought is a client heuristic.** `droughtBand` searches keys for `/pct.?of.?normal/` or `/drought/` and converts them into a 0-100 score and tone (`src/_astro/src/game/water-plan.ts:899-926`); it is not a published water-stress factor.
- **No stage weighting.** No Ky value, stage band or sensitive-stage name is read anywhere; `work-window.ts` knows a `shatter` window but not a yield sensitivity weight.
- **The dry run has no overlap story.** `weather-strip.tsx:111-121` reports run length and p(wet tomorrow) but never says which stage the run would overlap.
- **No rainfed note or fit verdict.** The planting dialog offers no moisture-fit line and no statement that irrigation is unavailable in this scenario (`src/_astro/src/components/game/action-dialog.tsx:477-524`), so a player may hunt for a rescue that does not exist.
- **No harvest attribution.** `attributeLosses` sums published loss percentages by field (`src/_astro/src/game/harvest-attribution.ts:239-289`) but there is no water-stress factor to attach.
- **No recap lesson.** `season-recap.ts:393-427` takes a farm maximum rain, hiding a dry field, and has no stage timeline.
- **Glossary gaps.** No ET, Ky, water stress or dry-spell entries; the glossary has GDD, Vernalization and Trafficable (`src/_astro/src/game/glossary.ts:44-79`).

## Proposed UX

- **Drought tab on the Field desk, built from the environment board.** One block: soil-water band, recent rain, an ET demand arrow for the day, and the dry-run outlook from the weather strip with its uncertainty state. No new desk.
- **Deficit chart with Ky bands.** A cumulative deficit line with a shaded Ky band behind each stage and a stage marker; the sensitive stage named in text (`flowering: high sensitivity`). Where Ky is unpublished, keep the line and say `sensitivity not published for this stage`.
- **Dry-spell alert.** Forecast run length with its range or an "uncertain" state, the stages it would overlap, and a plain sentence: `This dry run would hit flowering.` Distinguish forecast from realized in the recap.
- **Planting wizard moisture fit.** Stand is a bounded stepper (plants/ac, default recommended); the date picker shows a three-word verdict — `good / marginal / poor` — with the stored water and early demand that produced it. The preview names early demand and the stages a forecast dry run would overlap; the receipt repeats them.
- **No-irrigation note once, plainly:** `This scenario is rainfed: irrigation is not available.` in the dialog description and receipt, never a disabled tease (`src/_astro/src/components/game/action-dialog.tsx:313-315` already has a description slot).
- **Harvest water-stress line** with settled factor, bushels removed and the causing stages; the recap shows a stage-by-stage loss timeline replacing the farm-max rain line (`src/_astro/src/game/season-recap.ts:393-427`).
- **Empty state:** `No stress events yet. A dry run during a sensitive stage is what to watch.` linking to the stage chart.
- **Primary flow:** Field desk → Drought tab → read band and dry run → check stage overlap → plant with fit verdict → watch deficit build → read harvest attribution → review recap.
- **Reused building blocks and mode treatment:** the Field environment board for soil water, the weather strip for the dry run, `MetricGauge` for the water band, `NotPublished` for an unpublished Ky value, the action dialog with field/crop pickers and a bounded stand stepper for planting, the plan queue and crew panel for the planting work order, the journal/inbox for the stress line, Records for past dry runs and the season recap for the stage-by-stage loss. The one-sentence rainfed note appears in the dialog description and receipt. Guided Farm gets the deficit-chart flow at level 2; Manual exposes field-status and climate forms plus the planting work order at level 1; the AI cockpit shows soil-water, ET and planting calls with returned stress values and rejected codes in its log (`src/_astro/src/components/ai/live-output.tsx:71-99`) at level 0-1. Suggestions may flag a sensitive-stage overlap but never imply an irrigation rescue.

## Data and server needs

- Publish ET demand, daily deficit accumulation and a dry-run forecast with range/uncertainty into the field observation (`src/_elysia/app/src/sessions/observation.ts:17-77`).
- Publish Ky weights per stage, the sensitive-stage name and a `published` flag; do not derive weights from the client `droughtBand` heuristic (`src/_astro/src/game/water-plan.ts:899-926`).
- Publish a moisture-fit verdict per planting date with stored water and early demand, and include it in the work-order preview and receipt.
- Add a water-stress factor to the harvest lots linked by field so `attributeLosses` can name it (`src/_astro/src/game/harvest-attribution.ts:239-289`).
- Replace the farm-max rain recap row with per-field, per-stage rows (`src/_astro/src/game/season-recap.ts:393-427`).
- Keep seed redaction (`src/_elysia/app/src/sessions/preview-details.ts:8,30`) — note `SEED_KEY = /seed/i` also hides seed-rate keys; use a non-matching name before publishing a rate in previews. Publish display names for fields/crops.

## Accessibility

- Keyboard path: Field desk → Drought tab → chart → planting wizard → confirm; focus/trap in `src/_astro/src/components/game/action-dialog.tsx:282-285` and `src/_astro/src/hooks/use-focus-trap.ts:54-57`.
- Ky bands use labels and hatching as well as shade; sensitive stage named in text; the no-irrigation note announced in the dialog description.
- Soil water and deficit in mm; yield loss in bushels and percent; stress factor as decimal and percent; tabular figures.
- Reduced motion: deficit line appears in full; alert does not pulse (`src/_astro/src/styles/global.css:216-218,263-264`).
- 360 px: stage labels become a vertical list under the line and Ky bands become text rows; 44 px wizard controls — current buttons are 24-36 px (`src/_astro/src/components/ui/button.tsx:21-31`).
- Axe serious/critical clean with the planting wizard open; scan the new chart text alternative and dialog description.
- Add glossary entries for ET demand, Ky / sensitivity, Deficit and Rainfed.

## Player mental model and learnability

- **Prerequisites:** crops need water and some stages are more fragile than others.
- **Likely misconception:** all dry days are equal. The Ky bands show the same deficit costing more at flowering than at emergence, and the recap replays it.
- **First success:** planting into a good moisture fit and reaching a sensitive stage with water still in the bank.
- **Teaching order:** soil water → ET demand → deficit → stage weight → planting fit → harvest attribution → recap.
- **Safe practice:** Practice mode with a fixed seed; planting previewed and comparable across dates before confirming.

## Usability risks

- **Dry run read as certain** - prevention: show its uncertainty state on every run; recovery: alert compares forecast with realized run. Today only run length and p(wet tomorrow) appear (`weather-strip.tsx:111-121`).
- **Yield loss blamed on the last hot day** - prevention: harvest line names stages and deficit; recovery: recap timeline shows each stage.
- **Player hunts an irrigation rescue** - prevention: state the rainfed note once and make planting levers prominent; recovery: the note links to the drought tab.
- **Trust risk: stress factor looks precise** - prevention: label it an engine estimate with stage inputs; unavailable Ky stated. Today no factor is published.
- **Missing Ky read as no sensitivity** - prevention: `sensitivity not published for this stage` on the band; recovery: harvest line names only published stages.
- **An irrigation rescue implied by a disabled control** - prevention: show no irrigation control at all, just the one note; recovery: the note points to planting levers.

## Emotional experience and pacing

- **Before:** resolve — a gamble with the sky, but a reasoned one.
- **During:** slow-building tension as the dry run lengthens toward a sensitive stage.
- **After:** relief when rain arrives in time, or honest grief at a lost stage with a clear cause.
- **Peak and ending:** the sensitive-stage forecast showing rain or none; the ending is the harvest attribution. Remove helplessness: the player always has a lever, even if it is only the next planting.

## Juice and feedback moments

- **Dry run enters a sensitive stage** (level 2): the Ky band brightens and the stage marker moves; reduced motion: static band/marker; sound: one dry wind note, opt-in.
- **Rain breaks the run** (level 2): the soil-water band rises and the deficit line bends down; reduced motion: final band; sound: soft rain burst, opt-in.
- **Harvest stress line** (level 3): factor settles and bushel loss counts to the final number; reduced motion: final numbers; sound: none.
- Keep the forecast-reading surface at level 1 (`src/_astro/src/game/juice.ts:4-16`); no pulsing alert.

## Open questions

- Should Ky be shown as a multiplier, a percent, or a plain sensitivity word?
- Does planting moisture fit teach better as three words or a small band with the threshold marked?
- How early should the sensitive-stage warning appear without making the season feel scripted?
- Can a yield-stress factor be attributed at harvest without a client-side share calculation?

## Acceptance criteria

- [ ] A student completes the core task without JSON or a tool name.
- [ ] Every expensive action has a preview and confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Soil water, recent rain, ET demand and dry-spell outlook are visible together.
- [ ] The daily balance updates from infiltration, ET and drainage, not a fixed moisture.
- [ ] Deficit is weighted by stage and the sensitive stage is named.
- [ ] Irrigation is absent and stated as unavailable, never implied as a rescue.
- [ ] The water-stress factor flows into harvest settlement and the recap explains it.
- [ ] Every forecast run shows uncertainty and unpublished Ky shows an unavailable state.
- [ ] No raw tool name, JSON or field id appears; fields and crops are named.
- [ ] Soil water/deficit/rain in mm, stress factor decimal and percent, stand bounded and defaulted.
- [ ] Planting preview shows fit, early demand and stage risk before Confirm; receipt keeps them.
- [ ] At 360 px stage labels become a list, controls are 44 px and axe is serious/critical clean.
- [ ] A test names the behaviour: the same deficit at flowering costs more than at emergence and the harvest line attributes it.

## Core dependencies (out of scope)

- Soil-water balance, evapotranspiration, crop coefficient and stage-weighted Ky factors are engine systems; the UI displays their values.
- Yield settlement from the water-stress factor remains engine authority.
- The irrigated flag and default seed dormancy are engine concerns; this design neither promises nor works around them.
- `droughtBand` and `irrigationEstimate` are client helpers (`src/_astro/src/game/water-plan.ts:297-330,899-926`) and must not fabricate a stress factor or a forecast range.

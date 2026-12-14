# Corn (early hybrid) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/crops-02-corn-early.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the generic corn loop exists (catalog card, field stress chips, rotation history, harvest readiness, bins, market desk), but nothing in the dashboard knows what an early hybrid is: there is no hybrid comparison, no frost-risk strip, no seed-premium line, and no season review that reconciles the premium against frost loss.

## What the prompt asks for

- Make "earlier is not better" tangible: show the −8 day maturity beside the 96% yield ceiling and the lower disease tolerance.
- Make the frost-escape benefit visible as a date and a probability, not a flavor line on a seed bag.
- Itemize the seed premium in the planting cost preview and the ledger, and show the payoff only where frost risk is real.
- Keep the corn fundamentals (planting, nitrogen, water, harvest, storage, sale) identical to field corn so the comparison is fair.
- Let the student compare two hybrids on the same field and see which wins in this year's weather.
- Surface the non-RMA final planting day as a coverage caveat with a link to prevented planting.
- Explain a late frost or a disease outbreak in stage/loss/salvage terms, never as a silent yield cut.
- Show crew conflicts when the earlier harvest collides with full-season corn, and allow frost/scouting reminders.
- Keep every risk encoding labeled, unit-bearing and readable without color.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Read a corn guide | partial | partial | no | The `Crop guide` card lists only name, category, maturity, seed rate and stand life (`crop-desk.tsx:864-913`, `crop-plan.ts:257-285`); the catalog projection publishes only those traits (`observation.ts:1150-1167`). |
| Compare early vs full-season hybrid | no | no | no | One `CropCard` per catalog crop with a Plant button (`crop-desk.tsx:186-251`); no trait table, and `plant_field` takes only field, crop and seed units (`registry.ts:450-453`). |
| Plant inside the Apr 10 - May 25 window | partial | partial | no | The `Guided season` wizard shows field, acres, stage, soil temp, soil water and a sub-10 °C warning (`crop-season-wizard.tsx:34-82`, `season-plan.ts:44-93`); no calendar window ribbon or final-planting marker. |
| Frost-risk forecast or strip | no | no | no | `fieldStress` has no frost chip (`crop-plan.ts:71-174`); the 7-day weather rows are projected (`protocol.ts:1152-1166`) but no first-frost probability is published anywhere. |
| Scout disease against hybrid tolerance | partial | partial | no | `scout` is a catalog action (`action-catalog.ts:116-123`); the pest desk publishes profiles (`protocol.ts:986-992`); no hybrid tolerance appears in the field chips. |
| Harvest readiness for the earlier window | partial | partial | no | Generic readiness only: mature-stage regex, GDD and a 15% moisture gate (`crop-plan.ts:292-351`); no market/storage bands, drydown forecast or header check. |
| Store or sell with spoilage risk | partial | partial | no | Bin strip with moisture/heating/holding badges (`crop-plan.ts:391-425`, `crop-desk.tsx:1180-1222`), lot passport (`storage-desk.tsx:364-440`) and store-or-sell advice (`market-teach.ts:232-256`). |
| Season review of the premium | no | no | no | The season recap is money, score and decision counts only (`season-recap.ts:295-304`); there is no per-crop or per-hybrid verdict. |
| AI job card for the hybrid | no | no | no | The AI screen is a job console with logs and a timeline, not crop cards (`AIScreen.tsx:70-228`). |

Legend: yes = the surface supports the requirement end to end; partial = some projection or control exists but the decision is incomplete; no = absent.

## Gaps

- No hybrid entity in the UI: `corn_early` exists as a crop id (`catalog/crops.ts:260`), but it renders as just another crop row; nothing pairs it with field corn or exposes a maturity delta, yield ceiling, disease rating or seed premium.
- No frost concept in the client at all: no first-frost date, no probability, no "days before frost" counter; the weather surface is a 7-day table.
- Harvest readiness is one generic 15% gate, so the early hybrid's earlier window and its drydown are invisible (`crop-plan.ts:338-344`).
- The non-RMA final-planting caveat has no home: insurance records exist, but no planting surface explains coverage; `claim_prevented_planting` is only a catalog action (`action-catalog.ts:917-919`).
- The seed premium cannot be itemized: the action dialog shows the engine's generic preview (`action-dialog.tsx:249-336`), not a seed/fertilizer/machine split.
- Field chips cap at seven (`crop-plan.ts:65`) and rank rain, crust and access ahead of agronomy, so a disease or frost chip would be dropped on a busy field.
- No frost-pocket indicator on the map and no per-field frost-risk overlay.
- The season recap never names a crop, so "was the premium worth it" cannot be answered from it.

## Proposed UX

- **Hybrid comparison card** in the Crop desk beside the corn guide: two columns (full-season vs early) with maturity (−8 d), GDD to finish, yield ceiling (96%), disease rating, seed cost and planting window, plus a neutral verdict line ("Best on frost-prone ground; full-season wins on warm, low-risk fields") that highlights the field-relevant winner.
- **Frost-risk strip** on the Field conditions card: a 10-day calendar strip under the harvest ETA with first-frost probability bands, the early window highlighted, and a "days before frost" counter when the margin is under a week.
- **Planting dialog** extension: a window ribbon carrying the Apr 10 - May 25 band, the soil-temperature gate already computed in `season-plan.ts:85-93`, and a plainly worded "final planting day is not RMA-backed" note with a link that opens prevented-planting coverage.
- **Seed premium line** in the cost preview: seed (early hybrid) vs seed (full-season) as separate rows, carried into the journal entry so the ledger keeps the premium visible.
- **Harvest readiness panel**: crop-specific moisture band, drydown forecast, and a comparison line ("full-season corn on this date is still at X%"). Header and combine checks stay in the existing form.
- **Season review card**: "Was the premium worth it?" with frost loss avoided, yield difference and seed cost as three lines and one net verdict, drawn from the settled harvest lot.
- Primary flow: Crop desk → Corn guide → compare hybrids on the selected field → Plant with window/premium/disease preview → Field card frost strip and chips → Harvest panel → bin or sale → season-review verdict.
- Empty state: "No corn on the farm yet" offers "compare hybrids first" instead of a blank grid.

## Data and server needs

- Extend the crop projection in `observation.ts:1150-1167` with planting window, GDD target, trait table (yield factor, disease tolerance), seed cost per unit and the RMA final planting day; today it carries only id, name, category, seed rate, maturity and stand life.
- Add protocol views: `HybridComparisonView`, `FrostOutlookView` (first-frost date, probability band, source) and `CropSeasonReviewView`; the 7-day `WeatherDayView` (`protocol.ts:1152-1166`) can carry the frost field.
- The field explain block already publishes `yieldLimiters`, `qualitySplit` and `pollinationPct` (`observe.ts:845-860`); project it through `CropDeskView` (`protocol.ts:964-966`) so the loss card names factors instead of only alert text.
- Variety choice needs either a `variety` argument on `plant_field` (`registry.ts:450-453`) or one crop id per hybrid; the cost split needs a typed preview detail.
- Seed inventory is redacted by `redactSeeds` (`sessions/observation.ts`), so seed-premium display needs a deliberate safe field rather than raw seed keys.

## Accessibility

- The comparison table is keyboard navigable and reads row by row, speaking the trait name and both values together.
- The frost strip has a text alternative ("First frost likely Oct 2; early harvest window ends Oct 15") and honors reduced motion as a static band.
- Risk color is always paired with a label and a number; the "estimated" tag is a word, not a fade.
- Units (days, bu/ac, °C, $) match the rest of the crop screens, with tabular figures for the premium and net lines.

## Player mental model and learnability

- **Prerequisites:** the student has grown field corn once and can read a stage timeline, a moisture gauge and a seed cost line.
- **Likely misconception:** earlier maturity means free yield. The comparison card shows the 96% yield ceiling and lower disease tolerance beside the −8 day maturity, and the harvest panel repeats it when the early lot weighs light.
- **First success:** compare the two hybrids on one field, plant the early one inside the window, and watch the frost strip shift the harvest window forward.
- **Teaching order:** what a hybrid is, maturity versus yield, the premium, the frost window, disease tolerance, the non-RMA caveat, then the season-review verdict.
- **Safe practice:** the season-review card replays the choice with no penalty, and a field can carry both hybrids for a side-by-side season.

## Usability risks

- **Reading "early" as frost-proof** - prevention: the badge always carries a date and a probability and the guide says a late frost still hurts; recovery: the frost event explains stage, expected loss and salvage options.
- **Missing the non-RMA final planting day** - prevention: the planting dialog words the caveat plainly with a coverage link; recovery: a panel says what applies and offers the correct next step (including a prevented-planting claim when eligible).
- **Burying the seed premium in a generic seed total** - prevention: the premium is its own preview and ledger line; recovery: the season review reconciles it against frost loss avoided.
- **Trusting a frost probability as a promise** - prevention: the strip is labeled `estimate` with its source and band; recovery: the recap puts the estimate beside the settled frost outcome.

## Emotional experience and pacing

- **Before:** gambler's curiosity - is the shorter season worth the premium?
- **During:** a slow-building watch as the early stand runs ahead of full-season corn and the frost strip darkens.
- **After:** clarity either way - the escape was genius, or the frost arrived first and that is a lesson, not a cheat.
- **Peak and ending:** the frost strip near the harvest window is the peak; the season-review premium verdict is the ending. Remove the feeling that the hybrid choice was a lottery ticket.

## Juice and feedback moments

- **Hybrid comparison locks in** (level 1): the two columns settle with the verdict line highlighted; reduced motion: the verdict line appears; sound: none.
- **Frost escape** (level 3, milestone): the first-frost marker slides past the harvest window and the field badge flips to "escaped"; reduced motion: dates and badge text update; sound: opt-in soft chime.
- **Season review verdict** (level 2): frost loss avoided, yield difference and seed cost count into one net line that ends exactly on the ledger value; reduced motion: final numbers with a highlight; sound: none.
- **Manual and AI cockpit:** the same events stay at level 1 or 0 - a number change and a status line - and the AI log never gets a harvest celebration.

## Open questions

- Does the −8 day advantage read clearly on the calendar, or does it need an explicit "days before frost" counter to be felt?
- Is the 96% yield penalty noticeable in one season, or only across several?
- Should the comparison card ever recommend the early hybrid, or always stay neutral and let the field's frost history decide?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can explain in one sentence why they would or would not pay the early-hybrid premium after one season.
- [ ] The planting dialog shows the earlier window, the seed premium and the non-RMA caveat before commitment.
- [ ] The frost-escape benefit appears as a dated risk comparison, not a cosmetic badge.
- [ ] A frost event on the early hybrid produces a clear loss explanation and recovery options.
- [ ] The season review reconciles frost loss avoided, yield difference and seed cost.
- [ ] The hybrid's disease susceptibility visibly affects at least one scouting or loss message.

## Core dependencies (out of scope)

- The actual GDD accumulation, frost dates and hybrid trait values in the crop catalog.
- The disease and yield model that turns the hybrid's ratings into bushels.
- Insurance and prevented-planting rules; the UI can explain them but cannot invent coverage the engine does not model.
- Market pricing for the earlier harvest window.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-06-crops-pests-and-perennials.md`):
  - No delivered highlight clearly matches this report's surfaces. Area wave delivered: field risk chips, crop-protection drawer, handling profile, planting preview, perennial hub fixes, weed screen, rotation timeline.
- **Still open** (this report's own Gaps):
  - No hybrid entity in the UI: `corn_early` exists as a crop id (`catalog/crops.ts:260`), but it renders as just another crop row; nothing pairs it with field corn or exposes a maturity delta, yield ceiling, disease rating or seed premium. - still open
  - No frost concept in the client at all: no first-frost date, no probability, no "days before frost" counter; the weather surface is a 7-day table. - still open
  - Harvest readiness is one generic 15% gate, so the early hybrid's earlier window and its drydown are invisible (`crop-plan.ts:338-344`). - still open
  - The non-RMA final-planting caveat has no home: insurance records exist, but no planting surface explains coverage; `claim_prevented_planting` is only a catalog action (`action-catalog.ts:917-919`). - still open
  - The seed premium cannot be itemized: the action dialog shows the engine's generic preview (`action-dialog.tsx:249-336`), not a seed/fertilizer/machine split. - still open
  - Field chips cap at seven (`crop-plan.ts:65`) and rank rain, crust and access ahead of agronomy, so a disease or frost chip would be dropped on a busy field. - still open
  - No frost-pocket indicator on the map and no per-field frost-risk overlay. - still open
  - The season recap never names a crop, so "was the premium worth it" cannot be answered from it. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.

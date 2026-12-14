# Oats - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/crops/05-oats.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - oats plant, stress, harvest and sell through the generic Crop desk and storage desks, and the catalog carries the 2.5 bu/ac seed rate and 32 lb/bu test weight, but there is no oats field page, seed-bushel tile, nurse-crop card, straw estimate, high-airflow bin view or feed-versus-milling gate, and the shared test-weight gauge assumes a 60 lb/bu bushel.

## What the prompt asks for

- An oats field page: stage, GDD on the labelled 4.4 °C base, stand, moisture, N, weed pressure.
- A seed tile showing 2.5 bu/ac against the 32 lb/bu basis, with bushels debited on plant and replant.
- A nurse-crop card naming the companion, its benefit, and a terminate action that plainly says no grain or straw is harvested.
- A harvest card: estimated moisture, shatter risk, the Jul 5-25 window and the straw estimate.
- A bin page: moisture, mould risk, airflow setting and days held, with high airflow protecting grade over time.
- A sale gate: 400¢/bu, test weight, mould grade, feed versus milling outlet.
- A history tab where grain and straw lots sit on one chain.
- Warnings: frozen seedbed, frost at boot, drought, wet harvest forecast, mould risk in the bin, straw too wet.
- Honest labels: drydown and mould risk are estimates; the settled ticket and bushels are not.
- An oats empty state: "No oats yet. Plant a cool-season small grain from the Crops desk."
- No phantom grain or straw from a terminated nurse crop, and no grain-grade price for mould.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Oats field page: stage, GDD on 4.4 °C base, stand, moisture, N, weeds | partial | partial | no | `fieldStress` shows stage, GDD%, soil temp/water, compaction and rain chips (`src/_astro/src/game/crop-plan.ts:71-174`; `src/_astro/src/components/game/crop-desk.tsx:984-1029`). `baseTempC` is projected per field (`src/farmbench/engine/observe-views.ts:2755`) but no component reads it, and stand, N and weed pressure are absent. |
| Seed tile: 2.5 bu/ac against the 32 lb/bu basis, bushels debited | partial | partial | no | The crop card prints the catalog seed rate and unit (`crop-desk.tsx:230-237`) and the population gauge multiplies rate by acres (`:441-505`). Seed lots show their own quantity and unit (`:446-467`). The 32 lb/bu basis is never named, and the plant form preview is generic (`src/_astro/src/components/game/action-dialog.tsx:251-381`). |
| Nurse-crop card with benefit and a terminate action | no | no | no | The engine ships an `oats_nurse` companion profile (`src/farmbench/engine/intercropping.ts:64-70`) and a `plant_intercrop` tool (`src/farmbench/tools/registry.ts:160`), but the frontend action catalog has no intercrop entry (`src/_astro/src/game/action-catalog.ts`, no match for intercrop). No card, no terminate. |
| Harvest card: moisture, shatter, Jul 5-25 window, straw estimate | partial | partial | no | `harvestReadiness` gives stage, GDD% and a >15% moisture note only (`crop-plan.ts:292-351`; `crop-desk.tsx:1095-1142`). No window, shatter or straw estimate. |
| Bin page: moisture, mould risk, airflow, days held | partial | partial | partial | The storage passport shows moisture, holding temp/RH, ventilation on/off, held days and wet holding (`src/_astro/src/game/lot-quality.ts:354-452`; `src/_astro/src/components/game/storage-desk.tsx:82-141`). Guidance warns above the oats safe band of 13% (`lot-quality.ts:648-658`, `:660-706`). No airflow effect over time. |
| Sale gate: 400¢/bu, test weight, mould grade, feed vs milling | partial | partial | partial | Saleable lots show grade, net/unit, haircut, moisture, mycotoxin and dockage (`src/_elysia/app/src/protocol.ts:647-677`; `src/_astro/src/components/game/market-depth.tsx:100-212`). Test weight is a quality line (`lot-quality.ts:117-122`); there is no stamped 400 reference and no milling outlet. |
| History tab: grain and straw on one chain | partial | partial | no | Field history shows four seasons and rotation reasons (`crop-plan.ts:447-503`); the journal stores turn entries client-side (`src/_astro/src/game/language.ts:66-153`). Straw lots are not on the chain. |
| Warnings: frozen seedbed, frost, drought, wet harvest, mould, wet straw | partial | partial | no | The Guided season preview warns when soil is below 10 °C (`src/_astro/src/game/season-plan.ts:85-93`) - a generic gate, not the oats 4.4 °C base - and alerts appear only as text in the journal (`crop-plan.ts:365-389`). No mould or straw warning card. |
| Preview before commit with bushel math | partial | partial | partial | `ActionDialog` previews the engine dry-run with a settlement ticket (`action-dialog.tsx:133-151`, `:251-354`). The seed-bushel math and companion outcome are not in it. |
| Estimates labelled apart from settled values | no | no | no | Stress chips and harvest reasons print raw numbers (`crop-plan.ts:71-174`, `:292-351`); only the market footer marks final settlement (`market-depth.tsx:207-212`). |
| Oats empty state | no | no | no | "No fields reported." (`crop-desk.tsx:978-980`), not the oats copy. |

Legend: yes = the surface covers it; partial = some data or step exists but the crop-specific decision is missing; no = nothing today. Evidence cites the current source.

## Gaps

- The test-weight gauge is calibrated for a 60 lb/bu crop: `inspectionGauges` renders test weight with `max: 60` and a warning below 54 (`src/_astro/src/game/lot-quality.ts:282-291`). Oats' catalog weight is 32 lb/bu (`src/farmbench/catalog/data/grain-handling.json`), so the gauge reads a permanent warning and teaches the wrong scale.
- Seed is quoted per acre but bought in bushels: the crop card shows `2.5 bu/ac` (`crop-desk.tsx:230-237`) and the plant preview never states the bushels debited or the 32 lb/bu conversion.
- The nurse crop exists only in the engine: `oats_nurse` (`intercropping.ts:64-70`) and `plant_intercrop` (`registry.ts:160`) have no action in `action-catalog.ts`, and no UI explains that terminating a companion yields no grain or straw.
- Straw has no UI object: the catalog flags `straw_yielding` (`src/farmbench/catalog/data/crops/oats.json`), storage has a forage class with an 18% bale band (`lot-quality.ts:757-796`), but no oats screen shows bales or a straw estimate.
- High-airflow storage is not a decision: the bin shows `ventilationOn` as a fact (`lot-quality.ts:421-423`) with no action, cost or effect over time.
- Mould grade and feed/milling outlets are absent from the sale path: `GrainSaleWizard` offers the same channels to every crop (`src/_astro/src/components/game/grain-sale-wizard.tsx:35-38`, `:126-149`).
- The 4.4 °C base is engine data (`observe-views.ts:2755`) with no label in the UI, so a student cannot connect the frost gate to the crop's own base.
- `TurnContext.fields` and `.crops` are `readonly unknown[]` (`protocol.ts:1191-1219`), so `crop-desk.tsx:78-98` guesses keys and cannot read the base temperature, stand or harvest window.
- The journal has no oats vocabulary for "Harvest at 15.8% - feed grade" (`language.ts:3-38`).

## Proposed UX

- **Oats field page:** header with stage toward boot, GDD of 1,100 on a labelled "4.4 °C base" chip, stand, moisture, N and weeds; tabs Home, Plant, Companion, Harvest, Bin, History.
- **Seed tile:** "Seed 2.5 bu/ac" with "= 100 lb/ac at 32 lb/bu" inline, and the debited bushels shown on the plant preview and on replant, e.g. "12 ac × 2.5 bu = 30 bu of seed".
- **Nurse-crop card:** the companion name and benefit ("shares light and water, adds early cover"), a Terminate action whose preview says in plain words "no grain, no straw from the companion", and a "what you keep" line. If the companion is harvested instead, the card says what is kept.
- **Harvest card:** estimated moisture with an estimate chip, shatter risk band, the Jul 5-25 window with days left, a straw estimate in bales, and a Harvest button that previews grain and straw as two tickets.
- **Bin page:** lot rows with moisture against the 13% oats line, mould risk, airflow setting with a High airflow action and its cost, and days held; the risk is shown before the sale, not at the gate.
- **Sale gate:** 400¢/bu reference, test weight against the 32 lb/bu oats basis (not 60), mould grade, and two explicit outlets - feed and milling - with the milling premium or refusal reason stated on the same lot.
- **History:** one chain with grain and straw entries side by side, each carrying cause and magnitude.
- **Primary flow:** farm map → oats tile → field page → boot-frost or mould warning → enabling action → preview with bushel math → confirm → two tickets (grain, straw) → journal → bin check.

## Data and server needs

- Add a typed `FieldView` (stage, gddFraction, baseTempC, stand, moisture, N, weed pressure) instead of `readonly unknown[]` (`src/_elysia/app/src/protocol.ts:1199`).
- Extend the crop catalog projection (`src/_elysia/app/src/sessions/observation.ts:1150-1167`) with base temperature, planting and harvest windows, test-weight basis, price and straw flag.
- Add an intercrop action and a nurse-crop projection to the action catalog from the existing `plant_intercrop` and `terminate_intercrop` engine seams (`src/farmbench/engine/intercropping.ts:117-160`).
- Type test weight plus its per-crop basis on `SaleableLotView` (`protocol.ts:647-677`) so the gauge max is the crop's own bushel, not a display constant.
- Project straw lots with bales, moisture and quote into the storage or sales desk view.
- Surface the high-airflow setting as an action-backed field in `StorageLotView` rather than a read-only boolean.
- Put refusal codes and outlet names into `InboxEntryView` (`protocol.ts:1179-1189`).

## Accessibility

- Keyboard path: farm map field group (`src/_astro/src/components/game/farm-board.tsx:181-234`) → oats field page → action → `ActionDialog` (focus trap, `action-dialog.tsx:64`) → Review → Do it.
- Test weight, mould grade and companion status are icon plus text, never colour alone; the 32 lb/bu basis is written next to every test-weight number.
- Numbers in bu/ac, bu of seed, lb/bu, %, ¢/bu and $, tabular; seed and yield always name their basis.
- The boot-to-head animation freezes under `prefers-reduced-motion`; the bale counter ends on the settled count.
- Plain copy for test weight, nurse crop, boot and mould grade, with first-use glossary tooltips (`src/_astro/src/game/glossary.ts:91-97`).

## Player mental model and learnability

- **Prerequisites:** oats are a cool-season crop; test weight affects price; seed is bought in bushels, not acres.
- **Likely misconception:** "a nurse crop will also give me a grain harvest." The companion card must say plainly that termination yields no grain or straw.
- **First success:** harvesting a clean grain lot and a dry straw lot in the same pass.
- **Teaching order:** seed bushels → companion choice → boot and frost → harvest moisture → high-airflow storage → feed versus milling price.
- **Safe practice:** Practice mode where the nurse crop can be terminated or harvested and both outcomes are shown before a real field is committed.

## Usability risks

- **Seed is shown per acre but charged in bushels** - prevention: the seed tile shows both, with the 32 lb/bu basis; recovery: the ledger line itemises the bushels.
- **Low test weight is mistaken for low yield** - prevention: the ticket separates bushels from test weight and uses the oats bushel; recovery: the grade explanation shows the price effect.
- **A nurse crop is expected to produce grain** - prevention: the termination preview says "no grain, no straw"; recovery: the history explains the companion outcome.
- **Mouldy grain looks sellable** - prevention: the bin page shows mould risk and the feed-grade gate; recovery: dry and re-test, or route to feed with the discount visible.

## Emotional experience and pacing

- **Before:** low stakes - a small grain, a short season.
- **During:** a quiet rhythm of boot watch, harvest and straw.
- **After:** either a pleasant feed-grade surprise or the mild regret of a mouldy bin.
- **Peak and ending:** the peak is the first straw bale landing; the ending is the bin check in August. Remove contempt for the "humble" crop.

## Juice and feedback moments

- **Seed bushels debit** (level 1): the seed tile drops by 2.5 bu/ac with a small counter; reduced motion: final number; sound: none.
- **Straw bale drops** (level 2): each bale lands with a soft thud and the straw lot grows; reduced motion: static count; sound: a dry thump, opt-in.
- **Mould warning** (level 2): an amber bin card with the airflow action; reduced motion: static card; sound: one low note, opt-in.

## Open questions

- Should the nurse crop be its own field entity or a modifier on the oats field?
- How much test-weight detail does a student need before trusting the price?
- Is the straw channel best taught alongside oats or in a separate byproduct lesson?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Seed is shown and charged in bushels at the 32 lb/bu basis on plant and replant.
- [ ] A terminated nurse crop mints no grain or straw.
- [ ] Test weight and mould grade are visible before the sale, on the oats bushel basis.
- [ ] High-airflow storage shows its effect on grade over time.
- [ ] Grain and straw settle once each.

## Core dependencies (out of scope)

- The 32 lb/bu basis, seed-bushel population and grain-handling profile are catalog truth (`src/farmbench/catalog/data/grain-handling.json`).
- Stand, stress, shatter and mycotoxin models are engine calibration.
- Settlement and straw byproduct accounting are engine settlement; the UI reconciles the tickets.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.

## Progress (2026-12-13)

- **Ledger:** **Partially supported** · status `open` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-01-consequence-chains.md`.
- **Delivered since the report** (wave run, per the area plan): work-window strip with wrap-around, alert ranking/dedupe/critical floor, HUD deadline pin, herd care-due card.
- **Still open:**
  - The test-weight gauge is calibrated for a 60 lb/bu crop: `inspectionGauges` renders test weight with `max: 60` and a warning below 54 (`src/_astro/src/game/lot-quality.ts:282-291`). Oats' catalog weight is 32 lb/bu (`src/farmbench/catalog/data/grain-handling.json`), so the gauge reads a permanent warning and teaches the wrong scale.
  - Seed is quoted per acre but bought in bushels: the crop card shows `2.5 bu/ac` (`crop-desk.tsx:230-237`) and the plant preview never states the bushels debited or the 32 lb/bu conversion.
  - The nurse crop exists only in the engine: `oats_nurse` (`intercropping.ts:64-70`) and `plant_intercrop` (`registry.ts:160`) have no action in `action-catalog.ts`, and no UI explains that terminating a companion yields no grain or straw.
  - Straw has no UI object: the catalog flags `straw_yielding` (`src/farmbench/catalog/data/crops/oats.json`), storage has a forage class with an 18% bale band (`lot-quality.ts:757-796`), but no oats screen shows bales or a straw estimate.
  - High-airflow storage is not a decision: the bin shows `ventilationOn` as a fact (`lot-quality.ts:421-423`) with no action, cost or effect over time.
  - Mould grade and feed/milling outlets are absent from the sale path: `GrainSaleWizard` offers the same channels to every crop (`src/_astro/src/components/game/grain-sale-wizard.tsx:35-38`, `:126-149`).
  - The 4.4 °C base is engine data (`observe-views.ts:2755`) with no label in the UI, so a student cannot connect the frost gate to the crop's own base.
  - `TurnContext.fields` and `.crops` are `readonly unknown[]` (`protocol.ts:1191-1219`), so `crop-desk.tsx:78-98` guesses keys and cannot read the base temperature, stand or harvest window.
  - The journal has no oats vocabulary for "Harvest at 15.8% - feed grade" (`language.ts:3-38`).
- **Verification:** 2026-12-13 wave audit (area plan wave status); not spot-checked in source in this pass.

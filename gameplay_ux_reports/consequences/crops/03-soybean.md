# Soybean - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/crops/03-soybean.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - a student can plant, stress, harvest and sell soybeans through the generic Crop desk, Field desk, Storage desk and Market desk, and the engine already banks the 40 lb/ac N credit and publishes shatter and pollination loss, but there is no soybean field page, rotation-credit card, pollination card, combine-speed trade-off, food-grade gate or credit history line.

## What the prompt asks for

- A soybean field page: field id, stand stage/GDD, plant date, pod-fill water status, light pollination exposure, soil N and weed seedbank, seed stock and opening NAV.
- A rotation-credit card that previews the successor crop's 40 lb/ac N and +2% quality with a pending / posted / void status tied to this field's outcome.
- A pollination card: light sensitivity, hive distance, and the bloom-spray warning beside the hive booking.
- A harvest card: estimated moisture, the 0.5 bu/ac shatter rule, cracked-seed risk, the Sep 25-Nov 15 window, and combine speed as a visible player choice.
- A food-grade gate: identity requirements, the lot's current status and the fallback crush price, with no relabelling after a moisture or grade failure.
- A grain bin page: moisture, heat, mould risk and days held, with dry and aerate actions.
- A history tab: every crop event plus the credit line and where the credit went.
- A soybean empty state: "No soybean field yet. Plant beans from the Crops desk; the next crop will thank you."
- Breakfast-to-dinner warnings: late window, frost or sprout risk, bloom spray near hives, low pod fill, wet bin, food-grade refusal.
- Honest labels: projected shatter and drydown are estimates; the settled ticket is not.
- Every refusal keeps the lot selected and names the next valid outlet.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Soybean field page: stage, pods, moisture, N, weed seedbank, opening NAV | partial | partial | no | `CropDesk` renders one generic "Field conditions" grid; `fieldStress` shows at most seven chips from stage, GDD%, soil temp/water, rain, compaction, tillage and crust (`src/_astro/src/game/crop-plan.ts:71-174`, used at `src/_astro/src/components/game/crop-desk.tsx:984-989`). No pod count, stand, N sufficiency or seedbank. |
| Rotation-credit card: 40 lb/ac N, +2% quality, pending / posted / void | no | no | partial | The engine banks the soybean credit only when the previous crop was not soybean (`src/farmbench/engine/crop-completion-harvest.ts:608-640`) and publishes `nitrogenCreditKgHa` on the harvest record (`:1430-1440`). The UI only shows a `rotationHint` note "legume N credit possible" from a hardcoded legume set (`crop-plan.ts:190`, `:216-247`) and the rotation verdict in field history (`crop-desk.tsx:1039-1067`). No pending/posted/void status. |
| Pollination card: light sensitivity, hive distance, bloom-spray warning | no | no | no | The engine computes `pollination` as a yield limiter and `pollinationPct` in the quality split (`src/farmbench/engine/observe-views.ts:2618-2628`, `:2726-2728`). The apiary desk is only read generically (`src/_astro/src/components/game/neighbours-desk.tsx:285-290`); the pest triage wizard adds a bloom/hive note only (`src/_astro/src/components/game/pest-triage-wizard.tsx:185-202`). No field-level exposure band or hive distance. |
| Harvest card: moisture, shatter rule, cracked seed, Sep 25-Nov 15 window | partial | partial | no | `harvestReadiness` reports stage, GDD% and a moisture-above-15% line only (`crop-plan.ts:292-351`, shown at `crop-desk.tsx:1095-1142`). The engine has a soybean-specific shatter function (`crop-completion-harvest.ts:588-600`) and an `explain` limiter `shatter-loss` (`observe-views.ts:2567-2571`), none of it read by the frontend. |
| Combine speed as a visible trade-off | no | no | no | `harvest` is a catalog action with only machine and operator as extra inputs (`src/_astro/src/game/action-catalog.ts:135-143`); no speed, header or shatter preview exists in the action dialog (`src/_astro/src/components/game/action-dialog.tsx:152-216`). |
| Food-grade gate with identity status and fallback price | partial | partial | partial | Saleable lots carry grade, grade discount and net quote (`src/_elysia/app/src/protocol.ts:647-677`), and quality detail shows the haircut (`src/_astro/src/components/game/market-depth.tsx:100-212`, `src/_astro/src/game/lot-quality.ts:37-244`). Sale channels are the generic spot/co-op/direct list (`src/farmbench/catalog/data/markets/markets.json`); no identity-preserved outlet, gate list or fallback line. |
| Grain bin page: moisture, heat, mould risk, days held | partial | partial | partial | The storage passport shows moisture, grade, holding temp/RH, held days, wet holding and mycotoxin (`src/_astro/src/game/lot-quality.ts:354-452`; `src/_astro/src/components/game/storage-desk.tsx:82-141`) and the risk table lists window and heating flags (`storage-desk.tsx:376-447`). Grain guidance has a per-crop safe moisture band (`lot-quality.ts:648-658`, soybean 13%). No spoilage-to-date or aeration cost preview. |
| History tab with the credit line | partial | partial | no | Field history shows four seasons, distinct crops, diversity and rotation reasons (`crop-plan.ts:447-503`; `crop-desk.tsx:1039-1067`), and the journal stores turn entries client-side (`src/_astro/src/game/language.ts:66-153`). No credit ledger, no destination of the credit. |
| Preview before commit for spray, harvest and sale | partial | partial | partial | `ActionDialog` has Details then Review with the engine dry-run, settlement ticket and a ticket-adds-up check (`action-dialog.tsx:133-151`, `:251-354`; `src/_astro/src/components/common/game-flows.tsx:102-136`). The preview is generic details, not pod fill, shatter or credit consequence. |
| Plain-language journal line after commit | partial | partial | no | `OutcomeBanner` maps codes to words (`language.ts:3-38`; `src/_astro/src/components/game/outcome-banner.tsx:34-83`), but there is no soybean event vocabulary such as "Combine at 5.5 mph: 0.5 bu/ac shatter". |
| Estimates labelled apart from settled values | no | no | no | Harvest reasons and stress chips print raw numbers without an estimate style (`crop-plan.ts:292-351`, `:71-174`); only the market quote footer says final settlement comes from the elevator ticket (`market-depth.tsx:207-212`). |
| Soybean-specific empty state | no | no | no | The desk shows "No fields reported." (`crop-desk.tsx:978-980`), not the soybean copy. |

Legend: yes = the surface covers it; partial = some data or step exists but the crop-specific decision is missing; no = nothing today. Evidence cites the current source.

## Gaps

- There is no per-crop field page: `CropDesk` (`src/_astro/src/components/game/crop-desk.tsx:735`) is one long generic stack, and selecting a field only changes the harvest-readiness and loss panels (`:760-775`).
- `fieldStress` (`src/_astro/src/game/crop-plan.ts:71`) discards most of the field observation: pod fill, seedbank, N, pollination and the credit are never shown even when the engine publishes them.
- The engine's per-field `explain` block (yield limiters with magnitude and source, `qualitySplit`, `pollinationPct`) is projected at `src/farmbench/engine/observe-views.ts:3312-3315` and returned at `:2719-2730`, but no module under `src/_astro/src` reads `explain`.
- The N credit has no UI ledger: `rotationHint` says "legume N credit possible" for any legume predecessor (`crop-plan.ts:190`, `:244`) and cannot show whether the credit posted, was voided by a failed stand, or was consumed by the successor.
- Combine speed and header are machine fields (`headerId` at `src/_elysia/app/src/protocol.ts:1035`), but the harvest form (`action-catalog.ts:135-143`) exposes neither, and no shatter estimate is previewed.
- Food-grade identity is absent from the sale path: `SaleableLotView` has grade and discount but no identity program (`protocol.ts:647-677`), and `GrainSaleWizard` only offers channel buttons (`src/_astro/src/components/game/grain-sale-wizard.tsx:126-168`).
- Bloom-spray harm is a note in the pest wizard only (`pest-triage-wizard.tsx:192-202`); the spray action's label checks (`crop-desk.tsx:507-563`) do not mention pollinators.
- `TurnContext.fields` and `.crops` are `readonly unknown[]` (`protocol.ts:1191-1219`), so the Crop desk guesses key names (`crop-desk.tsx:78-98`) instead of reading a typed contract.
- The Guided season wizard has no crop identity: field then operation only, with a generic preview (`src/_astro/src/components/game/crop-season-wizard.tsx:43-152`; `src/_astro/src/game/season-plan.ts:30-109`).

## Proposed UX

- **Soybean field page (Crops desk):** selecting a soybean field opens a focused page with a header (stage, GDD of 1,200, stand against 0.875, pod fill, moisture, soil N, weed seedbank) and tabs Home, Plant, Protect, Harvest, Bin, Credit, History.
- **Stage strip:** a compact bean glyph sequence (plant → flower → pod fill → maturity) with the current node filled and "GDD to next stage" as an estimate chip; completed nodes get a check glyph plus text.
- **Rotation-credit card:** one card owns the credit. It reads "Successor gets 40 lb/ac N and +2% quality" with a status pill Pending (while the stand is growing), Posted (after harvest, with the successor field named), or Void (stand failed, with the reason). A link opens the successor field page so the credit is never double-counted.
- **Pollination card:** a three-band exposure strip (light / moderate / strong) with the hive count and distance from the apiary record, plus a bloom-window line. When a spray is planned in bloom, the card shows "Hives adjacent: bee hazard" with a Move hives or Spray outside bloom choice.
- **Harvest card:** estimated moisture (estimate chip), a shatter gauge that moves with combine speed (4.5 → 6.5 mph) showing "0.5 bu/ac at 5.5 mph" before commit, cracked-seed risk, the Sep 25-Nov 15 window with days left, and one Harvest button that carries the chosen speed into the form.
- **Food-grade gate:** a checklist of identity requirements (crop, grade, moisture, storage, non-GMO/high-oleic if contracted) with pass/fail marks; a failed item explains the fallback crush price and keeps the lot selected. Once a lot fails, the food-grade outlet is disabled with the reason, never relabelled.
- **Bin page:** lot rows with moisture against the 13% soybean safe line, heat risk, mycotoxin index, days held and an Aerate or Dry action with cost preview.
- **Credit history:** the History tab chains planted → sprayed → harvested → dried → sold, and appends the credit line "40 lb/ac N posted to F-3 corn (year 2)" or "credit voided: stand failed".
- **Warning cards:** one anatomy for every warning - icon, plain cause, magnitude with units, deadline, one enabling action, and a "what happens if I wait" line.
- **Primary flow:** farm map → soybean field tile → field page → amber pollination or credit warning → enabling action → preview (cost, shatter, credit consequence) → confirm → result strip with deltas → journal line → back to the page with the warning cleared or deepened.

## Data and server needs

- Add a typed `FieldView` wire contract (crop id, stage, gddFraction, stand, pod fill, soilWater plus band, soil N, weed seedbank, pollination band, credit status) instead of `readonly unknown[]` at `src/_elysia/app/src/protocol.ts:1199`.
- Type and consume the existing `explain` projection (`yieldLimiters`, `qualitySplit`, `pollinationPct`) from `observe-views.ts:2719-2730`.
- Project the soybean N credit as a first-class desk record with `sourceFieldId`, `successorFieldId`, `status` and `lbAc`, sourced from the harvest bank at `crop-completion-harvest.ts:608-640`, not recomputed in the UI.
- Expose pollination exposure (hive proximity, bloom window, bee hazard) from the apiary seams (`src/farmbench/engine/bees.ts:459-495`) in the field projection.
- Extend the crop catalog projection (`src/_elysia/app/src/sessions/observation.ts:1150-1167`) with planting and harvest windows, N credit, price, GDD target and base temperature.
- Carry header and combine-speed fields into the harvest tool schema and its preview details.
- Put write results and refusal codes into `InboxEntryView` (`protocol.ts:1179-1189`) so the journal can show them after the turn.

## Accessibility

- Keyboard path: farm map field group (`role="button" tabIndex={0}`, `src/_astro/src/components/game/farm-board.tsx:181-234`) → field page → action → `ActionDialog` (focus trap, `action-dialog.tsx:64`, `:94-101`) → Review → Do it.
- Pollination band, food-grade status and credit status are icon plus text, never colour alone; the existing stress chips already pair label and value (`crop-desk.tsx:150-159`).
- Numbers in bu/ac, lb/ac of N, %, ¢/bu and bu, tabular; the credit is always shown in lb/ac, never as a vague bonus.
- The pod-fill and credit count-ups freeze under `prefers-reduced-motion` (the global rule already disables `fb-rise`, `src/_astro/src/styles/global.css`); the final number remains.
- Plain copy for shatter, cracked seed, high-oleic, identity-preserved and bloom, with first-use glossary tooltips (`src/_astro/src/game/glossary.ts:18-118`).
- Hive markers carry a text label and a shape, not just a position.

## Player mental model and learnability

- **Prerequisites:** beans fix nitrogen and leave a credit; pollination is light but real; a fast combine loses grain; wet beans spoil.
- **Likely misconception:** "the credit is automatic." The successor's card must show pending, posted or void and name the source field.
- **First success:** harvesting a clean lot and seeing the credit post to next year's corn on the successor card.
- **Teaching order:** plant window → pollination and hives → combine speed and shatter → moisture and storage → food-grade gate → rotation credit → consecutive-bean pressure.
- **Safe practice:** Practice mode with a fixed seed; a food-grade lot can be routed to crush without a penalty beyond the price, and the shatter preview can be tried at several speeds before commit.

## Usability risks

- **The credit is assumed and double-counted** - prevention: one card owns the credit and shows its source field; recovery: history reconciles it to a single posting line.
- **A wet lot is relabelled food grade** - prevention: the gate reads moisture, grade and identity together and disables the outlet; recovery: every outlet refuses or discounts the same lot, and the next valid outlet is named.
- **Combine speed is hidden in a submenu** - prevention: the harvest card exposes the shatter trade-off before the form; recovery: the ticket itemises shatter and cracked seed.
- **Pollination reads as binary** - prevention: show exposure as a band with hive distance; recovery: the hive booking explains the change and the journal names the shortfall.

## Emotional experience and pacing

- **Before:** quiet confidence - beans are the reliable rotation crop.
- **During:** attention to pod fill, hives and the combine setting, with a knot at the bloom spray.
- **After:** satisfaction when the credit posts; a sting when food grade is refused, softened by a clear fallback.
- **Peak and ending:** the peak is the successor's credit card turning from Pending to Posted; the ending is the year-boundary rotation review. Remove complacency, keep the reward.

## Juice and feedback moments

- **Credit posts** (level 3): the successor card fills with 40 lb/ac N and +2%, one clean count-up to the settled values; reduced motion: final numbers only; sound: a low warm tone, opt-in.
- **Hives arrive** (level 2): a small hive marker slides to the field edge and the pollination band lifts one step; reduced motion: static marker and band; sound: soft buzz, opt-in.
- **Food-grade ticket** (level 3): the premium and deductions settle on one ticket with the fallback struck through; reduced motion: final ticket; sound: one bright chime, opt-in.

## Open questions

- Should the N credit be shown on this year's card or only on the successor's?
- How much combine-speed detail is teachable before it feels like tuning a spreadsheet?
- Does a food-grade refusal teach identity preservation better than the premium does?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The rotation card shows the 40 lb/ac credit and +2% quality as pending, posted or void.
- [ ] The harvest card shows the shatter trade-off before the combine speed is committed.
- [ ] A bloom spray near hives shows the pollination hazard.
- [ ] A food-grade lot cannot be relabelled after a moisture or grade failure.
- [ ] The credit and the consecutive-bean pressure survive the year boundary without double-posting.

## Core dependencies (out of scope)

- The N credit, rotation quality and pathogen pressure are engine agronomy (`src/farmbench/engine/crop-completion-harvest.ts`, `field-history.ts`); the UI displays them.
- Pollination sensitivity and the bee hazard factor are engine models (`bees.ts`); the UI reads the published factors.
- Food-grade identity gates, grade discounts and settlement are engine and catalog truth; the UI reconciles the ticket.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.

## Progress (2026-12-13)

- **Ledger:** **Partially supported** · status `open` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-01-consequence-chains.md`.
- **Delivered since the report** (wave run, per the area plan): work-window strip with wrap-around, alert ranking/dedupe/critical floor, HUD deadline pin, herd care-due card.
- **Still open:**
  - There is no per-crop field page: `CropDesk` (`src/_astro/src/components/game/crop-desk.tsx:735`) is one long generic stack, and selecting a field only changes the harvest-readiness and loss panels (`:760-775`).
  - `fieldStress` (`src/_astro/src/game/crop-plan.ts:71`) discards most of the field observation: pod fill, seedbank, N, pollination and the credit are never shown even when the engine publishes them.
  - The engine's per-field `explain` block (yield limiters with magnitude and source, `qualitySplit`, `pollinationPct`) is projected at `src/farmbench/engine/observe-views.ts:3312-3315` and returned at `:2719-2730`, but no module under `src/_astro/src` reads `explain`.
  - The N credit has no UI ledger: `rotationHint` says "legume N credit possible" for any legume predecessor (`crop-plan.ts:190`, `:244`) and cannot show whether the credit posted, was voided by a failed stand, or was consumed by the successor.
  - Combine speed and header are machine fields (`headerId` at `src/_elysia/app/src/protocol.ts:1035`), but the harvest form (`action-catalog.ts:135-143`) exposes neither, and no shatter estimate is previewed.
  - Food-grade identity is absent from the sale path: `SaleableLotView` has grade and discount but no identity program (`protocol.ts:647-677`), and `GrainSaleWizard` only offers channel buttons (`src/_astro/src/components/game/grain-sale-wizard.tsx:126-168`).
  - Bloom-spray harm is a note in the pest wizard only (`pest-triage-wizard.tsx:192-202`); the spray action's label checks (`crop-desk.tsx:507-563`) do not mention pollinators.
  - `TurnContext.fields` and `.crops` are `readonly unknown[]` (`protocol.ts:1191-1219`), so the Crop desk guesses key names (`crop-desk.tsx:78-98`) instead of reading a typed contract.
  - The Guided season wizard has no crop identity: field then operation only, with a generic preview (`src/_astro/src/components/game/crop-season-wizard.tsx:43-152`; `src/_astro/src/game/season-plan.ts:30-109`).
- **Verification:** 2026-12-13 wave audit (area plan wave status); not spot-checked in source in this pass.

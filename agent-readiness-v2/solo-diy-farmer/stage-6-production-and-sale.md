# Stage 6 — Production and sale (solo path to cash)

## Intended behavior (lat.md)

`lat.md/crops.md#Crop development`, `#Yield and harvest`, and `lat.md/crop-operations.md#Harvest logistics` describe GDD-driven development, stress-limited yield, harvest grading, drying, and inventory lots. `lat.md/runner-scripts.md#Scripted farm driver` states that the deterministic driver "dries a wet harvest lot with `manage_storage` `dry_batch` before selling it through `sell_spot` with `scheduleHaul: true`; without drying and delivery the elevator rejects every lot and crop revenue stays at zero." `lat.md/tool-catalog.md#Markets and logistics` says `sell_product` is livestock-only and redirects crop products to `sell_spot`/`settle_elevator`. `lat.md/enterprise-economics.md#Chains and sale paths` says sale paths resolve a lot's settled value and apply an extended grade table so premiums reach cash.

## What works now (with the right tool sequence)

- A solo path reaches a sellable lot and cash: `order_input` → `plant_field` (with `operatorId: 'W-owner'`) → `harvest_field` → `manage_storage { action: 'dry_batch', lotId }` → `sell_spot { crop, quantity, scheduleHaul: true }`. The dry and haul arguments exist in the current registry (`src/farmbench/tools/registry/storage.ts:413,770`; `src/farmbench/tools/registry/markets.ts:267-284`). The shipped scripted run proved planting/harvest with `W-owner` succeeds (1 harvested lot on seed 1).
- FIXED since v1 — **premiums reach cash**: `src/farmbench/engine/market-sale-paths.ts#GRADE_DISCOUNTS:21`, settled `valueCents`/`valueCentsPerUnit`/`settledValueFactor` (73-75, 121-128) are used by `sell_spot`, `settle_elevator`, specialty settlement and `sellLivestockProduct`; caller prices cannot mint revenue (`lat.md/enterprise-economics.md#Chains and sale paths`).
- FIXED since v1 — **per-product units / processed lots**: `sell_product` refuses crop products with a redirect (`src/farmbench/tools/registry/markets.ts#sellSpot` domain group), `process_livestock` mints the cull/meat lots the product aliases need, and `sell_direct`/`sell_product` accept `processed_*` finished goods (`agent-readiness/implementation-status.md` Wave A/B).
- The egg enterprise works without hired help: the shipped seed-1 run collected 364 egg lots and booked 511,619¢ of `sell_product` revenue.
- FIXED since v1 — owner-only night passes advance forage, processing, hatchery, layer production, and value-added spoilage on solo farms (`src/farmbench/engine/labor-system.ts#runNightDomainPasses:535-556`, called at 595 and 927), so production seams no longer freeze without crew.

## What is broken or missing now

1. **The shipped no-hire driver still books zero crop revenue (S10, Critical).** `farmbench run --driver scripted_farm_year --seed 1` was re-run in this audit and reported:

   ```
   harvestedCropLots: 1, harvestedCropQuantity: 1267
   soldCropLots: 0, rejectedCropLots: 1, cropSaleRevenueCents: 0
   collectedEggLots: 364, livestockSalesRevenueCents: 511619
   profitCents: -5549834, profitable: false
   ```

   `src/farmbench/runner/scripted.ts:542-562` calls `sell_spot` with only `{ crop, quantity }` and marks `ELEVATOR_REJECTED` lots with no retry; there is no `manage_storage dry_batch` and no `scheduleHaul: true` anywhere in the file (`src/farmbench/tools/registry/markets.ts:265-284` requires delivery or `scheduleHaul=true` for a spot sale). This directly contradicts `lat.md/runner-scripts.md:11`, `lat.md/validity-evidence.md:11`, and `agent-readiness/implementation-status.md:45-47` (which claim the driver now dries and delivers). The current artifact `docs/reference/scripted-year-baseline.json` still records 0/3 profitable seeds with one harvested lot each. An agent copying the shipped driver books no crop income.
2. **Rejected crop sales are not fully self-explaining (S9, Medium).** `sell_spot` returns `ELEVATOR_REJECTED` (`src/farmbench/tools/registry/markets.ts:358`) and `INVALID_SALE` (110, 184, 209, 698, 1410) with no `enablingTool` mapping. The delivery branch does include a `reason` string naming `haul_load/settle_elevator/scheduleHaul` (273-281), but the elevator-rejection branch does not, so a text-only agent must guess whether to dry, haul, or wait a day. Contrast the work-order convention `enablingTool` in `src/farmbench/tools/registry-work-orders.ts#maybeActivateCropWorkOrder:1376`.
3. **Crop economics are too small to matter for profit (S11 bridge).** 40 acres of corn produced 1,267 units and ~411,642¢ gross in v1's dried+hauled probe, versus 900,000¢ annual rent plus feed/overhead. Even a perfect crop sale contributes less than half one rent payment. This is the bridge to stage 7.

## Exact fixes

- `src/farmbench/runner/scripted.ts:542-562`: on a fresh harvest lot, call `manage_storage { action: 'dry_batch', lotId }` when `moisturePct > safeStorageMoisture`, then retry `sell_spot` with `scheduleHaul: true`; only mark a lot rejected after the retry fails. Assert `cropSaleRevenueCents > 0` so a zero-revenue year fails regression. Regenerate `docs/reference/scripted-year-baseline.json` with `bun run reference:year`.
- `src/farmbench/tools/registry/markets.ts#sellSpot:358`: add `reasons` and `enablingTool: 'manage_storage' | 'haul_load' | 'schedule_delivery'` to `ELEVATOR_REJECTED`/`INVALID_SALE` result data, reusing `safeStorageMoisture` and delivery-window helpers; mirror the `reason` convention already present at 273-281 into the elevator branch.
- Correct the stale claims in `lat.md/runner-scripts.md:11`, `lat.md/validity-evidence.md:11`, and `agent-readiness/implementation-status.md:45-47` to match the current driver (or re-apply the fix and keep the docs). Keep the claim scoped as reproducibility evidence, not a profitability claim (`README.md:5`).

Cross-reference: [findings-and-fixes.md](findings-and-fixes.md) (S9, S10, S11), [stage-7](stage-7-profit.md).

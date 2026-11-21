# Stage 6 — Production and sale (solo path to cash)

## Intended behavior (lat.md)

`lat.md/crops.md#Crop development` / `#Yield and harvest` and `lat.md/crop-operations.md#Harvest logistics` describe GDD-driven development, stress-limited yield, grading, drying, and inventory lots. `lat.md/runner-scripts.md#Scripted farm driver` says the deterministic driver dries a wet lot with `manage_storage dry_batch` before `sell_spot` with `scheduleHaul: true`; without drying/delivery the elevator rejects every lot. `lat.md/tool-catalog.md#Markets and logistics` says `sell_product` is livestock-only and redirects crop products. `lat.md/enterprise-economics.md#Chains and sale paths` says sale paths resolve a lot's settled value and an extended grade table so premiums reach cash.

## What works now (verified with the right tool sequence)

- A solo path reaches a sellable lot and cash: `order_input` → `plant_field` (`operatorId: 'W-owner'`, probe produced `WO-001`) → `harvest_field` → `manage_storage { action: 'dry_batch', lotId }` → `sell_spot { lotId, crop, quantity, scheduleHaul: true }`. The shipped seed-1 driver now proves this end to end (below).
- FIXED since v2 — **the shipped no-hire driver books crop revenue.** Re-run this audit: `farmbench run --driver scripted_farm_year --seed 1` reports `harvestedCropLots: 1`, `harvestedCropQuantity: 1267`, `soldCropLots: 1`, `rejectedCropLots: 0`, `cropSaleRevenueCents: 439926`, `collectedEggLots: 364`, `livestockSalesRevenueCents: 496332`, `profitCents: -5634594`. `src/farmbench/runner/scripted.ts:563-603` now dries wet lots (up to 12 `dry_batch` attempts), retries `sell_spot` with `scheduleHaul: true` (up to 3 attempts), and only marks a lot rejected after retries. This closes v2 S10 and matches `lat.md/runner-scripts.md:11`.
- FIXED since v2 — **rejected crop sales are self-explaining.** `ELEVATOR_REJECTED` now returns `enablingTool: 'manage_storage'`, `action: 'dry_batch'`, and `targetMoisturePct` (`src/farmbench/tools/registry/markets.ts:363-376`), mirroring the work-order `enablingTool` convention. This closes v2 S9.
- FIXED since v1 — **premiums reach cash and caller prices cannot mint revenue** (`src/farmbench/engine/market-sale-paths.ts#GRADE_DISCOUNTS`, settled lot value; `lat.md/enterprise-economics.md#Chains and sale paths`). `sell_product` refuses crop products with a redirect; `process_livestock` mints the cull/meat lots its aliases need.
- The egg enterprise works without hired help (364 egg lots collected and sold on seed 1). Owner-only night passes advance layer production, forage, processing, hatchery, and value-added spoilage (`src/farmbench/engine/labor-system.ts#runNightDomainPasses:535-556`).
- **Owner exposure is recorded on the real harvest work** through the dispatcher choke (stage 4), so the production loop also feeds injury risk.

## What is broken or missing now

1. **Crop economics remain too small to make the year profitable (bridge to S11).** One 40-acre corn lot settled for 439,926¢ and eggs for 496,332¢ (~936k¢ combined) against 900,000¢ annual rent plus feed/fuel/wear/insurance/interest. Even a perfect crop sale cannot clear fixed costs on one person's output. This is an economics-calibration issue, not a wiring defect.
2. **`lat.md/validity-evidence.md:11` still contradicts itself (S12).** The same line says the scripted baseline is "profitable on one of the three seeds" and later "the regenerated reference is unprofitable on all three seeds." The current artifact is 0/3 profitable; `lat.md/runner-scripts.md:11` is now accurate about drying/hauling.

## Exact fixes

- Economics calibration lives in stage 7 / S11; do not patch sale code to force profit.
- `lat.md/validity-evidence.md:11`: remove the stale "profitable on one of the three seeds" clause and keep the accurate "unprofitable on all three seeds" statement. Re-state the reference as reproducibility evidence, not a profitability claim (`README.md:5`).
- Optional regression assertion in the scripted driver: `soldCropLots >= 1 && rejectedCropLots === 0 && cropSaleRevenueCents > 0` so a future omission fails fast.

Cross-reference: [findings-and-fixes.md](findings-and-fixes.md) (S9, S10, S11, S12), [stage-7](stage-7-profit.md).

# Stage 2 — Stone scoring

The agent needs a stony field's bruise dockage to be computed at harvest and reflected on the lot it will sell. `stoneBruiseDockagePct` is genuinely called by the running season and its `1 − dockage` factor multiplies both the lot's value-per-unit and its harvested quantity — so the mechanic is *not* the dead seam the prompt suspected. However, it applies only to `potato`/`sugar_beet`, is never stored as a named lot field, and is absent from `harvestReport`, so an agent cannot read or reconcile the dockage it was charged.

## What works

- `stoneBruiseDockagePct(stoneLoad)` returns `load × 0.04`, capped at 0.12, from a clamped 0..3 load (`src/farmbench/engine/soil-grading.ts#stoneBruiseDockagePct:179-182`; re-exported through `soil.ts:1317`).
- **Live caller:** `crop-completion.ts:893-895` computes `stoneDockage = STONE_SENSITIVE_CROPS.has(crop.id) ? stoneBruiseDockagePct(field.stoneLoad) : 0`; `STONE_SENSITIVE_CROPS = {potato, sugar_beet}` (`soil-grading.ts:173-176`). [[lat.md/enterprise-economics#Varieties and soil grading]]
- The dockage changes two settlement inputs: `settledValueFactor` includes `(1 - stoneDockage)` (`crop-completion.ts:1067-1075`) and `harvestedQuantity` is multiplied by `(1 - stoneDockage)` (`:1081-1085`). `harvestToInventory` then sets `valueCents = quantity × valueCentsPerUnit` (`harvest.ts#harvestToInventory:345,361-377`), so the lot carries a smaller book value. [[lat.md/crops#Yield and harvest]]
- Unit tests verify monotonicity and the 0.12 cap (`tests/unit/engine/soil-tillage-nutrients.test.ts:290-306`, `soil-planting-rewards.test.ts:290`), so the helper's arithmetic is proven even though integration is thin.

## What is broken or missing for an AI agent

- **The dockage is not stored or reconciled.** `harvestToInventory`'s `HarvestLotInput`/`InventoryLot` have no `stoneDockage` field (`harvest.ts:13,50,333-377`), and `baseLot.harvestReport` (`crop-completion.ts:1105-1154`) lists rotor loss, cracked grain, crust/replant, infection, residue, compaction and lime but **no stone dockage**. The agent sees a lower quantity/value but cannot attribute it to stone, so it cannot verify that its stone-picking investment paid off. (F-05)
- **Crop coverage is narrow.** Only `potato` and `sugar_beet` are stone-sensitive (`soil-grading.ts:173-176`); a stony `corn`/`soybean` field gets `stoneDockage = 0`, so the persona's "root-crop value" edge cannot be exercised on the default crop mix.
- **Book value is docked twice.** `valueCentsPerUnit` already embeds `1 − stoneDockage` (`crop-completion.ts:1102-1104`) and `harvestedQuantity` embeds it again (`:1081-1085`); `harvestToInventory` multiplies the two (`harvest.ts:361`). The lot's `valueCents` therefore falls by roughly `dockage²` while a later cash sale docks once (stage 3), so NAV overstates the loss relative to cash. (F-05)
- **The companion grading helpers are dead.** `stoneQualityFactor` (`soil-grading.ts:162-170`), `compactionYieldFactor` (`:125-130`), `limeStalenessYieldFactor` (`:270-272`) and the combined `soilGradingQualityFactor` (`:288-296`) have no production caller — only `tests/unit/engine/w2-soil-water-nutrient-physics.test.ts:33-37,285-309`. The engine does not use the single published "soil grading" factor; it hand-rolls `stoneDockage` at harvest. (F-07)
- **No stony field exists for a tool agent.** With `field.stoneLoad` undefined (production never sets it), `stoneBruiseDockagePct(undefined)` returns 0 (`soil-grading.ts:180`). The dockage is live code on a dead input. (F-01)

## How to fix

- Persist `stoneDockage` and the originating `stoneLoad` on `HarvestLotInput`/`InventoryLot` (`harvest.ts:13,50`) and echo them in `harvestReport` (`crop-completion.ts:1105-1154`) so the sale result can reconcile price/quantity against the stone charge.
- Apply the dockage once: either use the docked quantity with an undocked per-unit value, or keep per-unit value docked and pass undocked quantity; add a property test asserting `lot.valueCents ≈ marketPrice × (1 − dockage) × baseQuantity`.
- Route `soilGradingQualityFactor` through the `settledValueFactor` product (or delete its dead members) so there is one published grading curve rather than a hand-rolled `stoneDockage` plus four test-only helpers.
- Wire a production `stoneLoad` source (F-01) and extend `STONE_SENSITIVE_CROPS` if root-crop coverage is meant to include all lifted crops.

## Evidence

Source-verified caller chain: `soil-grading.ts:173-182` → `crop-completion.ts:893-895,1067-1085,1102-1104` → `harvest.ts:333-377` → `market-sale-paths.ts#settledLotPriceCents:109-192`. Dead-helper chain: `soil-grading.ts:125-130,162-170,270-272,288-296` referenced only by `tests/unit/engine/w2-soil-water-nutrient-physics.test.ts:33-37,285-309`. Runtime seeded probe unavailable (probe exited 1), see folder README. [[lat.md/validity-evidence#Baselines]]

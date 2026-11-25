# Stage 2 — Stone scoring

The agent needs a stony field's bruise dockage computed and stored on the lot. **Works for computation, weak for storage:** `stoneBruiseDockagePct` is live at harvest and folds into both the settled value and the quantity, but there is no dockage line item on the lot or the harvest report, and the book value applies it twice.

## What works

- `stoneBruiseDockagePct(stoneLoad)` (`src/farmbench/engine/soil-grading.ts:179-182`) returns `load × 0.04` capped at 0.12 for loads 0–3; `STONE_SENSITIVE_CROPS = {potato, sugar_beet}` (`:172-176`) bounds which crops pay the full dock.
- `crop-completion.ts:911-912` computes `stoneDockage = STONE_SENSITIVE_CROPS.has(crop.id) ? stoneBruiseDockagePct(field.stoneLoad) : 0` from the harvest work order's field. The value is applied to `settledValueFactor` (`:1087-1095`) and to `harvestedQuantity` (`:1103-1108`). [[lat.md/crops#Yield and harvest]]
- `initialStoneLoadForTexture` (`soil-grading.ts:147-159`) provides the seed-driven load, and `stone_pick` reduces it at `src/farmbench/engine/crop-operations.ts:1182` (also committed through the zone path at `src/farmbench/engine/scheduler/zone-commit.ts:149`). [[lat.md/enterprise-economics#Varieties and soil grading]]

## What is broken or missing for an AI agent

- **F-04:** `harvestToInventory` (`src/farmbench/engine/harvest.ts#harvestToInventory`) computes book value from quantity × per-unit value, both of which already carry `(1−stoneDockage)`, so `lot.valueCents` carries the dockage squared. No `stoneDockage`/`stoneLoad` field is persisted on the lot or in `harvestReport` (`crop-completion.ts:1132-1164`).
- **F-06:** the agent cannot see the computed dockage before harvest, and the sale result has no line item that would let it reconcile a lower payout to stone.
- Non-root crops get `stoneDockage = 0` even on stony ground; only the separate rock-damage path applies there (F-03).

## How to fix

1. Apply stone dockage once — preferably to per-unit settled value only — and persist `stoneLoad`/`stoneDockagePct`/`stoneDockageCents` on the lot and harvest report.
2. Echo `stoneDockageCents` in `sell_spot`/`settle_elevator` result data for settlement auditability.
3. Add a seeded test asserting `lot.valueCents ≈ market × quantity × (1−dockage)` for a stony potato field.

## Evidence

`src/farmbench/engine/soil-grading.ts:147-188`; `src/farmbench/engine/crop-completion.ts:911-912,1087-1095,1103-1108,1132-1164`; `src/farmbench/engine/crop-operations.ts:1182`; `src/farmbench/engine/scheduler/zone-commit.ts:149`. [[lat.md/crops#Yield and harvest]] Probe unavailable (shared-mount EIO).

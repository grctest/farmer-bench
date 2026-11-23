# Stage 4 — Condition baseline

The suspected "used baseline drifts as hours accrue" seam is **not** present. `fullConditionValueCents` is a stable field on `MachineState`, seeded at purchase from the used price and at scenario setup from the catalog, and all resale/repair/quote math reads that basis. Wear changes `condition` and `resaleValueCents`, never the basis. The remaining gap is observability and the provisional quality of the used condition constant, not stability.

## What works

- `MachineState.fullConditionValueCents?: number` is declared as the "Stable full-condition value basis; resale and repair quotes scale from it" (`src/farmbench/engine/state/land-state.ts:38-39`); the getter `fullConditionValueCents(machine)` returns that field when present, else derives it once from `resaleValueCents × 100 / condition` (`src/farmbench/engine/machinery.ts:233-240`).
- `resaleValueAtCondition` is the single rescaler: `max(0, round(fullConditionValueCents(machine) × clamp(condition,0,100)/100))` (`machinery.ts:243-255`). It is used by `applyMachineWear` (`:160`), `repairMachine` (`:226`), cold-exposure write-back (`src/farmbench/engine/machinery-system.ts:1015-1017`) and flood damage (`src/farmbench/engine/infrastructure-assets.ts:479-487`, which also writes the basis back explicitly).
- Used purchases stamp both the condition and the basis: `condition: used ? USED_MACHINE_CONDITION : 100` with `USED_MACHINE_CONDITION = 58` (`machinery.ts:275`; `src/farmbench/tools/registry/machinery.ts:400`), `fullConditionValueCents: used ? used_price_cents : costCents` (`:404-406`), and `resaleValueCents = basis × condition/100` (`:407-411`). Opening fleet does the same from the catalog (`src/farmbench/engine/scenario.ts:362-370`).
- The helper has many live callers beyond the sale path: scheduled maintenance quote (`machinery-system.ts:1055-1058`), `repair_machine` (`src/farmbench/tools/registry/machinery-repair.ts:174-178`), shop jobs (`src/farmbench/engine/shop.ts:263`) and non-crop insurance value (`src/farmbench/engine/non-crop-insurance.ts:426`). [[lat.md/machinery-labor#Machinery wear]]

## What is broken or missing for an AI agent

- The baseline is stable but **not visible**: no tool returns `fullConditionValueCents` (`src/farmbench/tools/registry/machinery.ts:209-252`; `observe.ts:1054-1063`), and the schema fallbacks have no `fullConditionValueCents` key in any tool entry (`src/farmbench/tools/input-schema-fallbacks.json`). An agent must trust the repair quote as a proxy for the basis.
- `USED_MACHINE_CONDITION = 58` is a flat catalog-independent constant (`machinery.ts:274-275`); no calibration band or age-linked condition curve is applied at purchase, despite [[lat.md/validity#Calibration and performance]]. A 2000-hour used unit and a 200-hour used unit both arrive at 58.
- `fullConditionValueCents` is optional (`land-state.ts:39`), so any machine introduced without it (e.g. `src/farmbench/tools/registry/machinery.ts:748-749` writes `resaleValueCents:0, fullConditionValueCents:0`) makes the derived fallback return 0 and can pin all future resale/repair math at zero. A zero basis is not rejected by `resaleValueAtCondition` (`machinery.ts:247-254`).
- The docs' claim that this stability "removes low-condition repair NAV compounding" (`lat.md/validity-evidence.md:11`, `lat.md/machinery-labor.md:11`) is directionally right for dealer repair but ignores the half-price yard-repair branch (`registry/machinery-repair.ts:181-184`), which can still be value-accretive (see stage 5).

## How to fix

- Surface `fullConditionValueCents` and `resaleValueCents` in `get_machinery_status` and `buildObservation.infrastructure.machines` (`registry/machinery.ts:209-252`; `observe.ts:695-703,1054-1063`).
- Derive used condition from hours/age via a documented catalog band instead of the flat 58, and add a calibration check under [[lat.md/validity#Calibration and performance]].
- Reject a non-positive `fullConditionValueCents` at write sites (`registry/machinery.ts:748-749` and any importer) or make the getter fall back to `purchaseCostCents` so a zero basis cannot silently zero all resale value.

## Evidence

Source-verified: `land-state.ts:38-39`; `machinery.ts:233-255,274-275`; `registry/machinery.ts:400-411,748-749`; `scenario.ts:362-370`; `machinery-system.ts:1015-1017,1055-1058`; `infrastructure-assets.ts:479-487`; `machinery-repair.ts:174-178`; `shop.ts:263`; `non-crop-insurance.ts:426`. No machine-tool probe was part of the single seed-1 noop run. [[lat.md/machinery-labor#Machinery wear]] [[lat.md/validity-evidence#Baselines]]

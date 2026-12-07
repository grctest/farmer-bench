# Stage 5 — Units and quality per zone

Fixed setup: seed 42, ruleset `realism_v1`, opening "standard diversified farm", 365 days, runtime **not re-probed**.

Goal: trace `fieldZonesYieldFactor`, `dailyQualityProduct`, `withStandTelemetry`; prove a stem/bunch unit is preserved per zone and that no `bu` fallback or root-weight unit converts a flower lot.

## Evidence matrix

| Gate | Status | Evidence | Class |
|---|---|---|---|
| Exposed | n/a (engine-level) | no separate tool; rides the plant/harvest verbs | source-verified |
| Reachable | Yes | zone stand carries `yieldUnit` from the catalog at the live flower caller (`src/farmbench/engine/crop-zone-commit.ts:321-327`, `370-376`) | source-verified |
| Executed | Yes | `plantZone` sets the stand unit (`src/farmbench/engine/crop-zones.ts:544`); `harvestZone` books the lot as `FLOWER_SALE_UNIT` for flowers (`crop-zones.ts:1136`) | source-verified |
| Effective | Yes | flower grade comes from the state-derived snapshot, not grain moisture/test weight (`crop-zones.ts:1092-1114`) | source-verified |
| Observable/recoverable | Yes | `withStandTelemetry` (`crop-zones.ts:1534`) exposes stand telemetry; storage quality carries `flowerQuality` (`crop-zones.ts:1099-1108`) | source-verified |
| Settled/durable | Yes | ornamental `handlingClass` persisted on the lot | source-verified |
| Repeatable/economical | Yes | per-zone acres-weighted yield potential (`src/farmbench/engine/field-zones.ts#fieldZonesYieldFactor`, line 174) | source-verified |

## Stage trace

- Tool/action: implicit in `plant_field`/`harvest_field` zone scope.
- Handler: `plantZone` / `harvestZone`.
- Engine mutation: stand `yieldUnit`, `cumulativeQuality` via `dailyQualityProduct` (`src/farmbench/engine/phenology.ts:740`), lot `storageQuality`.
- Scheduler/Night: quality accrues on the agronomy tick, advances zones via `advanceAllZones` (`lat.md/spatial-realism.md`).
- Persisted state/invariants: flower lot carries integer bunch quantity, flower grade and ornamental storage quality; bushel harvest logs stay zero (`lat.md/flowers.md`).
- Observation/alert: `FLOWER_CUT_STATUS` shows grade and remaining vase life.
- Ledger/NAV: lot value from the bunch reference price and grade discount.

## Findings

- **FZ-02 (Medium):** `plantZone` still defaults `yieldUnit` to `'bu'` when the caller omits it (`crop-zones.ts:544`). The current live flower caller supplies `'bunch'`, so no present run is affected, but any new zone caller that forgets the unit silently creates a bushel-denominated flower stand. The flower contract should be the default for flower ids.
- **FZ-05 (Low):** the flower lot unit is correct at harvest, but conversion helpers `lotQuantityKg` (`src/farmbench/engine/postharvest.ts:215`) and `rawLotQuantityKg` (`src/farmbench/engine/value-added-processing.ts:263`) must be given the product id to convert a bunch; without it they return 0 rather than throwing. That is a safe-but-silent failure.

**Result: partially functional** (units are correct on the live path; the default is a latent bushel fallback).

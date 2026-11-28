# Verification — `grain_dryer` / `DryerState` (current-source re-run, 2026-11-28)

## Method
Direct reads of current `src/` and `lat.md/`. No `bun test`, full check chain, live provider or dispatcher probe. Claims labelled by evidence class.

| Check | Source symbol | Class | Result |
|---|---|---|---|
| Dryer state seam + controller | `drying.ts#DryerState:36-38`; `state/types.ts:543-544`; `automation-effects.ts:388-392,526`; `scenario.ts:83-132` (no grain_dryer structure) | source-verified | PASS (GD-02) |
| Batch math / capacity / cost | `drying.ts#estimateDrying:132`, `#dryerBatchHours:500`, `#dryerBatchFuelGallons:538`, `#dryingCostCents`; `storage.ts:1375` | source-verified | PASS |
| Safe moisture / equilibrium / wet clocks | `drying.ts#safeStorageMoisture:91`, `#aerationEquilibriumMoisturePct:642`; `storage-logistics.ts#advanceWetHoldingClocks:405` | source-verified | PASS |
| Heat threshold 35 °C | `drying.ts#MAX_DRYING_AIR_TEMP_C:1030`, `#heatDamageShare:1053`; `registry/infrastructure.ts:87-97`; `storage.ts:667,731` | source-verified | FAIL vs prompt 60 °C (GD-01) |
| Mycotoxin / bin entry / grade | `drying.ts#mycotoxinRiskIndex:751`, `#binEntryAllowed:1000`; `crop-quality.ts:1863` | source-verified | PASS |
| Automation schema generic keys | `input-schema-fallbacks.json#buy_automation`; `calibrated-livestock.ts:457,477` | source-verified | PASS (GD-03 note) |
| Dryer failure gate; no night wear pass | `storage.ts#dryerIsServiced:286-292`; `machinery.ts:232,266`; no `state.dryer` roll in `machinery-system.ts` | source-verified | FAIL (GD-05) |
| Storm / flood at site | `infrastructure-assets.ts:751,1070`; `registry/infrastructure.ts:802` | source-verified | PASS |
| Repair / storage tools exposed | `machinery-repair.ts:41,561`; `storage.ts#storageToolEntries:1502`; `registry.ts:168` | source-verified | PASS (GD-04 alias) |
| Ledger / scoring / invariant / observation | `ledger.ts:141`; `scoring.ts:968`; `tick.ts:80,103`; `observe.ts:2377` | source-verified | PASS |

## Evidence classes
- **source-verified** — current `src/` during this audit.
- **committed-artifact** — grain-handling/calibration JSON values, dated only.
- **historical** — prior finding IDs only.
- **runtime-probed** — none (probe not authorized).

## Explicit non-probes
No fixed-seed season run; no dryer profitability claim; no runtime second-season calibration/weather memory measurement; no reference/seed inference.

## Now-fixed items (verified against current source)
1. **`estimateDrying` and `dryerBatchFuelGallons` live** — `drying.ts:132,538` with caller `storage.ts:1375`.
2. **Calibration band documented** — `calibrated-livestock.ts:457,477`; `buy_automation` generic keys explicit.
3. **Storm/flood protection reachable** — `infrastructure-assets.ts:751,1070` via `registry/infrastructure.ts:802`.

## Stale claims removed from active findings
"Absent estimateDrying/dryerBatchFuelGallons" and "undocumented buy_automation dryer-key absence" resolved.

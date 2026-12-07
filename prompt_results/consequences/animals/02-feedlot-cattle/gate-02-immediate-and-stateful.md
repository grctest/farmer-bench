# Gate 2 — Immediate and stateful

## Trace tuple

| Element | Detail | Source symbol | Evidence |
|---|---|---|---|
| Trigger | Wrong ration, frozen trough, overdense pen, skipped manure | `advanceHerdForTick` (`livestock-tick.ts:729`) | source-verified |
| Intake | `feedSufficiency`, `waterSufficiency` from usable reserve + pasture | `herdSufficiency` (`livestock-tick-helpers.ts:319-343`) | source-verified |
| Bunk/trough | space share limits intake | `assessBunkSpace` (`livestock-ration.ts:743`), `sizeWater` (`:490`) consumed at `livestock-husbandry.ts:489`, `livestock-tick-helpers.ts:187` | source-verified |
| Thermal | heat intake factor, thermal bands | `heatIntakeFactor` (`livestock-ration.ts:925`), `thermalBandsForDay` (`:1110`) | source-verified |
| Pen condition | gain factor from pen band | `penConditionBand` (`livestock-husbandry.ts:1870`), `penConditionGainFactor` (`:1884`), applied `livestock-tick.ts:884-887` | source-verified |
| Water outage | trough/system failure | `stockWaterOutage` (`livestock-husbandry.ts:1893`) | source-verified |
| Persisted | health, condition offset, disease, pen/manure fields | `livestock-tick.ts:1741-1755` | source-verified |

## Verdict

Stateful. The first material effect lands on persisted intake/condition/health/pen state,
not on a caller label.

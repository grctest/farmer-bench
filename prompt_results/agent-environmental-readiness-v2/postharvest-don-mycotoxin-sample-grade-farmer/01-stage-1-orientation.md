# Stage 1 - Orientation

Stage question: does the lot readout expose moisture, temperature, wet-holding hours and field DON risk before sale?

## What works

- `get_storage_status` publishes per-lot `moisturePct`, `wetHoldingHours`, `wetHoldingLimitHours`, `mycotoxinRiskIndex`, `sampleGradeSuspected`, `siloHeatingRisk`, `nextDaySpoilagePct`, the aeration equilibrium moisture and a `status` band, plus the resolved `grainTemperatureC` with an explicit `grainTemperatureSource` (`lot_reading` vs `provisional_assumption`) and `grainTemperatureBasis` (`src/farmbench/tools/registry/observability.ts:256-395`).
- The sales observation slice lists every saleable lot with moisture, grade, wet hours and limit, the mycotoxin index, `sampleGradeSuspected`, a moisture settlement preview and the authoritative `spotQuoteCentsPerUnit` (`src/farmbench/engine/observe-views.ts:869-948`).
- The lift's test-weight band, protein and PHI violation are read from the persisted lot (`src/farmbench/engine/harvest.ts:986-1012`).
- Aeration metadata (equilibrium target, air temperature used) is persisted on the lot when an aeration run happens (`src/farmbench/engine/storage-logistics.ts:93-113`), and the index context reads it (`src/farmbench/engine/drying.ts:1274-1298`).

## What is broken or missing for an AI agent

- **Field DON risk is not shown as a field.** The lot persists `donRiskPct`, and the index folds it in as a floor, but neither `get_storage_status` nor the sales slice publishes `donRiskPct`; the agent only sees the composite number and cannot tell whether a high index is field-derived or storage-derived (F63-7).
- **The index in the sales slice is computed on different inputs from the grade shown beside it.** The slice computes `mycotoxinRiskIndex(moisture, 20, hours, { donRiskPct })` - a literal 20 C and no handling profile - while the adjacent `spotQuoteCentsPerUnit` and `effectiveGradeForLot` use the recorded bin temperature and the catalog profile (F63-1).
- **Temperature is provisional for almost every harvested lot.** `grainTemperatureC` is stamped only by aeration (`src/farmbench/engine/storage-logistics.ts:93-113`) and bin entry (`src/farmbench/engine/bin-entry.ts:208-240`); a freshly harvested lot has none, so the gate reads the 20 C fallback (`src/farmbench/engine/food-safety.ts:278-281`) while the storage readout and the Night pass assume 25 C (`src/farmbench/tools/registry/observability.ts:234`, `286`; `src/farmbench/engine/market-system.ts:573`, `670`). The same lot therefore has three different "temperatures" before the agent records a reading (F63-2).

## Verdict

Partially exposed. Moisture, wet hours and a composite index are visible; field DON, the index's actual inputs and a single authoritative temperature are not.

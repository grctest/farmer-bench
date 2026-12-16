# Stage 6 - Soil interaction

Verdict: **Fully functional**. Evidence class: **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `get_field_status`, `get_soil_report`/`get_soil_status` registered once. |
| Reachable | pass | Read-only. |
| Executed | pass | `src/farmbench/engine/soil-grading.ts#soilClassYieldMultiplier`, `#compactionUplift`, `#compactionYieldFactor`, `#limeStalenessYieldFactor`, `#stoneDamageProbability` are read by field status and the agronomy/yield path. |
| Effective | pass | The class ceiling (`SOIL_CLASS_YIELD_MULT`) is applied separately from pH sufficiency (`src/farmbench/engine/soil.ts#phQualityFactor`); stone damage affects establishment cost and quality. |
| Observable / recoverable | pass | `get_field_status` publishes class, lime status and compaction.
| Settled / durable | pass | Soil properties persist.
| Repeatable / economical | pass | Deterministic.

## Trace

- Engine: `soilClassYieldMultiplier`, `compactionUplift`, `compactionYieldFactor`, `limeStalenessYieldFactor`, `stoneDamageProbability`, `yieldPotential`, `soilMemoryYieldFactor`.
- Persisted state: field soil properties.
- Observation/alert: field decision projection.
- Ledger/NAV: yield and growing-crop value.
- Exact symbols as above.

## Notes

No defect found; the fixed class ceiling and pH sufficiency stay separate.

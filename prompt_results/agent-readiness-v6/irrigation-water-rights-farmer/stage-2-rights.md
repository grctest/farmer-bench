# Stage 2 — Rights

Audit frame: `--seed 1` (recorded only, not executed) · `standard` · default opening (not probed) · 365 days. Labels: source-verified / committed-artifact / historical; runtime not re-probed.

## Trace and evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | `buy_water_right` (`M/A/E`) and `test_well` resolve once; no `acquireWaterRight` public tool is advertised. | src/farmbench/tools/registry/water.ts#waterToolEntries | source-verified | Pass |
| Reachable | Requires field id, catalog source id, acres/years and well capacity acknowledgment. | src/farmbench/tools/registry.ts#availableToolsForState | source-verified | Pass |
| Executed | Handler computes price from catalog source limits/flow and acres, enforces annual cap and `allowCapacityRegression` (V27-01 fixed). | src/farmbench/engine/water-rights.ts#acquireWaterRight | source-verified | Pass |
| Effective | Reliable-flow/drought math, right/well ids and cash/land posting are engine-derived. | src/farmbench/engine/water-rights.ts#acquireWaterRight | source-verified | Pass |
| Observable / recoverable | Regressive-well rejection is specific with the acknowledgment argument. | src/farmbench/tools/registry/water.ts#waterToolEntries | source-verified | Pass |
| Settled / durable | Right/well state persisted; scoring includes water-right NAV. | src/farmbench/engine/scoring.ts#scoreFarmRun | source-verified | Pass |
| Repeatable / economical | Second right purchasable within annual limits; profitability not verifiable. | README.md | committed-artifact | Not verifiable |

## Stage verdict

Fully functional.

## Findings touching this stage

None in current source.

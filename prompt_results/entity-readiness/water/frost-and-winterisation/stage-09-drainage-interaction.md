# Drainage interaction — Frost protection, winterisation and burst pipe — current-source re-audit

**Stage bottom line: PARTIAL (WF-09 observation drift).** Entity: the irrigation hazard chain (`frostPlantingGate`, `frostProtectionOutcome`, day 280, `burstPipeOutcome`). Findings carried into this stage: WF-09.

## Evidence matrix

| Gate | Coverage in this stage | Exact source symbols cited | Evidence class |
|---|---|---|---|
| Exposed | covered by trace fact 1 | engine/tile-drainage.ts#tileDrainageForSoilWater, #drainedWaterloggingFactor, #drainageTrafficabilityGain, #effectiveDrainageCoefficientMmPerDay | source-verified (structure) |
| Reachable | covered by trace fact 2 | tools/registry/water-operations.ts:186, tools/registry/infrastructure.ts | source-verified (structure) |
| Executed | covered by trace fact 3 | see trace | source-verified (structure) |
| Effective | covered by trace fact 4 | see trace | source-verified (structure) |
| Observable / recoverable | structural facts only; runtime not re-probed | see trace | source-verified (structure) |
| Settled / durable | structural facts only; runtime not re-probed | see trace | source-verified (structure) |
| Repeatable / economical | structural facts only; runtime not re-probed | see trace | source-verified (structure) |

Matrix cells reference numbered facts in the complete trace below; every material claim is labelled there.

## Complete trace

1. `engine/tile-drainage.ts#tileDrainageForSoilWater`, `#drainedWaterloggingFactor`, `#drainageTrafficabilityGain` and `#effectiveDrainageCoefficientMmPerDay` share the field water/condition state with irrigation; blowout ×0.15 and blocked outlet ×0.25 derates are published on the coefficient.
2. `setOutletBlocked` is reached through `manage_water_ops` action=block/unblock (`tools/registry/water-operations.ts:186`); `repair_tile` (`tools/registry/infrastructure.ts`) is the live repair tool, not `repair_tile_blowout`.
3. Over-irrigation and blocked drainage compound on the same field water state rather than cancelling silently; `get_drainage_status` exposes the coefficient and blowout probability.
4. WF-09: the published probability uses hardcoded slope while settlement uses field slope plus `outletBlocked`, so the readout can diverge from the roll.

## Verdict for this stage

PARTIAL (WF-09 observation drift). Evidence: source-verified for all mechanics cited above; runtime behavior not re-probed and economic viability not established here.

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Fully functional on current source**. Current authority/authorities: `weather.ts#cropCoefficient / CROP_COEFFICIENT_STAGE_BANDS`, `agronomy.ts#etWaterQualityCounterfactual`. No dispatcher probe, live provider, `bun test` or full suite was run.

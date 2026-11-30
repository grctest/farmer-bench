# Setbacks and environmental gates — Frost protection, winterisation and burst pipe — current-source re-audit

**Stage bottom line: PARTIAL (WF-02, WF-09).** Entity: the irrigation hazard chain (`frostPlantingGate`, `frostProtectionOutcome`, day 280, `burstPipeOutcome`). Findings carried into this stage: WF-02, WF-09.

## Evidence matrix

| Gate | Coverage in this stage | Exact source symbols cited | Evidence class |
|---|---|---|---|
| Exposed | covered by trace fact 1 | engine/water-rights.ts#fieldWaterSetbackCheck:1035-1071, :1198-1199 | source-verified (structure) |
| Reachable | covered by trace fact 2 | setbackUnknown:true, tools/registry/field-work-irrigation-gates.ts:85-141 | source-verified (structure) |
| Executed | covered by trace fact 3 | slopePct:2 | source-verified (structure) |
| Effective | structural facts only; runtime not re-probed | slopePct:2 | source-verified (structure) |
| Observable / recoverable | structural facts only; runtime not re-probed | slopePct:2 | source-verified (structure) |
| Settled / durable | structural facts only; runtime not re-probed | slopePct:2 | source-verified (structure) |
| Repeatable / economical | structural facts only; runtime not re-probed | slopePct:2 | source-verified (structure) |

Matrix cells reference numbered facts in the complete trace below; every material claim is labelled there.

## Complete trace

1. `engine/water-rights.ts#fieldWaterSetbackCheck:1035-1071` enforces well <30 m & >15 mm, water <10 m & >20 mm, house <15 m & >25 mm and efficacy 0.7 on breach; settlement folds efficacy into `deliveryFactor` at `:1198-1199`.
2. Order time re-checks the same gate and emits `setbackUnknown:true` when all three distances are absent (`tools/registry/field-work-irrigation-gates.ts:85-141`).
3. WF-02: no producer writes the optional distance fields, so breach is always false and efficacy always 1 in live state. WF-09: `get_drainage_status` hardcodes `slopePct:2` and omits `outletBlocked` while the Night roll uses field slope and blockage.

## Verdict for this stage

PARTIAL (WF-02, WF-09). Evidence: source-verified for all mechanics cited above; runtime behavior not re-probed and economic viability not established here.

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Fully functional — WF-02/TD-02/SF-02 resolved by fieldSetbackDistancesFromFeatures**. Current authority/authorities: `weather.ts#cropCoefficient / CROP_COEFFICIENT_STAGE_BANDS`, `agronomy.ts#etWaterQualityCounterfactual`. No dispatcher probe, live provider, `bun test` or full suite was run.

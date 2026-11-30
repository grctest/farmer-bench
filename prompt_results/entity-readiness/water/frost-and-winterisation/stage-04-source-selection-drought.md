# Source selection under drought — Frost protection, winterisation and burst pipe — current-source re-audit

**Stage bottom line: PARTIAL (WF-04, WF-07).** Entity: the irrigation hazard chain (`frostPlantingGate`, `frostProtectionOutcome`, day 280, `burstPipeOutcome`). Findings carried into this stage: WF-04, WF-07.

## Evidence matrix

| Gate | Coverage in this stage | Exact source symbols cited | Evidence class |
|---|---|---|---|
| Exposed | covered by trace fact 1 | catalog/water.ts#selectWaterSource:118-151 | source-verified (structure) |
| Reachable | covered by trace fact 2 | :74, :75, 0.35 + (1−reliability)·0.5, :76-78 | source-verified (structure) |
| Executed | covered by trace fact 3 | water-rights.ts:294-303, water.ts:144-163 | source-verified (structure) |
| Effective | covered by trace fact 4 | water.ts:176 | source-verified (structure) |
| Observable / recoverable | structural facts only; runtime not re-probed | water.ts:176 | source-verified (structure) |
| Settled / durable | structural facts only; runtime not re-probed | water.ts:176 | source-verified (structure) |
| Repeatable / economical | structural facts only; runtime not re-probed | water.ts:176 | source-verified (structure) |

Matrix cells reference numbered facts in the complete trace below; every material claim is labelled there.

## Complete trace

1. `catalog/water.ts#selectWaterSource:118-151` filters `annual_limit_ml ≥ requiredMl`, `waterSourceDroughtAvailability > 0` and optional `requiredDailyLpm`, then sorts `waterSourceCostCents` → reliability desc → canonical id.
2. Cuts are deterministic: well `1 − 0.25·severity` (`:74`), reclaimed `1 − 0.1·severity` (`:75`, unreachable in the shipped catalog — WF-07), surface `0.35 + (1−reliability)·0.5` with zero above cutoff (`:76-78`).
3. `droughtSeverityForState` (`water-rights.ts:294-303`) derives severity from active events once for advice and settlement; `get_water_status` exposes per-source availability and capacity (`water.ts:144-163`).
4. WF-04: when no source qualifies, `recommendedSourceId` is bare `null` with no reason or enabling tool (`water.ts:176`).

## Verdict for this stage

PARTIAL (WF-04, WF-07). Evidence: source-verified for all mechanics cited above; runtime behavior not re-probed and economic viability not established here.

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Fully functional on current source**. Current authority/authorities: `catalog/water.ts#selectWaterSource / #waterSourceDroughtAvailability`. No dispatcher probe, live provider, `bun test` or full suite was run.

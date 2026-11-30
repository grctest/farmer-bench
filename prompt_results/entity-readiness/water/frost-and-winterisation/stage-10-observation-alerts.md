# Observation and alerts — Frost protection, winterisation and burst pipe — current-source re-audit

**Stage bottom line: PARTIAL (WF-04, WF-05).** Entity: the irrigation hazard chain (`frostPlantingGate`, `frostProtectionOutcome`, day 280, `burstPipeOutcome`). Findings carried into this stage: WF-04, WF-05, RESOLVED-3, RESOLVED-5.

## Evidence matrix

| Gate | Coverage in this stage | Exact source symbols cited | Evidence class |
|---|---|---|---|
| Exposed | covered by trace fact 1 | tools/registry/water.ts:103-201, :183-188, :144-163, :189-199 | source-verified (structure) |
| Reachable | covered by trace fact 2 | water-rights.ts:1417, tools/registry/observability.ts:566, engine/observe.ts | source-verified (structure) |
| Executed | covered by trace fact 3 | see trace | source-verified (structure) |
| Effective | covered by trace fact 4 | see trace | source-verified (structure) |
| Observable / recoverable | structural facts only; runtime not re-probed | see trace | source-verified (structure) |
| Settled / durable | structural facts only; runtime not re-probed | see trace | source-verified (structure) |
| Repeatable / economical | structural facts only; runtime not re-probed | see trace | source-verified (structure) |

Matrix cells reference numbered facts in the complete trace below; every material claim is labelled there.

## Complete trace

1. `get_water_status` (`tools/registry/water.ts:103-201`) discloses rights with remaining litres (`:183-188`), drought severity, per-source availability/capacity/cost (`:144-163`) and per-field `windowAdvice` (`:189-199`).
2. `fieldWaterBudgetView` (`water-rights.ts:1417`) is published read-only on `get_field_status` (`tools/registry/observability.ts:566`) — RESOLVED-3, not a dead helper. `buildObservation` (`engine/observe.ts`) carries water and hazard notices.
3. `get_advice`/`get_winterisation_status` and `get_info_value` publish enabling tools (`subscribe`, `repair_burst_pipe`, `winterise_irrigation`); alerts such as `IRRIGATION_CAPACITY_CLAMPED` and burst notices are durable (RESOLVED-5).
4. WF-04: null recommendation has no reason. WF-05: winterisation due day and active burst are not in the primary water status tool.

## Verdict for this stage

PARTIAL (WF-04, WF-05). Evidence: source-verified for all mechanics cited above; runtime behavior not re-probed and economic viability not established here.

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Partially functional — WF-04/WF-05 readout reasons and winterisation fields remain**. Current authority/authorities: `weather.ts#cropCoefficient / CROP_COEFFICIENT_STAGE_BANDS`, `agronomy.ts#etWaterQualityCounterfactual`. No dispatcher probe, live provider, `bun test` or full suite was run.

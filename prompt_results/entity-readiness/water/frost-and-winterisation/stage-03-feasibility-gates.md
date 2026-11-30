# Feasibility gates — Frost protection, winterisation and burst pipe — current-source re-audit

**Stage bottom line: PARTIAL (WF-02, WF-03).** Entity: the irrigation hazard chain (`frostPlantingGate`, `frostProtectionOutcome`, day 280, `burstPipeOutcome`). Findings carried into this stage: WF-02, WF-03, RESOLVED-1.

## Evidence matrix

| Gate | Coverage in this stage | Exact source symbols cited | Evidence class |
|---|---|---|---|
| Exposed | covered by trace fact 1 | engine/water-rights.ts#checkIrrigationFeasibility:360-489, :348-355 | source-verified (structure) |
| Reachable | covered by trace fact 2 | :373-388, :404-436, :437-463, :464-479 | source-verified (structure) |
| Executed | covered by trace fact 3 | tools/registry/field-work-irrigation-gates.ts#assertIrrigationOrderGates:70-84, :85-141 | source-verified (structure) |
| Effective | covered by trace fact 4 | :1110-1117 | source-verified (structure) |
| Observable / recoverable | structural facts only; runtime not re-probed | :1110-1117 | source-verified (structure) |
| Settled / durable | structural facts only; runtime not re-probed | :1110-1117 | source-verified (structure) |
| Repeatable / economical | structural facts only; runtime not re-probed | :1110-1117 | source-verified (structure) |

Matrix cells reference numbered facts in the complete trace below; every material claim is labelled there.

## Complete trace

1. `engine/water-rights.ts#checkIrrigationFeasibility:360-489` returns the exact codes `NO_WATER_RIGHT`, `WATER_RIGHT_ACREAGE_EXCEEDED`, `WATER_RIGHT_EXCEEDED`, `WELL_CAPACITY_EXCEEDED`, `PIPE_BURST_ACTIVE`, `SOIL_SATURATED`, `BELOW_WILTING_POINT` (union `:348-355`); each branch is non-destructive and carries data for the next enabling tool.
2. The burst gate runs first (`:373-388`); soil bounds run before accounting (`:404-436`); acreage and volume gates follow (`:437-463`), then available well capacity under drought (`:464-479`).
3. Order-time gate `tools/registry/field-work-irrigation-gates.ts#assertIrrigationOrderGates:70-84` reuses feasibility and adds failed-infrastructure and setback checks (`:85-141`).
4. RESOLVED-1: burst is now an upfront rejection, not just a completion notice. WF-02: setback distances have no producer. WF-03: at completion an expired/missing right returns state unchanged with no notice (`:1110-1117`).

## Verdict for this stage

PARTIAL (WF-02, WF-03). Evidence: source-verified for all mechanics cited above; runtime behavior not re-probed and economic viability not established here.

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Partially functional — WF-03 expired-right no-op remains**. Current authority/authorities: `water-rights.ts#checkIrrigationFeasibility / #pipeBurstIrrigationGate`, `community.ts#waterSetbackGate`. No dispatcher probe, live provider, `bun test` or full suite was run.

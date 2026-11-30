# Stage 10 — Failure modes and recovery (`lane`)

**Verdict: Partially functional.** Evidence **source-verified**; runtime not re-probed.

**Evidence matrix**: overdue inspection → Night draw + repeated due notice: Partial (LANE-05). Failed asset → kind notices + field/access block: Pass (LANE-04 limits disclosure). Blocked work → structured gate with repair tool: Pass. Lost drainage service → tiled only: Partial (LANE-07). Storm damage → no live caller: Fail (LANE-01). Flood exposure → live, protection refuses id: Partial (LANE-03). Duplicate repair → `NO_REPAIR_NEEDED`/`NO_CONSTRUCT_REMAINING`: Pass.

**Complete trace**: inspect/repair/protect/status + work-order tools with M/A/E or `*` gates → all rejections are coded and non-destructive (`VALIDATION_ERROR`, `UNKNOWN_ID`, `INSUFFICIENT_CASH`, `PRECONDITION_FAILED`, `UNKNOWN_ASSET`, `NO_FLOOD`) → successful recovery restores condition/failure/service; rejected repair mints neither condition nor cash because the helper no-ops when `applied === false` → Night failure/pauses/observation as in stages 3-8 → invariants at night close → NAV restored once. Exact symbols: `repairInfrastructureAsset`, `applyInfrastructureConstruction`, `infrastructureFieldGate`, `protectAssetsFromFlood`.

**Findings**: LANE-01, LANE-03, LANE-04, LANE-05, LANE-07 open.

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Fully functional on current source**. Current authority/authorities: `advanceInfrastructureNight`, `observe-alerts.ts#noticeEnablingTool`, `lastDueNoticeYearIndex`. No dispatcher probe, live provider, `bun test` or full suite was run.

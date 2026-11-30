# Stage 10 — Failure modes and recovery (`field_entrance`)

**Verdict: Partially functional.** Evidence **source-verified**; runtime not re-probed.

**Evidence matrix**: overdue inspection → Night draw + repeated due notice: Partial (FENT-05). Failed asset → kind notices + field/work block: Pass (FENT-04 limits disclosure). Blocked work → structured gate with repair tool: Pass. Lost drainage service → tiled only: Partial (FENT-07). Storm damage → no live caller: Fail (FENT-01). Flood exposure → live, protection refuses id: Partial (FENT-03). Duplicate repair → `NO_REPAIR_NEEDED`/`NO_CONSTRUCT_REMAINING`: Pass.

**Complete trace**: inspect/repair/protect/status + work-order tools with M/A/E or `*` gates → all rejections are coded and non-destructive (`VALIDATION_ERROR`, `UNKNOWN_ID`, `INSUFFICIENT_CASH`, `PRECONDITION_FAILED`, `UNKNOWN_ASSET`, `NO_FLOOD`) → successful recovery restores condition/failure/service; rejected repair mints neither condition nor cash because the helper no-ops when `applied === false` → Night failure/pauses/observation as in stages 3-8 → invariants at night close → NAV restored once. Exact symbols: `repairInfrastructureAsset`, `applyInfrastructureConstruction`, `infrastructureFieldGate`, `protectAssetsFromFlood`.

**Findings**: FENT-01, FENT-03, FENT-04, FENT-05, FENT-07 open.

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Fully functional on current source**. Current authority/authorities: `advanceInfrastructureNight`, `observe-alerts.ts#noticeEnablingTool`, `lastDueNoticeYearIndex`. No dispatcher probe, live provider, `bun test` or full suite was run.

# Stage 10 — Failure modes and recovery (`culvert`)

Verdict **Partially functional**. Evidence **source-verified**; runtime not re-probed.

**Evidence matrix**

| Mode | Gate | Result |
|---|---|---|
| Overdue inspection | Night draw + repeated due notice | Partial (CUL-05) |
| Failed asset | `INFRASTRUCTURE_FAILED*` + field block | Pass (CUL-04 limits disclosure) |
| Blocked field work | structured gate with repair tool | Pass |
| Lost drainage service | tiled fields only | Partial (CUL-07) |
| Storm damage | no live caller | Fail (CUL-01) |
| Flood exposure | live; protection refuses id | Partial (CUL-03) |
| Duplicate repair | `NO_REPAIR_NEEDED`/`NO_CONSTRUCT_REMAINING` | Pass |

**Complete trace**: the relevant public tools are inspect/repair/protect/status and work-order tools, each with M/A/E or `*` phase gates → all rejections are coded and non-destructive (`VALIDATION_ERROR`, `UNKNOWN_ID`, `INSUFFICIENT_CASH`, `PRECONDITION_FAILED`, `UNKNOWN_ASSET`, `NO_FLOOD`) → successful recovery restores condition, failure flag and service derates; rejected repair mints neither condition nor cash because the helper no-ops when `applied === false` → Night failure/pauses/observation as in stages 3-8 → invariants validated at night close → NAV restored once on repair. Exact symbols: `repairInfrastructureAsset`, `applyInfrastructureConstruction`, `infrastructureFieldGate`, `protectAssetsFromFlood`.

**Findings**: CUL-01, CUL-03, CUL-04, CUL-05, CUL-07 remain open.

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Fully functional on current source**. Current authority/authorities: `advanceInfrastructureNight`, `observe-alerts.ts#noticeEnablingTool`, `lastDueNoticeYearIndex`. No dispatcher probe, live provider, `bun test` or full suite was run.

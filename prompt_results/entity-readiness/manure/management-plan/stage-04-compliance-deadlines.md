# Stage 4 — Compliance and deadlines — MMP compliance

Verdict: **Partially functional**. All evidence **source-verified** against current `src/`.

## Complete trace and evidence matrix

| Gate | Current implementation (exact symbol) | Evidence |
|---|---|---|
| Exposed | `file_report` with `report_type: mmp` and `get_mmp_status` (`tools/registry/compliance.ts`); waste duties via `get_waste_status`, enabling tools `collect_waste`/`contain_spill`. | source-verified |
| Constants | `MMP_ANIMAL_UNIT_THRESHOLD = 500`, initial fee 25,000¢, annual 15¢/AU (min 1,500 / cap 50,000), `MMP_RECORD_RETENTION_YEARS = 5` (`manure-management.ts:12-23`); `MMP_LATE_PENALTY_PCT = 0.1` + cap imported from `compliance.ts` into `manure-storage.ts:14-20`; construction-review threshold 1,000 AU. | source-verified |
| Executed | `sweepMmpDeadlines` (`compliance.ts:680-719`) posts each late-year penalty once via `MMP_PENALTY_PREFIX` and the review fine once via its marker. | source-verified |
| Specific notice | Overdue review emits dated `CONSTRUCTION_REVIEW_OVERDUE` with the 25,000¢ amount (`:692`), required review `CONSTRUCTION_REVIEW_REQUIRED` (`:709`). | source-verified |
| Recoverable | `noticeEnablingTool` maps both review codes to `file_report` (`observe-alerts.ts:2310-2311,2319-2324`) — M-01 fixed. | source-verified |
| Waste duties | `advanceWasteNightTick` (`waste-system.ts:346+`) posts one `COLLECTION_MISSED`/year and spill fines; cadence 7 days, notice 14 days, dead stock 24–72 h, base spill 500¢ (`:27,33,58-60`). | source-verified |
| Settlement | Fines debit `fines` and credit `cash` through `postLedgerEntry`; no dangling receivable. | source-verified |

## Findings touching this stage

- **M-11 (Low, open)** — retention hardcode (`tools/registry/compliance.ts:144`, `manure-invariants.ts:212`).

### Now fixed

- **M-01 (was High):** enabling-tool mapping present at `observe-alerts.ts:2310-2311`.
- **M-02 (was Medium):** `manure-invariants.ts:207` no longer requires non-empty `facilityInstanceIds`.

## Source anchors

`manure-management.ts#manureManagementStatus`, `#MMP_RECORD_RETENTION_YEARS`; `manure-storage.ts#mmpCadenceView`; `compliance.ts#sweepMmpDeadlines`; `observe-alerts.ts#NOTICE_TOOL_BY_CODE`.

Persona/evidence: seed `audit-batch-044`, ruleset `standard`, standard opening, 365-day horizon + replay (analytical). **runtime-probed: none**.

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Partially functional — M-11 hardcoded 5-year retention**. Current authority/authorities: `manure-management.ts#mmpCadenceStatus`, `manureManagementStatus`, `MMP_RECORD_RETENTION_YEARS`. No dispatcher probe, live provider, `bun test` or full suite was run.

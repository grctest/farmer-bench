# Findings and fixes — Stockperson (renewed analysis, 2026-11-30 current-source trace)

Scope: only Stockperson. Re-derived from current `src/` by direct symbol/caller reads; claims are `source-verified` unless marked `committed-artifact`. No live model provider, `bun test`, or full suite was run, and dispatcher success is **not runtime-probed**. 1 prior finding(s) resolved since the prior audit; 6 finding(s) remain open.

## Open findings

### SP-05 — High — High — No authorized fixed-seed 365-day run; full-season technical support and profitability not runtime-probed.

### SP-01 — Medium — Medium — `stockperson` is absent from `SPECIALTY_FOR_OPERATION`; binding runs through `SPECIALTY_TASK_REQUIREMENTS`/`SPECIALTY_FOR_CARE_TASK` (now implemented).

`scheduler/index.ts:238-255`; `task-assignments.ts:437-447`; `workforce.ts:110-119`

### SP-02 — Medium — Medium — BCS/FEC/quarantine/movement diagnostics are partly herd-view values rather than distinct persisted diagnostic records.

`care.ts:158,368,561,583`; `observe-views.ts:1972-2030`

### SP-03 — Medium — Medium — Night −12 recovery now applies to ordinary day hands; skipped for overtime, injured and night-exposed hands.

`labor-system.ts:876-893,1020-1044`

### SP-04 — Medium — Medium — Night accrues wages only; penalty/premium quoted, injury comp claims posted.

`labor-system.ts:1057-1061,1100-1226`; `labor-payroll.ts:19`

### SP-SEAM — Low — Low — Specialty persists on `workerSeams[].specialty`, not `WorkerState`.

`workforce.ts:930-950`; `labor.ts:55-104`

## Resolved since the prior audit

| Prior ID / item | Prior claim | Current resolution (exact symbol) | Evidence |
|---|---|---|---|
| Per-role wage bands / overtime / Night recovery / standing | previously reported | `ROLE_WAGE_BAND` (`labour-management.ts:139-145`), `orderHours=0` at Night (`labor-system.ts:876-893`), `MAX_SPEND_AUTHORITY_CENTS` (`workforce.ts:839`), `regulatorStandingView` (`reputation.ts:434`) | source-verified |

## Finding inventory

| ID | Severity | Status |
|---|---|---|
| SP-01 | Medium | OPEN — Medium — `stockperson` is absent from `SPECIALTY_FOR_OPERATION`; binding runs through `SPE |
| SP-02 | Medium | OPEN — Medium — BCS/FEC/quarantine/movement diagnostics are partly herd-view values rather than d |
| SP-03 | Medium | OPEN — Medium — Night −12 recovery now applies to ordinary day hands; skipped for overtime, injur |
| SP-04 | Medium | OPEN — Medium — Night accrues wages only; penalty/premium quoted, injury comp claims posted. |
| SP-05 | High | OPEN — High — No authorized fixed-seed 365-day run; full-season technical support and profitabili |
| SP-SEAM | Low | OPEN — Low — Specialty persists on `workerSeams[].specialty`, not `WorkerState`. |

Verdict: **Partially functional**. Technical support is source-verified; economic viability is not runtime-established because no fixed-seed dispatcher run was authorized.


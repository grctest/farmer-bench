# Findings and fixes — Milker (renewed analysis, 2026-11-30 current-source trace)

Scope: only Milker. Re-derived from current `src/` by direct symbol/caller reads; claims are `source-verified` unless marked `committed-artifact`. No live model provider, `bun test`, or full suite was run, and dispatcher success is **not runtime-probed**. 1 prior finding(s) resolved since the prior audit; 5 finding(s) remain open.

## Open findings

### MK-05 — High — High — No fixed-seed 365-day public-dispatcher run authorized; full-season technical support and entity profitability not runtime-probed.

### MK-02 — Medium — Medium — No consolidated parlour-crew observation of milkings done + tank temp + SCC + withdrawal; herd views carry the gates piecemeal.

`src/farmbench/engine/observe-views.ts:1972-2030,2222-2384`

### MK-03 — Medium — Medium — Night −12 recovery now applies to ordinary day workers (`orderHours=0` at Night); still skipped for overtime, injured and night-exposed hands.

`src/farmbench/engine/labor-system.ts:876-893,1020-1044`

### MK-04 — Medium — Medium — Night accrues wages only; `pay_payroll` debits cash. Penalty/premium are quoted, though injury comp claims now post to insurance/cash.

`src/farmbench/engine/labor-system.ts:1057-1061,1100-1226`; `src/farmbench/tools/registry/labor-payroll.ts:19`

### MK-01 — Low — Low — Specialty lives on `state.workerSeams[].specialty`, not on `WorkerState`; the prompt's `WorkerState.specialty` wording is wrong.

`src/farmbench/engine/workforce.ts:930-950`; `src/farmbench/engine/labor.ts:55-104`

## Resolved since the prior audit

| Prior ID / item | Prior claim | Current resolution (exact symbol) | Evidence |
|---|---|---|---|
| Per-role wage bands / overtime / Night recovery / standing | previously reported | `ROLE_WAGE_BAND` (`labour-management.ts:139-145`), `orderHours=0` at Night (`labor-system.ts:876-893`), `MAX_SPEND_AUTHORITY_CENTS` (`workforce.ts:839`), `regulatorStandingView` (`reputation.ts:434`) | source-verified |

## Finding inventory

| ID | Severity | Status |
|---|---|---|
| MK-01 | Low | OPEN — Low — Specialty lives on `state.workerSeams[].specialty`, not on `WorkerState`; the prompt |
| MK-02 | Medium | OPEN — Medium — No consolidated parlour-crew observation of milkings done + tank temp + SCC + wit |
| MK-03 | Medium | OPEN — Medium — Night −12 recovery now applies to ordinary day workers (`orderHours=0` at Night); |
| MK-04 | Medium | OPEN — Medium — Night accrues wages only; `pay_payroll` debits cash. Penalty/premium are quoted,  |
| MK-05 | High | OPEN — High — No fixed-seed 365-day public-dispatcher run authorized; full-season technical suppo |

Verdict: **Partially functional**. Technical support is source-verified; economic viability is not runtime-established because no fixed-seed dispatcher run was authorized.


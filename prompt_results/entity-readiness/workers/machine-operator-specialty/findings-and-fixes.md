# Findings and fixes — Machine operator specialty (renewed analysis, 2026-11-30 current-source trace)

Scope: only Machine operator specialty. Re-derived from current `src/` by direct symbol/caller reads; claims are `source-verified` unless marked `committed-artifact`. No live model provider, `bun test`, or full suite was run, and dispatcher success is **not runtime-probed**. 1 prior finding(s) resolved since the prior audit; 4 finding(s) remain open.

## Open findings

### MO-05 — High — High — No authorized fixed-seed 365-day run; role profitability not runtime-probed.

### MO-02 — Medium — Medium — Night −12 recovery now applies to ordinary day hands; skipped for overtime, injured, night-exposed.

`labor-system.ts:876-893,1020-1044`

### MO-03 — Medium — Medium — Night accrues wages only; penalty/premium quoted, injury comp claims posted.

`labor-system.ts:1057-1061,1100-1226`; `labor-payroll.ts:19`

### MO-01 — Low — Low — `src/farmbench/engine/labor-management.ts` (American spelling) absent; British `labour-management.ts` is the single live hiring authority.

`labour-management.ts:22,514,717`

## Resolved since the prior audit

| Prior ID / item | Prior claim | Current resolution (exact symbol) | Evidence |
|---|---|---|---|
| MO-04 cold-start/lay-up/trafficability (already resolved) | previously reported | `scheduler/machine-capability.ts` is a shared pre-bind gate returning `COLD_START_REFUSED`/`MACHINE_LAID_UP`/`FUEL_EMPTY`; `workWindowGateForOrder`/`workWindowOperationForOrder` (`work-windows.ts`) are the exported order-level authorities | source-verified |

## Finding inventory

| ID | Severity | Status |
|---|---|---|
| MO-01 | Low | OPEN — Low — `src/farmbench/engine/labor-management.ts` (American spelling) absent; British `labo |
| MO-02 | Medium | OPEN — Medium — Night −12 recovery now applies to ordinary day hands; skipped for overtime, injur |
| MO-03 | Medium | OPEN — Medium — Night accrues wages only; penalty/premium quoted, injury comp claims posted. |
| MO-05 | High | OPEN — High — No authorized fixed-seed 365-day run; role profitability not runtime-probed. |

Verdict: **Partially functional**. Technical support is source-verified; economic viability is not runtime-established because no fixed-seed dispatcher run was authorized.


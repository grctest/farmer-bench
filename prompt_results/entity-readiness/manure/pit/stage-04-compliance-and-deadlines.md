# Stage 04 — Compliance and deadlines

**Stage verdict:** Functional (**source-verified**).

| Claim | Source | Evidence |
| --- | --- | --- |
| `MMP_ANIMAL_UNIT_THRESHOLD = 500` | `manure-management.ts:12` | source-verified |
| `MMP_INITIAL_FILING_FEE_CENTS = 25,000` | `:14` | source-verified |
| `manureManagementAnnualFeeCents` bounded | `:219-228` | source-verified |
| MMP filing invariant no longer requires facility instances | `state/manure-invariants.ts:190-215` | Now-fixed — source-verified |
| Missed deadline gives dated, non-destructive penalty + enabling tool | `compliance.ts#sweepMmpDeadlines`; `observe-alerts.ts:2310` | source-verified |

**Trace:** herd AU → MMP status → filing tool → Night sweep → penalty notice + `file_report` → ledger. Below threshold no filing duty is charged.

**Findings:** none.

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Fully functional on current source**. Current authority/authorities: `manure-management.ts#mmpCadenceStatus`, `manureManagementStatus`, `MMP_RECORD_RETENTION_YEARS`. No dispatcher probe, live provider, `bun test` or full suite was run.

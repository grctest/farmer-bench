# Stage 04 — Compliance and deadlines

**Stage verdict:** Functional (**source-verified**).

| Claim | Source | Evidence |
| --- | --- | --- |
| `CONSTRUCTION_REVIEW_AU_THRESHOLD = 1,000` | `compliance.ts:503` | source-verified |
| Review penalty 25,000¢ and record helper live | `compliance.ts:506,539`; `sweepMmpDeadlines` | source-verified |
| MMP threshold 500 / filing 25,000¢ / annual fee | `manure-management.ts:12,14,219` | source-verified |
| Filing invariant no non-empty facility requirement | `manure-invariants.ts:190-215` | Now-fixed — source-verified |
| Dated penalty + enabling tool | `observe-alerts.ts:2310-2311` | Now-fixed — source-verified |

**Trace:** herd AU → MMP status / construction review → Night sweep → fine + notice + `file_report` → ledger.

**Findings:** none.

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Fully functional on current source**. Current authority/authorities: `manure-management.ts#mmpCadenceStatus`, `manureManagementStatus`, `MMP_RECORD_RETENTION_YEARS`. No dispatcher probe, live provider, `bun test` or full suite was run.

# Stage 04 — Compliance and deadlines

**Stage verdict:** Functional (**source-verified**).

| Claim | Source | Evidence |
| --- | --- | --- |
| Setback/winter rules apply when a stockpile is field-spread | `manure-application.ts:630,205` | source-verified |
| MMP 500 AU / 25,000¢ filing / annual fee | `manure-management.ts:12,14,219` | source-verified |
| Dated penalty with enabling tool | `observe-alerts.ts:2310-2311`; `waste-system.ts` | Now-fixed — source-verified |
| Filing invariant relaxed | `manure-invariants.ts:190-215` | Now-fixed — source-verified |

**Trace:** spread order → setback/winter gate → soil state → ledger; a missed deadline yields a specific dated notice + tool, not a silent report.

**Findings:** none.

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Fully functional on current source**. Current authority/authorities: `manure-management.ts#mmpCadenceStatus`, `manureManagementStatus`, `MMP_RECORD_RETENTION_YEARS`. No dispatcher probe, live provider, `bun test` or full suite was run.

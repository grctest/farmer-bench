# Stage 04 — Compliance and deadlines

**Stage verdict:** Functional (**source-verified**).

| Claim | Source | Evidence |
| --- | --- | --- |
| `COMPOST_TURNS_REQUIRED = 3` / `CURE_DAYS = 60` govern finished compost | `manure-storage.ts:95-96,582-583` | source-verified |
| Turn-due alert with next tool | `manureAlerts`; `tools/manure-storage.ts:112-114` | source-verified |
| Dated, non-destructive penalty for overdue duties | `waste-system.ts`; `compliance.ts#sweepMmpDeadlines` | source-verified |
| Calibrated winter gate on application | `manure-storage.ts:885-900` | Now-fixed — source-verified |

**Trace:** windrow age/turns → cure gate → turn-due notice → `manage_manure action:turn` → compliance records → Night penalty when overdue. A notice alone is not the only consequence: breach clawbacks and fines post through the waste/compliance paths.

**Findings:** none.

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Fully functional on current source**. Current authority/authorities: `manure-management.ts#mmpCadenceStatus`, `manureManagementStatus`, `MMP_RECORD_RETENTION_YEARS`. No dispatcher probe, live provider, `bun test` or full suite was run.

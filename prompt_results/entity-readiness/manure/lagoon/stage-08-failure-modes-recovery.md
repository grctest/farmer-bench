# Stage 08 — Failure modes and recovery

**Stage verdict:** Functional (**source-verified**).

| Guard | Source | Evidence |
| --- | --- | --- |
| Overflow fine once | overflow marks at `manure-storage.ts:514-549` | source-verified |
| Missed collection / notice fine | `waste-system.ts#advanceWasteNightTick` | source-verified |
| Dead-stock deadline | `deadStockDeadlineHours:239` | source-verified |
| Setback / winter ban | `manure-application.ts:630,205` | source-verified |
| Insufficient capacity / cash | `registerManureFacility` codes (`:348-365`) | source-verified |
| Forged nutrient value | state-derived `apply_manure` only | source-verified |
| Invariant cap drift | literals 12/12/24 | **M-05** — source-verified |

**Trace:** each guard is specific, non-destructive and carries an enabling tool; `fillKg` clamps negative deltas to zero (`:416`).

**Findings:** [M-05](../findings-and-fixes.md).

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Fully functional on current source**. Current authority/authorities: `observe-alerts.ts#noticeEnablingTool`, `repair / status path`. No dispatcher probe, live provider, `bun test` or full suite was run.

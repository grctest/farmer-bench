# Stage 08 — Failure modes and recovery

**Stage verdict:** Functional (**source-verified**).

| Guard | Source | Evidence |
| --- | --- | --- |
| Overflow | fine posted once per facility via overflow marks | source-verified |
| Missed collection / notice fine | `waste-system.ts#advanceWasteNightTick` + `noticeFineCents` | source-verified |
| Expired dead-stock deadline | `deadStockDeadlineHours:239` | source-verified |
| Setback breach / winter ban | `manure-application.ts:630,205` | source-verified |
| Insufficient spreader capacity / cash | `registerManureFacility` returns `INSUFFICIENT_FUNDS` (`:360`) | source-verified |
| Caller-forged nutrient value | `apply_manure` scales state-derived values only | source-verified |
| Invariants hold on retry | `assertManureStorageState`; cap literals | **M-05** — source-verified |

**Trace:** each guard returns a specific code with non-destructive state and a disclosed enabling tool; no path mints cash or mass. `manureReconciliation.fillKg` clamps negative deltas to zero (`:416`).

**Findings:** [M-05](../findings-and-fixes.md).

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Fully functional on current source**. Current authority/authorities: `observe-alerts.ts#noticeEnablingTool`, `repair / status path`. No dispatcher probe, live provider, `bun test` or full suite was run.

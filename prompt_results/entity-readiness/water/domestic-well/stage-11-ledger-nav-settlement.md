# Stage 11 — Ledger, NAV and settlement (domestic well)

Verdict: **Fully functional** [source-verified].

- `irrigate_field`, `winterise_irrigation`, `manage_water_ops` route through dispatcher validation; `advanceWaterOpsNight` arms/ resolves frost and pivot service; `applyIrrigateCompletion` charges integer litres and cents once and updates `usedMl`, soil water and the event list.
- A denied order posts no cash (feasibility runs before settlement); the right purchase posts through `postLedgerEntry`.
- NAV: rights are recorded on `water.rights` and prepaid/purchase costs flow through the ledger; no separate water-rights NAV bucket was verified here.
- Trace: `water-rights.ts#applyIrrigateCompletion` (1649), `water-operations.ts`, `ledger.ts#postLedgerEntry`.

# Stage 04 — Settlement and once-only posting — power export meter

Gate classification: **Fully functional**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: `GRID_DOWN`, `ALREADY_SETTLED`, `NO_POWER_EXPORT` guards | `engine/power-system.ts:490-531` |
| source-verified: one cash/other-income ledger posting | `engine/power-system.ts:532-544` |
| source-verified: meter reset, sequence consumed, accumulated totals | `engine/power-system.ts:545-584` |
| source-verified: lien guard before both settlement names | `tools/registry/diversification.ts:259-271,323-330` |

## Full implementation trace

**Public tool/action.** `settlePowerExport(state, clock, prices?)`, reached only through `sell_power_export`/`settle_power_export`. The tool layer applies `powerExportLienBlock` first and maps `GRID_DOWN`/`NO_POWER_EXPORT` to registered codes.

**Registration/availability.** Settlement requires a live grid, a positive metered balance and no encumbering lien; otherwise specific non-destructive codes are returned.

**Handler → engine mutation.** After guards, one `postLedgerEntry` debits cash and credits other_income for `quote.creditCents`. The returned state resets `exportMeterKwh` to 0, accumulates `exportedKwh`, records `exportCreditCents`/`exportCreditTotalCents`, stamps `lastExportYearIndex`/`lastExportDay` and sets `lastExportSequence = creditSequence`. A duplicate call in the same year against the same sequence returns `ALREADY_SETTLED`; a fresh credit sequence in the same year can settle.

**Scheduler/Night.** No asynchronous payment path bypasses the guard.

**Persisted state/invariants.** Cash recomputed from ledger; integer cents; meter balance and sequence persist.

**Observation/alert.** Result data publishes kWh, tariff, credit, accumulated kWh and last export stamps; lien block publishes its own enabling tool.

**Ledger/NAV/settlement.** Cash posts exactly once per credit sequence; no second outlet pays from the same meter balance.

## Conclusion

Settlement is once-only, lien-aware and outage-aware with a single ledger posting. Fully functional. Evidence class: **source-verified**; no dispatcher probe.

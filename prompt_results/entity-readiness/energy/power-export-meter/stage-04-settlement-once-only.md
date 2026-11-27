# Stage 04 — Settlement and once-only posting — power export meter

Gate classification: **Partial (cash posts once per balance; year guard unwired, lien/grid guards absent)**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: one cash/other_income posting | `power-system.ts#settlePowerExport:454-466` |
| source-verified: meter zeroed, totals accumulated | `power-system.ts:467-493` |
| source-verified: duplicate returns `NO_POWER_EXPORT` → `NOTHING_TO_SETTLE` | `power-system.ts:444-453`, `diversification.ts:236-240`; both codes registered |
| source-verified: `lastExportYearIndex` written but never read | `power-system.ts:491-492`; grep (F-14) |
| source-verified: no `lienSaleGuard` | export path absent; contrast `markets.ts:130` (F-04) |
| source-verified: no grid-up check | `power-system.ts:442-466` (F-03) |

## Full implementation trace

Public tool/actions: `sell_power_export`, `settle_power_export` (markets, M/A/E, orders 132.4/132.5).
Schema/registration: two distinct names, identical settlement behaviour (F-08); generated closed schemas; no placeholders; registry uniqueness by name holds.
Availability: no meter predicate; both offered with an empty meter and return a specific code.
Handler → engine mutation: both call `settlePowerExport(state, clock)` with no caller values; `sell_power_export` additionally publishes the pre-settlement quote.
Engine mutation: engine recomputes quote, rejects if `exportableKwh <= 0 || creditCents <= 0`, posts balanced ledger entry, zeroes `exportMeterKwh`, accumulates `exportedKwh` and `exportCreditTotalCents`, records `exportCreditCents`, `lastExportYearIndex`, `lastExportDay`.
Scheduler/Night: no automatic export settlement; `advancePowerNight` does not settle or settle-gate the meter.
Observation/alert: `get_power_status` shows zero balance and totals after settlement; no receivable is created or alerted; opportunity may still name the wrong enabling tool (F-08).
Ledger/NAV/settlement: cash posted exactly once per meter balance; NAV follows cash. Liens and grid state are ignored (F-03/F-04); a fresh same-year credit can pay again because the year stamp is never read (F-14).
Invariants: hub checks ledger/cash equality; meter fields unchecked (F-10).
Evidence class: source-verified; no runtime probe.

## Conclusion

The once-only property holds for a single accumulated balance but is not enforced by the recorded year stamp. Combined with the missing lien and grid guards, settlement is not fully durable or compliant.

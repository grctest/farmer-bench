# Stage 5 - Release and basis

A posted payoff must release the lien, one metered settlement must post cash, and the same export asset must be valued once in the forced-liquidation basis.

## Trace

- **Exposed.** `pay_off_lien`, `release_lien` (plus `lien_release` alias), `sell_power_export`/`settle_power_export`.
- **Reachable.** `pay_off_lien` requires a pledge marker; it reads the actual `operating_loan` ledger balance and requires enough cash (`INSUFFICIENT_FUNDS` with `borrow_operating_line`). `release_lien` requires the pledge and a payoff artifact (`PAYOFF_REQUIRED` with `pay_off_lien`).
- **Executed.** Payoff posts `operating_loan` debit / cash credit, syncs debt, and records `lien_payoff:<id>`. Release records `lien_release:<id>` and a `LIEN_RELEASED` notice. `powerExportLienBlock` then finds no block and `settlePowerExport` posts cash/other_income once under `power-export-settlement:<year>:<sequence>`.
- **Effective.** NAV values the energy structure once in the `structures` bucket through `structureNavBasisCents` (full-condition resale basis or recorded resale), and the decommission liability once through the pooled `accounts_payable` obligation. Forced liquidation applies `FORCED_LIQUIDATION_HAIRCUTS.structures = 0.5` to the same bucket; liens themselves do not change asset value (recovery priority is handled by `insolvencyRecovery`).
- **Observable.** Payoff returns `payoffCents`, `remainingDebtCents` and `enablingTool: release_lien`; release returns `released: true`; export returns the credit breakdown.
- **Settled.** Payoff, release marker and export settlement are each once-keyed or idempotent; the export posting is the only revenue for the metered kWh.

## Evidence matrix

| Gate | Public tool/action | Handler | Engine mutation | Persisted state | Ledger/NAV | Symbol | Evidence class |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Payoff | `pay_off_lien` | credit handler | debt sync | `lien_payoff:` | operating_loan debit, cash credit | [[src/farmbench/tools/registry/finance-credit.ts]] | source-verified |
| Release | `release_lien` | credit handler | marker | `lien_release:` | - | [[src/farmbench/engine/lender.ts#recordLienRelease]] | source-verified |
| Settlement | export names | `settlePowerExport` | meter reset | `lastExportSequence` | cash / other_income | [[src/farmbench/engine/power-system.ts#settlePowerExport]] | source-verified |
| NAV | - | `computeNav` | - | - | structures bucket | [[src/farmbench/engine/scoring.ts#computeNav]] | source-verified |
| Liquidation | - | `forcedLiquidationBreakdown` | - | - | 0.5 structures haircut | [[src/farmbench/engine/scoring.ts#FORCED_LIQUIDATION_HAIRCUTS]] | source-verified |

## Result

**Fully functional.** Payoff → release → one settlement is a coherent chain, and the energy structure is counted once in both NAV bases. Actual balances after a payoff were not runtime-probed.

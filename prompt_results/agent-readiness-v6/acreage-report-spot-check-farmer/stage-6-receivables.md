# Stage 6 — Receivables

Distinguish cash-at-payment from extended receivables, and trace NAV treatment.

## Evidence matrix

| Gate | Evidence |
| --- | --- |
| Exposed | `get_fsa_payment` readout; extended-program receivables through `grantReceiptsNight`. |
| Reachable | Read-only / Night. |
| Executed | `fsaReceivableValuation` (programs.ts:432) applies the published NAV haircut; `fsaNetPaymentCents` (calibrated-finance.ts:318) subtracts 5.7% sequestration. |
| Effective | Day-215 ARC/PLC posts cash; scheduled grant receivables are settled by `grantReceiptsNight` (finance/transfers-night.ts) and swept by `settlementSweepsNight` (finance/lending-night.ts). |
| Observable/recoverable | Readout exposes gross, sequestration and payment; due year/day rollover in the valuation. |
| Settled/durable | One payment per crop/year via the `fsa_paid:<year>:<crop>` key (programs.ts:1503-1504). |
| Repeatable/economical | A second year gets a new key. |

## Per-stage trace

- **Tool/schema:** `get_fsa_payment`.
- **Handler:** `src/farmbench/engine/programs.ts#postFsaArcPlc`,
  `#fsaReceivableValuation`, `src/farmbench/engine/calibrated-finance.ts#fsaNetPaymentCents`,
  `src/farmbench/engine/finance/transfers-night.ts#grantReceiptsNight`,
  `src/farmbench/engine/finance/lending-night.ts#settlementSweepsNight`.
- **Engine mutation:** cash, receivables, ledger.
- **Scheduler/Night caller:** Day-215 pass and Night receipts.
- **Persisted state/invariants:** ledger + funds keys.
- **Observation/alert:** readout.
- **Ledger/NAV:** `postLedgerEntry`; NAV via `scoreFarmRun`.
- **Source symbol:** as above.
- **Evidence class:** source-verified.

## Notes

The payment idempotency key prevents double posting within a year. The published
haircut is applied by `fsaReceivableValuation` to the actual pending payment
amount, not merely quoted. Sequestration is applied to the gross before posting.

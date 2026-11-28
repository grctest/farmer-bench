# Stage 6: receivables

**Verdict:** Partially functional.

## Evidence matrix

| Claim | Public tool / action | Exposed / reachable | Handler -> engine mutation | Scheduler / Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV settlement | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| FSA pays cash at payment day | `postFsaArcPlc` | live on `FSA_PAYMENT_DAY` | balanced cash post once | Night | payment marker | notice | ledger once | programs.ts#postFsaArcPlc | source-verified |
| Extended-program receivables valued with haircut | read/settlement | `fsaReceivableValuation` live | valued at rollover | Night | receivable seam | n/a | NAV | programs.ts#fsaReceivableValuation | source-verified |
| Sequestration applied to net payment | `get_fsa_payment` | `fsaNetPaymentCents` live | net figure | n/a | n/a | readout | n/a | calibrated-finance.ts:318, fsa.ts:144 | source-verified |
| Haircut provenance not surfaced | `get_fsa_payment` | no pending-balance/haircut fields | n/a | n/a | n/a | n/a | n/a | A-04 | source-verified |

## Complete source trace

FSA ARC/PLC posts cash once on the payment day; extended-program receivables are valued with a published haircut and roll into NAV, while sequestration is applied by `fsaNetPaymentCents` in `fsaPaymentReadout`. The haircut is live on real pending balances, not merely quoted, but the readout does not expose `receivableHaircutPct` or the pending balance (A-04). No new structural defect beyond that Low finding.

## Stage findings

- A-04: haircut provenance not surfaced in `get_fsa_payment`.

## Evidence class note

All rows are **source-verified** against current `src/farmbench`. No dispatcher probe was run (**runtime behavior not re-probed**).

Return to [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md)

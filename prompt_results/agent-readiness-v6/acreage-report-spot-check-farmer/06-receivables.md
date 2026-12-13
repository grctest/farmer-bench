# Stage 6 - Receivables

Fixed setup: seed 42, standard ruleset, standard opening scenario, 365-day
horizon. Runtime not re-probed. Evidence class: **source-verified**.

## Verdict

**Partially functional.** ARC/PLC pays cash at day 215 with a once-key and sequestration, and extended-program receivables settle at Night. The published FSA receivable haircut, however, is only quoted: no NAV bucket carries the pending balance.

## Evidence matrix

| Gate | Public tool/action | Schema/registration | Handler | Mutation | Scheduler/Night caller | Persisted state/invariants | Observation/alert | Ledger/NAV | Exact source symbol | Class |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Effective | FSA cash at payment | - | `postFsaArcPlc` | cash/gov_payments | `settlementSweepsNight` | `fsa_paid:<year>:<crop>` | `FSA_PAYMENT` notice | cash | `programs.ts:1488-1718` | source-verified |
| Effective | once per crop/year | - | ledger once-key | - | - | marker + once-key | `FSA_ALREADY_PAID` | no double post | `programs.ts:1507-1527, 1692-1715` | source-verified |
| Effective | sequestration | - | `fsaNetPaymentCents` | net cash | - | - | notice prints gross - net | cash | `calibrated-finance.ts#fsaNetPaymentCents`; `programs.ts:1667-1668` | source-verified |
| Effective | AGI/base/conservation gates | - | `fsaEligibilityForState` | - | - | - | `FSA_PAYMENT_WITHHELD` | no cash | `programs.ts:1024-1059, 1528-1558` | source-verified |
| Quoted | receivable valuation | - | `fsaReceivableValuation` | none | settlement notice only | - | `get_fsa_payment.receivableValuation` | not in NAV | `programs.ts:429-460`; `tools/registry/finance.ts:1727` | source-verified |
| Effective | grant receipts | - | `grantReceiptsNight` | cash | Night transfers | approval receivable | - | cash | `finance/transfers-night.ts#grantReceiptsNight` | source-verified |
| Observable | due rollover | - | `fsaReceivableValuation` due branch | - | - | year/day | `navCents: 0` once due | - | `programs.ts:444-458` | source-verified |

## Trace

- On day 215 `postFsaArcPlc` re-checks eligibility, filed acres, spot check, document closure, then computes a PLC or ARC payment, applies sequestration, and posts `cash`/`gov_payments` with the once-key `fsa-arc-plc-payment:<year>:<crop>`; the `fsa_paid:` marker is a second guard (`programs.ts:1488-1718`).
- `fsaReceivableValuation` applies a 10% haircut (`FSA_RECEIVABLE_HAIRCUT_PCT`) before the payment day and returns `navCents: 0` on/after it (`programs.ts:429-460`). Its only callers are the read tool and the settlement notice, so the haircut never changes a carried balance.
- Extended-program receivables are settled by the Night transfers pass (`grantReceiptsNight`).

## Findings

- **AC-05 (Medium).** The FSA receivable is not recognized in NAV: the haircut is computed and displayed but no asset bucket consumes it (`programs.ts:429-460`; `finance.ts:1727`). A pre-payment eligible FSA payment is therefore invisible to scoring, and the published haircut is quote-only. Fix: add the valuation to the NAV receivable bucket (or document that FSA is cash-basis only).
- **AC-10 (Low).** At settlement the notice prints the valuation computed with the payment day, so the haircut is always 0 there (`programs.ts:1670-1675`); the notice text is accurate but the number is uninformative.

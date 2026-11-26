# Stage 10 — Settlement, ledger and NAV

**Bottom line:** `professional_fees` is a real chart account; the 20,000¢ debit and cash credit post once at request time through `postLedgerEntry`, cash is re-derived from the ledger in the same result, and NAV sees the fee through its cash bucket. Invariants and year rollover hold. **Fully functional for settlement** (the advice settlement is the gap in stages 2/7).

## Full trace

| Trace element | Reality | Exact source symbols | Evidence class |
|---|---|---|---|
| Public tool / action + exact schema | `manage_consultation action=request` → booking result includes `costCents` | `tools/registry/consultation.ts:46-57` | SV |
| Registration / availability predicate | Cash sufficiency checked before posting | `engine/consultation.ts:223-226` | SV |
| Handler | Returns engine-produced `result.state` and `costCents`; no caller price | `tools/registry/consultation.ts:39-57` | SV |
| Engine mutation | `postLedgerEntry(state.ledger, clock, 'Consultation: Accountant', [{professional_fees,debit,20_000},{cash,credit,20_000}])`; then `finance.cashCents = accountBalanceCents(ledger,'cash')` | `engine/consultation.ts:246-274`; `engine/ledger.ts:132-190,194-211` | SV |
| Scheduler / Night caller | Night resolution does **not** post another ledger entry | `engine/consultation.ts:282-345` | SV |
| Persisted state + invariants | `assertLedgerBalanced`; `accountBalanceCents(cash) === finance.cashCents`; `professional_fees` is an expense (normal debit) so the debit is a real expense increase | `engine/state/invariants.ts:697-701`; `engine/ledger.ts:112,208-211` | SV |
| Observation / alert | Booking result returns fee; ledger postings visible through report tools | `tools/registry/consultation.ts:50-56`; `engine/financial-report.ts:268` | SV |
| Ledger / NAV settlement | `computeNav`/`computeDetailedNav` include `cash: state.finance.cashCents`; `scoreFarmRun` uses the same basis. No separate `professional_fees` bucket — the fee reduces NAV once through cash | `engine/scoring.ts:508,635,813,1302` | SV |
| Accrual / duplicate paths | Fee is charged at request, not accrued at reply; only `requestConsultation` and letter/union-rep dispatch call `postLedgerEntry` for consultations. No other settlement path recharges the same consultation (record id is not reused) | `engine/consultation.ts:246-262,234`; `engine/commands.ts:134-143`; `tools/registry/letters.ts:44-53` | SV |
| Persistence across boundaries | Ledger and consultation seam are part of state; `runTick`/snapshot persist state; year rollover does not reset them | `engine/tick.ts` (`runTick`); `engine/consultation.ts:138-148` | SV |

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| `professional_fees` account exists and is an expense | SV | `ledger.ts:112` |
| Debit posts once, balanced, on valid request | SV | `consultation.ts:246-262`; `ledger.ts:132-190` |
| Cash equals ledger cash at the same tick | SV | `consultation.ts:268-271`; `invariants.ts:699-701` |
| NAV/scoring include the fee via cash | SV | `scoring.ts:508,635,813` |
| No second charge at resolution | SV | `consultation.ts:282-345` |
| Survives tick and year boundary | SV | `runTick`; `consultation.ts:138-148` |

## 7 gates

| Gate | Result | Note |
|---|---|---|
| Exposed | Pass | — |
| Reachable | Pass | — |
| Executed | Pass | — |
| Effective | Pass | Cash/NAV really decrease |
| Observable/recoverable | Pass | Fee disclosed in result |
| **Settled/durable** | **Pass** | — |
| Repeatable/economical | Partial | Bounded by caps; no second-year reset (F-06) |

Related findings: **F-06** (only repeatability caveat); no settlement defect found.

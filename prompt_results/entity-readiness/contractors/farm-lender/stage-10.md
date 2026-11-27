# Stage 10 — Settlement, ledger and NAV

**Bottom line:** Guarantee, waiver and returned-payment fees are balanced postings that update `finance.cashCents` from the ledger at the same tick, and debt/term loans enter NAV once. `pay_off_lien` is the exception: it debits `operating_loan` by the whole `finance.debtCents` (which also includes accrued interest posted to `accrued_interest`) and then zeroes `debtCents`, leaving ledger liabilities that no invariant reconciles and that scoring drops. **Partially functional with a state/NAV divergence risk.**

## Full trace

| Trace element | Reality | Exact source symbols | Evidence class |
|---|---|---|---|
| Public tool / action + exact schema | `request_credit`, `pay_off_lien(collateralId)`, `record_returned_payment`, `borrow_operating_line(amountCents)`, `repay_operating_line(amountCents)` | `finance-credit.ts:114-431,696-796,802-875`; `finance.ts:153-204` | SV |
| Registration / availability predicate | M/A/E finance entries; no cash predicate beyond handler checks (`INSUFFICIENT_FUNDS`) | `finance-credit.ts:299-311,747-757`; `registry.ts:498-517` | SV |
| Handler | Guarantee fee posts once guarded by `guarantee_fee_paid:<scheduledId>`; payoff posts `operating_loan` debit / `cash` credit for full `debtCents` and sets `debtCents: 0`; returned payment posts `fines`/`cash` | `finance-credit.ts:296-343,758-788,813-825` | SV |
| Engine mutation | `postLedgerEntry` validates balance and safe integers; `borrowOperatingLine`/`repayOperatingLine` post against `operating_loan`; `accrueInterest` raises `debtCents` but posts to `accrued_interest`; `issueTermLoan` posts `term_loan` | `ledger.ts:132-191`; `finance.ts:230-268,275-318,321-365,367-419` | SV |
| Scheduler / Night caller | `interestAccrualNight` accrues interest, services term loans, settles credit disbursements and may auto-borrow; `covenantsNight` posts waiver fees | `lending-night.ts:56-91,131-155`; `lender.ts:717-740` | SV |
| Persisted state + invariants | Hub checks ledger cash = `finance.cashCents` and ledger `term_ loan` = sum of term loans; there is **no** check tying `finance.debtCents` to the `operating_loan` or `accrued_interest` accounts | `invariants.ts:696-711,853-879` | SV |
| Observation / alert | Envelopes return `navCents` and `stateHash` from `snapshotCached`; status exposes term loans and `defaultedLoanId` | `dispatcher.ts:560-619`; `finance.ts:995-1002` | SV |
| Ledger / NAV settlement | `collectRawSums` uses `debt = finance.debtCents + sum(termLoans)`; forced-liquidation uses `insolvencyRecovery`; no score bonus for a clean covenant record | `scoring.ts:501-505,1170-1173`; `scoring.md` LC-16 (CA) | SV/CA |
| Divergence | After interest accrual, `debtCents` includes accrued interest while the `operating_loan` ledger account does not; `pay_off_lien` debits the full amount from `operating_loan` and zeroes `debtCents`, so the `accrued_interest` liability remains in the ledger but not in NAV | `finance.ts:321-365` vs `758-788`; `scoring.ts:501-505` | SV-arith |

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| Fee postings balanced and single | SV | `ledger.ts:143-159`; `finance-credit.ts:299-330` |
| Cash/NAV reflect fee at same tick | SV | `finance-credit.ts:362-369`; `dispatcher.ts:590-600` |
| Liens/liabilities counted by `scoreFarmRun` | Partial | `scoring.ts:501-505` counts debt + term loans; liens are explicitly score-agnostic (CA) |
| State survives `runTick`/year boundary | SV | `tick.ts:80-105`; `lending-night.ts:137-147` |
| `pay_off_lien` cannot desynchronise debt from ledger | **Fails** | `finance-credit.ts:758-788`; `invariants.ts:696-711` |

## 7 gates

| Gate | Result | Note |
|---|---|---|
| Exposed | Pass | — |
| Reachable | Pass | Requires cash or zero debt |
| Executed | Pass | Postings execute |
| Effective | Partial | Most fees correct; payoff corrupts debt/ledger relationship (FL-02) |
| Observable/recoverable | Pass | Envelope NAV/hash and status |
| Settled/durable | Partial | Divergence survives ticks because no invariant covers it |
| Repeatable/economical | Partial | Double-posting guarded for fees; payoff path unsafe |

Related findings: **FL-02**, **FL-14**.

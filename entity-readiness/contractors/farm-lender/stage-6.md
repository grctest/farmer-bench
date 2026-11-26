# Stage 6 — Pricing and reputation

**Bottom line:** The 150 bps guarantee fee and 200 bps × coverage rate discount are computed exactly and the fee is posted once per scheduled disbursement; coverage percent is state-derived (90% FSA guarantee) and caller overrides are ignored. But the rate discount only changes the reported `rateBps` of the single `government_guaranteed` product, and the four standing bands never feed any price or limit. Breach step-ups accumulate and are never cleared. **Partially functional.**

## Full trace

| Trace element | Reality | Exact source symbols | Evidence class |
|---|---|---|---|
| Public tool / action + exact schema | `request_credit(product, amountCents, ignored rating/primePct/guaranteePct/promotionalRateOffered/downPaymentPct)`; `get_lender_status(whatIf, guaranteePct, guaranteedAmountCents, baseRateBps)`; `record_returned_payment(supplierId)` | `finance-credit.ts:114-163,278-294,808-875`; `finance.ts:875-1006` | SV |
| Registration / availability predicate | M/A/E mutations, `*` reads; no caller-controlled pricing key in the credit handler schema except ignored args | `finance-credit.ts:104-114`; `registry.ts:498-517` | SV |
| Handler | `guaranteePct = CALIBRATED_LENDERS.fsaGuaranteed.federalGuaranteePct / 100` only for `government_guaranteed`; `guaranteePricingCents` fee/rate; fee marker `guarantee_fee_paid:<scheduledId>`; insufficient cash → `INSUFFICIENT_FUNDS` with `borrow_operating_line` enabling tool | `finance-credit.ts:273-330,338-343`; `engine/calibrated-finance.ts:432-436` | SV |
| Engine mutation | Fee posts `professional_fees`/`cash`; `lender_spread_step_up_pts += 1` on breach; rating marker replaced on returned payment | `finance-credit.ts:312-329`; `lender.ts:750-753`; `finance-credit.ts:826-839` | SV |
| Scheduler / Night caller | `interestAccrualNight` reads the step-up and adds it (in percentage points) to prime + credit spread before `accrueInterest` | `lending-night.ts:63-74` | SV |
| Persisted state + invariants | Fee marker and step-up live in `programsState`; rating marker `credit_rating:*` is replaced not appended | `finance-credit.ts:296-343,833-839`; `credit.ts:206-269` | SV |
| Observation / alert | `get_lender_status` exposes `standingBand`, `rating`, `guarantee.feeCents`, `guarantee.effectiveRateBps` | `finance.ts:958-994` | SV |
| Ledger / NAV settlement | Fee, waiver and returned-payment cash debits are balanced postings; NAV sees lower cash at the same tick | `finance-credit.ts:312-329,717-740,813-825`; `scoring.ts:501-524` | SV |
| Arithmetic | fee = round(amount × 0.9 × 150 / 10000); effective rate = base − round(200 × 0.9) = base − 180 bps at full FSA coverage | `lender.ts:867-919`; `finance-credit.ts:278-290` | SV-arith |

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| 150/200 bps math exact | SV-arith | `lender.ts:867-919` |
| Guarantee percent state-derived, caller ignored | SV | `finance-credit.ts:278-294`; `calibrated-finance.ts:432-436` |
| Fee posts once | SV | `finance-credit.ts:296-330` |
| Caller cannot claim discount without paying fee | SV | `finance-credit.ts:299-302,340-343,282-290` |
| Spread step-up applied once | SV | `lender.ts:750-753`; `lending-night.ts:66-74` |
| Step-up removed on cure | **Fails** | No decrement/reset writer (FL-10) |
| Bands move price/terms | **Fails** | `lenderStandingBand` only reaches `get_lender_status` (FL-09) |
| Guarantee discount affects live loan terms | Partial | Only `government_guaranteed` `rateBps` in `finance-credit.ts:290`; no standing/term consumer elsewhere |

## 7 gates

| Gate | Result | Note |
|---|---|---|
| Exposed | Pass | — |
| Reachable | Pass | Requires cash for the fee; enabling tool supplied |
| Executed | Pass | Fee posts; rate stored for disbursement |
| Effective | Partial | Real 150 bps fee; 200 bps discount is product-local; bands inert (FL-09) |
| Observable/recoverable | Pass | Fee/discount/rating/band disclosed |
| Settled/durable | Partial | Step-up is durable past cure (FL-10) |
| Repeatable/economical | Partial | Fee marker prevents double charge; economics unproven |

Related findings: **FL-09**, **FL-10**, **FL-13**, **FL-14**.

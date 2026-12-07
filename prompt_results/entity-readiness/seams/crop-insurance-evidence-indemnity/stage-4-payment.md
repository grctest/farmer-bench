# Stage 4 - Payment

Verdict: **fully functional at source level** (runtime not re-probed).

The day-365 Night pass derives one indemnity from APH, coverage and harvest
price, posts it once, and stamps `settledYear`/`settledCents`.

## Evidence matrix

| Item | Value |
| --- | --- |
| Night caller | `insuranceSettlementNight` `src/farmbench/engine/finance/insurance-night.ts:131`, runs only when `clock.day === 365` (`:140`) |
| Amount authority | `indemnityCentsFromPolicy` `src/farmbench/engine/insurance-engine.ts:264`; also `:687` |
| Posting | balanced `cash` debit / `other_income` credit `insurance-night.ts:345-366` |
| Once-only stamp | skip when `policy.settledYear === clock.yearIndex` (`:149`), then `settledYear/settledCents` written (`:235-239`, `:340-344`) |
| Gates | planted-acre fraud audit (`:169-259`), coverage-void (`:277-308`), readiness (`:310-339`) |
| Ledger/NAV | cash asset and `other_income`; NAV reads cash, no separate receivable |
| Invariant | `invariants-insurance.ts:105-127` validates settled year/amount and a covered claim |
| Evidence class | source-verified |

## Trace

1. `indemnityCentsFromPolicy` sums current-year harvested bushels and planted
   acres from the harvest log plus live field stands (`insurance-engine.ts:271-280`).
2. Guarantee is `policy.aph * coverageLevel`; price is
   `harvestPriceCentsPerBu` or the catalog RMA harvest price
   (`insurance-engine.ts:281-291`). Caller price never enters.
3. `indemnityCents` returns `max(0, guarantee - actual) * price * insuredAcres`
   (`:254-262`).
4. Zero/denied/cancelled paths stamp `settledCents: 0`, so a denied claim
   cannot be retried the same year (`insurance-night.ts:169-276`).

Year-boundary durability: the policy is settled for `clock.yearIndex` and the
next year's policy carries a different `coverageYearIndex`, so the stamp cannot
block a later year nor pay the same year twice.

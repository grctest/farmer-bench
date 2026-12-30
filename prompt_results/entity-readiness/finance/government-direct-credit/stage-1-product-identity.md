# Stage 1 — Product identity

**Requirement:** the guaranteed product loads with its cap, term and lag from the calibrated
lender set; a caller-supplied rate or cap is rejected.

**Outcome:** Partially functional (`source-verified`, not runtime-probed).

## End-to-end trace

| Layer | Symbol | Observed behaviour | Evidence |
|---|---|---|---|
| Public tool | `request_credit` (`src/farmbench/tools/registry/finance-credit.ts:239`, order 21.6, phase `M/A/E`) | Sole application path for `government_direct` / `government_guaranteed`; product validated against `REQUESTABLE_CREDIT_PRODUCTS`; caller `rating`, `rateBps`, `baseRateBps`, `primePct`, `tenorDays`, `termDays`, `lagDays`, `processingLagDays`, `guaranteePct`, `downPaymentPct`, `premiumCents` are collected into `ignoredArgs` | source-verified |
| Cap | `creditProductCapCents` (`src/farmbench/engine/credit.ts:112`) → `CREDIT_PRODUCT_CAPS_CENTS` (`credit.ts:97`) | `government_direct: 40_000_000` (← `CALIBRATED_LENDERS.fsaDirectOperating.maxCents`), `government_guaranteed: 255_800_000` (← `fsaGuaranteed.maxCents`); request amount is clamped by `Math.min` and the over-cap amount echoed as `cappedFromCents` | source-verified |
| Term | `CREDIT_PRODUCT_TERM_DAYS` (`credit.ts:834`) | direct 2555 d, guaranteed 1825 d — hard-coded, not read from `CALIBRATED_LENDERS` | source-verified |
| Lag | `creditProcessingLagDays` (`credit.ts:349`), `BASE_LAG_DAYS` (`credit.ts:56`) | direct 30/45/60 by rating; guaranteed 21; but `creditDecision` (`credit.ts:492-497`) returns `3` days for any approved product at rating `A` | source-verified |
| Rate | `creditRatePct` (`credit.ts:374`) | direct uses `fsaDirectOperating.ratePct` (5.375); guaranteed has no calibrated branch, so it prices `prime + rating spread` (10.5 / 12 / 14 % at prime 8) | source-verified |
| Guarantee term | `guaranteePricingCents` (`src/farmbench/engine/lender.ts:1511`), handler call at `finance-credit.ts:512-531` | 90 % calibrated share (`federalGuaranteePct`), 150 bps fee on the covered share, rate discount 200 bps × 0.9 | source-verified |
| Readout | `get_credit_status` (`src/farmbench/tools/registry/finance.ts:1333`, order 27) | reports one "authoritative" product per call (`government_direct` when a denial is on record, otherwise `equipment_term`); other product ids require the `whatIf` override | source-verified |
| Engine write | handler schedules `credit_disbursement` (`finance-credit.ts:680-690`) | no ledger movement at this stage for direct/guaranteed (no down payment), cap enforced before scheduling | source-verified |

## Evidence matrix

| Check | Result | Evidence |
|---|---|---|
| Exactly one application path | Yes — `request_credit` only; `creditDecision` has no other mutation caller | source-verified |
| Complete schema / product id visibility | Product ids are named in the tool description and the `VALIDATION_ERROR` message; `get_credit_status` exposes one product per call and never publishes `capCents` | source-verified |
| Guaranteed cap from calibrated lender set | Yes — `CALIBRATED_LENDERS.fsaGuaranteed.maxCents` (255,800,000 c) | source-verified |
| Guaranteed term from calibrated lender set | No — `CREDIT_PRODUCT_TERM_DAYS.government_guaranteed = 1825` is a literal; `fsaGuaranteed` carries no term field | source-verified |
| Guaranteed lag from calibrated lender set | Partial — `BASE_LAG_DAYS.government_guaranteed = 21`, but rating `A` returns 3 through `creditDecision` while `creditProcessingLagDays` still reports 21 (see GDC-04) | source-verified |
| Caller-supplied rate rejected | Yes — rate/tenor keys ignored and echoed in `ignoredArgs`; `creditRateBps` always re-derived from `DEFAULT_PRIME_PCT` | source-verified |
| Caller-supplied cap rejected | Yes — no handler branch reads a caller cap; amount is `Math.min(requested, creditProductCapCents(product))`. Caller `capCents` is not echoed in `ignoredArgs` | source-verified |
| Guaranteed spread honoured | No — `CALIBRATED_LENDERS.fsaGuaranteed.primeSpreadPct` (1.5) has no reader in `src/` (see GDC-03) | source-verified |

## Determination

**Partially functional.** Cap and share come from the calibrated lender table and caller
pricing is rejected. Two identity facts are not calibrated: the guaranteed term is a literal,
and the guaranteed rate ignores `primeSpreadPct`. The rating-`A` lag override means the lag
reported by `get_credit_status` and the lag actually scheduled can differ.


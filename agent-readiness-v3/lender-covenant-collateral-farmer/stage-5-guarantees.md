# Stage 5 — Guarantees

**Question:** do guarantee fees unlock otherwise denied credit, and is their cost real?

## Intended behavior (design docs)

`lat.md/finance.md#Lender covenants and collateral` says `GUARANTEE_FEE_BPS` prices a guarantee. `lat.md/enterprise-economics.md#Upkeep, insurance, and lending` ties lending terms to the advance rate. `src/farmbench/engine/credit.ts:1-8` says a weaker farm reaches government-direct pricing only after a documented commercial denial, filings and a processing lag; `CALIBRATED_LENDERS.fsaGuaranteed` (`src/farmbench/engine/calibrated-finance.ts:421-425`) publishes a 90% federal guarantee and a 1.5% prime spread — the data a guarantee pricing path would use. The intended covenant keeper prices a co-signer/guarantee, pays the fee, and turns a denial into affordable term credit.

## What works now (seed 1)

- The pricing maths is implemented and correct: `guaranteePricingCents` charges `GUARANTEE_FEE_BPS = 150` on the guaranteed share and discounts the rate by `GUARANTEE_RATE_DISCOUNT_BPS = 200` times coverage (`src/farmbench/engine/lender.ts:755-807`).
- `lenderReadoutExtras` exposes the pricing through `get_lender_status` when callers pass `guaranteePct`, `guaranteedAmountCents` and `baseRateBps` (`lender.ts:824-860`; `src/farmbench/tools/registry/finance.ts:1060-1091`). Probe: `guaranteePct:0.8, guaranteedAmountCents:1,000,000, baseRateBps:1050` returned `{guaranteedCents:800000, feeCents:12000, effectiveRateBps:890}` — the arithmetic is right.
- `government_guaranteed` is a real, requestable credit product: `request_credit` approved it, scheduled a disbursement, and the Night pass issues a term loan at the stored rate (`src/farmbench/tools/registry/finance-credit.ts:49-58`, `:242-290`; `src/farmbench/engine/finance.ts:412-449`).

## What is broken or missing now

- **LC-6a (High): guarantee pricing is a read-only calculator with no state mutation.** `guaranteePricingCents` is called only by `lenderReadoutExtras` (`lender.ts:853-857`), which is invoked only by `get_lender_status` — a read tool whose guarantee inputs are all caller arguments (`finance.ts:1066-1068`, `:1089-1091`). No tool charges `feeCents`, records a guarantee, applies `effectiveRateBps`, or changes underwriting. The probe's `feeCents:12000` never left the response; farm cash, debt and applications were unchanged. There is no `pledge_guarantee`/`price_guarantee` mutation tool (the relevant tool-name search returned only `get_lender_status`, `request_credit`, `record_credit_denial` and the collateral tools).
- **LC-6b (High): a guarantee does not unlock denied credit.** A denied `government_direct` application names `government_guaranteed` as a fallback in its response (`src/farmbench/engine/credit.ts:196-217`), but the next `request_credit government_guaranteed` call is approved unconditionally by `creditDecision`'s final branch (`credit.ts:261-266`) — no guarantee, fee, denial or filing is required. Probe: government_direct was denied `COMMERCIAL_DENIAL_REQUIRED`, then government_guaranteed was approved immediately at 1,200 bps with no fee in `funds` (only the rate key) and no guarantee marker in `applications`.
- **LC-6c (Medium): the calibrated FSA-guaranteed terms are ignored.** `CALIBRATED_LENDERS.fsaGuaranteed` publishes `primeSpreadPct:1.5` and `federalGuaranteePct:90` (`calibrated-finance.ts:421-425`), but `creditRatePct` prices `government_guaranteed` as `prime + RATING_SPREAD_PCT[B] = 8% + 4% = 1200 bps` (`credit.ts:152-170`, `:66-70`) — identical to an unguaranteed commercial term loan and much dearer than prime+1.5%. No 90% coverage or guarantee discount is applied.
- **LC-12 (Medium): the published guarantee processing lag is dead.** `BASE_LAG_DAYS.government_guaranteed = 21` (`credit.ts:53-63`), but `creditDecision`'s final branch returns `lagDays: rating === 'A' ? 3 : 7` (`credit.ts:261-266`), so the probe's government_guaranteed approval disbursed in 7 days, not 21. The same hardcoding affects `storage_facility` (30), `dealer_financing` (2) and `supplier_credit` (1).

## Exact fixes

1. **LC-6a:** add a `price_guarantee`/`pledge_guarantee` finance tool that takes `amountCents`, `guaranteePct` and a product, calls `guaranteePricingCents` with a **state-derived** base rate (`creditRateBps` from rating/prime), posts the `feeCents` as a balanced ledger entry, records a `guarantee:<product>:<pct>` application marker, and stores the discounted rate on the disbursement funds key. Add a probe asserting cash falls by the fee and the resulting term loan carries `effectiveRateBps`.
2. **LC-6b:** gate `government_guaranteed` in `creditDecision`/`creditProductAvailable` on a recorded guarantee marker, and make a commercial denial's fallback response an actionable `enablingTool` chain rather than a bare product name.
3. **LC-6c:** price `government_guaranteed` from `CALIBRATED_LENDERS.fsaGuaranteed` (prime + 1.5%, 90% coverage) instead of the generic rating spread, and reconcile it with `GUARANTEE_RATE_DISCOUNT_BPS`.
4. **LC-12:** have `creditDecision`'s final branch return `creditProcessingLagDays(product, rating)` instead of the hardcoded 3/7, preserving the A-rating 3-day exception only where documented.

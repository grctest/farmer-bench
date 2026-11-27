# 01 — Credit gates

**Gate fires: YES. Evidence label: source-verified** (no runtime probe).

## Design intent

`lat.md/finance.md#Credit and debt` and `#Lender covenants and collateral`: commercial denials, government fallback, caps on emergency micro-credit. Prompt expects `creditDecision`, rating signals, denial reasons and FSA fallback.

## Observed implementation

- `src/farmbench/engine/credit.ts:215-250` — `creditDecision(rating, amountCents, product, prerequisites)` validates amount (`:221-223`) and product (`:224-228`). `government_direct` requires `commercialDenialOnRecord === true` and a denial screen, returning `approved: false`, `product: 'government_guaranteed'`, `reason: 'COMMERCIAL_DENIAL_REQUIRED'` / `'NO_COMMERCIAL_DENIAL'`, `lagDays: 14` (`:231-250`). The fallback product is named in the rejection.
- `src/farmbench/engine/credit.ts:596-610` — `creditProductAvailable` returns `NO_NEW_CREDIT` at rating D and `COMMERCIAL_DENIAL_REQUIRED` for gated products.
- `src/farmbench/engine/credit.ts:353-371` — `ratingFromSignals` derives the published rating.
- `src/farmbench/engine/credit.ts:77-99` — `EMERGENCY_MICRO_LOAN_CAP_CENTS = 500_000` ($5,000); `CREDIT_PRODUCT_CAPS_CENTS` caps emergency micro at that value and all commercial products at `COMMERCIAL_CREDIT_MAX_CENTS = 100_000_000`. `emergencyMicroLoanDrawCents` at `:331-336` enforces `Math.min(requested, cap)`.
- `src/farmbench/engine/calibrated-finance.ts:482,530,559` — `CALIBRATED_LENDERS` and `commercialDenialReason` present and cited correctly.
- Tool surface: `tools/registry/finance-credit.ts:95,141,625,654` (`request_credit`), `tools/registry/finance.ts:368` (`request_emergency_micro`).

## Assessment

Rating-D farms are denied new credit and government-direct products require a recorded commercial denial; the emergency micro-credit cap is finite and enforced at draw. All prompt citations in these files are valid. Denial envelopes name the enabling fallback product, satisfying "agent is told the enabling remedy" for credit. No finding specific to this stage.

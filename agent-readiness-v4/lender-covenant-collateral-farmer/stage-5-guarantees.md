# Stage 5 — Guarantees (v4)

## Intended behavior

`prompts/43` §3.5 and `lat.md/enterprise-economics.md#Upkeep, insurance, and lending` require guarantee fees to unlock otherwise denied credit at a priced cost. v3 cited `GUARANTEE_FEE_BPS`, `guaranteePricingCents` and `CALIBRATED_LENDERS.fsaGuaranteed`.

## Current state

**Works (read-only).** `GUARANTEE_FEE_BPS = 150`, `GUARANTEE_RATE_DISCOUNT_BPS = 200` and `guaranteePricingCents` exist at `src/farmbench/engine/lender.ts:794-837` and are returned as `data.guarantee` by `get_lender_status` via `lenderReadoutExtras` (`:891`; `src/farmbench/tools/registry/finance.ts:1094-1096`). A `whatIf:true` status call can show a fee for caller-supplied `guaranteePct`/`guaranteedAmountCents`.

**Broken/missing — LC-6 still-open (High).** No tool in `src/farmbench/tools/` posts the fee, records a guarantee marker, or stores a discounted rate. `government_guaranteed` is in `REQUESTABLE_CREDIT_PRODUCTS` (`src/farmbench/tools/registry/finance-credit.ts:58`) and is approved unconditionally at prime + rating spread (`src/farmbench/engine/credit.ts#creditRatePct:152-170`, 1,200 bps at B/8) — no 150 bps fee, no rate discount, and no 90% FSA coverage from `CALIBRATED_LENDERS.fsaGuaranteed`. Source-verified, runtime not re-probed.

## Fix

Add a mutation tool that prices/posts the guarantee fee, records a guarantee marker in `programsState.applications` and stores the discounted rate; gate `government_guaranteed` on that marker and price from the calibrated FSA-guaranteed terms.

## Verdict

Guarantee pricing is still a calculator — the last headline lender lever with no state mutation or credit-unlocking effect.

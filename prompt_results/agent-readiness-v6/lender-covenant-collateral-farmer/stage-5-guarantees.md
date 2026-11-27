# Stage 5: Guarantees — lender-covenant collateral farmer

## Stage verdict

Fully functional at the technical layer (source-verified; runtime not re-probed).

## Scope

`request_credit product=government_guaranteed` versus `get_lender_status whatIf=true guaranteePct=...`; underwriting, cap, lag, rate, fee posting and whether the calculator is quote-only.

## Evidence matrix

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | `request_credit` (`finance-credit.ts`), `get_lender_status` preview | source-verified |
| Provider schema / fallback | `product`, `guaranteePct`, `whatIf`, `collateralId` keys registered | source-verified |
| Dispatcher validation | `creditDecision` underwrites A/B/C; D is denied (`finance-credit.ts:115`) | source-verified |
| Handler | `guaranteePct = CALIBRATED_LENDERS.fsaGuaranteed.federalGuaranteePct/100` (`:313-316`); `guaranteePricingCents` (`:320`) sets effective rate and guaranteed cents | source-verified |
| Engine mutation | Fee posted once with marker `guarantee_fee_paid:<scheduledId>` (`:346-377`); scheduled disbursement id from a monotonic sequence | source-verified |
| Scheduler / Night caller | `settleDueCreditDisbursements` pays the guaranteed amount at the lagged due day | source-verified |
| Persisted state / invariants | Fee marker prevents double charging; ids unique across settlements | source-verified |
| Observation / alert | `whatIf` preview reports rate/fee without mutation | source-verified |
| Ledger / NAV / scoring | Fee debits `professional_fees` and credits cash; guarantee increases approved amount | source-verified |

## Positive path

A guaranteed request underwrites, posts the fee once, and settles the guaranteed disbursement at the catalog lag with a lower effective rate.

## Negative / guard path

Insufficient fee cash returns `INSUFFICIENT_FUNDS` with pristine state; a denied rating never posts a disbursement.

## Exact source citations

- `src/farmbench/tools/registry/finance-credit.ts:300-400`
- `src/farmbench/engine/lender.ts#guaranteePricingCents`
- `src/farmbench/engine/calibrated-finance.ts#CALIBRATED_LENDERS`
- `src/farmbench/engine/credit.ts#creditDecision`, `#creditRateBps`

## Evidence labels

**source-verified**; no runtime probe. The guarantee is a **live credit mechanism**, not a quote-only calculator.

## Stage-specific findings

- **M-43-3 (Medium):** `get_lender_status whatIf=true guaranteePct=...` returns a preview that does not show the fee that `request_credit` will post (the fee is only computed in the request handler at `finance-credit.ts:320`). An agent planning with the quote can understate the cash needed; include `estimatedFeeCents` in the preview.

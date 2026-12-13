# Stage 5 - Guarantees

**Verdict: Partially functional. The guarantee is a live credit mechanism (fee posts, rate discounts), but scheduled principal is `requested + guaranteed` while the guarantee is priced on the requested amount (LEND-02).**

`request_credit product=government_guaranteed` resolves the guarantee share from the calibrated lender (90%), prices the fee at 150 bps of the guaranteed portion and the rate at base minus 200 bps × share, posts the fee, and schedules a disbursement. `get_lender_status whatIf=true guaranteePct=...` prices a hypothetical only.

## Trace

| Gate | Tool/action | Handler / engine | Evidence |
| --- | --- | --- | --- |
| Exposed | `request_credit` | `finance-credit.ts:180-595` | source-verified |
| Exposed | `get_lender_status` what-if | `finance.ts:1457-1530` → `lenderReadoutExtras` (`lender.ts:1390-1413`) |
| Reachable | rating and underwriting | `creditProductAvailable` (`credit.ts:652-683`), `creditDecision` (`:259-352`) |
| Effective | guarantee share from calibration | `CALIBRATED_LENDERS.fsaGuaranteed.federalGuaranteePct / 100` (`finance-credit.ts:416-420`; `calibrated-finance.ts:538-542`) |
| Effective | fee/rate pricing | `guaranteePricingCents` (`lender.ts:1303-1345`): `GUARANTEE_FEE_BPS = 150`, `GUARANTEE_RATE_DISCOUNT_BPS = 200` |
| Effective | fee posts once | fee marker + `postLedgerEntry` (`finance-credit.ts:436-487`) |
| Effective | approved principal | `min(amountCents + guaranteedCents, COMMERCIAL_CREDIT_MAX_CENTS)` (`:425-428`) |
| Effective | disbursement issues a term loan for that principal | `settleDueCreditDisbursements` (`finance.ts:820-905`) |
| Observable | guarantee fields in result | `finance-credit.ts:540-556` |
| Settled | professional fees / cash | `:470-487` |
| Repeatable | one pending disbursement per product | `DUPLICATE_CREDIT_REQUEST` (`:200-230`) |
| Runtime | a guaranteed loan cycle | not executed | not re-probed |

## Evidence matrix

| Claim | Symbol | Class |
| --- | --- | --- |
| Fee is 150 bps of the guaranteed share | `GUARANTEE_FEE_BPS` (`lender.ts:1297-1320`) | source-verified |
| Rate discount scales with coverage | `GUARANTEE_RATE_DISCOUNT_BPS * guaranteePct` (`:1324-1338`) | source-verified |
| Guaranteed share is 90% of the requested amount | `guaranteePct = 0.9`, `guaranteedCents = amountCents * 0.9` (`finance-credit.ts:416-424`) | source-verified |
| Disbursed principal is 1.9× the request | `amountCents + guaranteedCents` (`:425-428`) | source-verified |
| Product cap is applied before the guarantee uplift | `amountCents = min(requested, productCap)` (`:283`) then `:425-428` | source-verified |
| What-if only quotes | `lenderReadoutExtras` (`lender.ts:1390-1413`), no posting | source-verified |

## Gaps

- **LEND-02 (High):** a 90% guarantee adds the guaranteed portion *on top of* the requested principal (`finance-credit.ts:425-428`), so a capped 90% guarantee nearly doubles disbursed debt (bounded only by the 100M-cent commercial cap), while the fee and the rate discount are computed on the requested amount. The reported `guaranteePct`/`guaranteedCents` therefore describe 47% of the disbursed loan, not 90%. Fix: schedule `approvedAmountCents = amountCents` (with the guarantee covering `guaranteedCents` of it), or price the fee and the covered share from the final disbursed amount; do not add the covered share to principal.

Setup: seed 42 recorded, `realism_v1`, default opening scenario, 365-day horizon. Runtime not re-probed.

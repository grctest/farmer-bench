# Stage 1 — Product identity

Verdict: **Fully functional**. Evidence **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Current source | Result |
|---|---|---|
| Exposed | One `request_credit` tool (`tools/registry/finance-credit.ts:137-479`); product enum at 95-104; `TOOL_REGISTRY` uniqueness (`registry.ts:635-645`) | Pass |
| Cap | `CREDIT_PRODUCT_CAPS_CENTS.government_direct = CALIBRATED_LENDERS.fsaDirectOperating.maxCents = 40,000,000c` (`credit.ts:87-99`, `calibrated-finance.ts:498-503`) | Pass |
| Rate/term | `creditRatePct` uses the calibrated 5.375% (`credit.ts:198-200`); `CREDIT_PRODUCT_TERM_DAYS.government_direct = 2555` (638-649) | Pass |
| Caller economics | `rating`, `primePct` echoed in `ignoredArgs` (`finance-credit.ts:180-181`); amount clamped by `creditProductCapCents` (219-220) | Pass |

## Complete trace

- **Public tool**: `request_credit` / `borrow_credit` (M/A/E), `product:'government_direct'`, positive integer `amountCents`.
- **Handler**: validates the product against `REQUESTABLE_CREDIT_PRODUCTS`, rounds the amount, clamps to the published cap, ignores caller rating/prime/filing flags.
- **Engine mutation**: creates a `credit_disbursement` scheduled item and a `CREDIT-` loan id at settlement; no caller-supplied rate/cap enters state.
- **Night caller**: `finance/lending-night.ts#settlementSweepsNight` → `finance.ts#settleDueCreditDisbursements`.
- **Observation**: `get_credit_status` publishes the derived rate/cap/default prime and `cappedFromCents`.
- **Ledger/NAV**: one balanced `cash`/`term_loan` posting at disbursement; term loan feeds debt and interest accrual.
- **Exact symbols**: `CREDIT_PRODUCT_CAPS_CENTS`, `creditRatePct`, `creditProductCapCents`, `CALIBRATED_LENDERS.fsaDirectOperating`.

## Finding

None at this stage. `creditProductAvailable` drift is GOV-05 (stage 2/verification).

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. GOV-01 duplicate approved request still stacks a loan (money-mint risk); GOV-02..05 remain. Post-remediation context: OL-04 horizon guard returns `LEAD_TIME_EXCEEDS_HORIZON` before the guarantee fee posts. Current authoritative symbols: `src/farmbench/engine/credit.ts#lenderStandingTermFactor`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.

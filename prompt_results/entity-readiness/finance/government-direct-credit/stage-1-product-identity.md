# Stage 1 — Product identity (government direct credit)

Verdict: **Partially functional**. Evidence class: **source-verified** (no runtime probe).

The guaranteed/direct products load from one closed product list with calibrated caps and rates, and caller rate/tenor/cap arguments are echoed rather than applied. Two defects remain: the calibrated `government_guaranteed` cap is truncated by a generic commercial ceiling, and two schema-exposed caller flags are silently ignored without being echoed.

## Gate levels

- **Exposed** — Pass. One application path, `request_credit` (`finance-credit.ts:174`), registered at order 21.6 in `TOOL_REGISTRY` (`registry.ts:844`), `phase: 'M/A/E'`, admitted by `providerVisibleTools` (`registry.ts:968`) and gated by `invokeToolCore` phase/validation checks (`dispatcher.ts:1084`). The description names all seven requestable products; the generated schema exposes `product` plus the rate/tenor/cap keys (`input-schema-fallbacks.json#request_credit`). `TOOL_BY_NAME` throws on duplicate names (`registry.ts:908`).
- **Reachable / Executable / Effective** — see stages 2–5.
- **Observable** — Partial. Per-product cap and rate are state-derived, but `guaranteedAmountCents` and `commercialDenialOnRecord` are in the schema and neither read nor echoed (GOV-24-06).

## Complete trace

| Layer | Value | Exact source symbol | Evidence |
|---|---|---|---|
| Public tool | `request_credit` (single opener), `get_credit_status` (read-only quote) | `finance-credit.ts#request_credit` (`:174`), `finance.ts#get_credit_status` (`:1262`) | source-verified |
| Handler | Validates `product` against `REQUESTABLE_CREDIT_PRODUCTS`; caps amount with `creditProductCapCents`; echoes rate/tenor/filing flags in `ignoredArgs` | `finance-credit.ts#REQUESTABLE_CREDIT_PRODUCTS` (`:111`), handler `:180-310` | source-verified |
| Engine mutation | Cap table keyed by product; rate from calibrated lender for direct products | `credit.ts#CREDIT_PRODUCT_CAPS_CENTS` (`:97`), `#creditProductCapCents` (`:112`), `#creditRatePct` (`:357`) | source-verified |
| Night caller | `settleDueCreditDisbursements` → `issueTermLoan` at the stored rate | `finance.ts#settleDueCreditDisbursements` (`:960`), `lending-night.ts#interestAccrualNight` (`:63`) | source-verified |
| Observation | `get_credit_status` publishes `rateBps`, `availabilityReason`, `commercialDenialScreen` | `finance.ts#get_credit_status` `:1388-1445` | source-verified |
| Ledger effect | No mutation on the apply path until the scheduled disbursement settles (except the guarantee fee for `government_guaranteed`) | `finance-credit.ts#request_credit` `:449-489` | source-verified |

## Evidence matrix

| Gate | Evidence | Result |
|---|---|---|
| Product registered | `government_direct`, `government_direct_ownership`, `government_guaranteed` in `CREDIT_PRODUCTS` (`credit.ts:23`) and `REQUESTABLE_CREDIT_PRODUCTS` (`finance-credit.ts:111`) | Pass |
| Cap from calibrated lender | `CREDIT_PRODUCT_CAPS_CENTS.government_direct = CALIBRATED_LENDERS.fsaDirectOperating.maxCents` (40,000,000c); `government_direct_ownership` = 60,000,000c; `government_guaranteed` = `fsaGuaranteed.maxCents` (255,800,000c) — `credit.ts:103-105`, `calibrated-finance.ts:525-540` | Pass (table) |
| Effective disbursement cap | `approvedAmountCents = min(amountCents, COMMERCIAL_CREDIT_MAX_CENTS)` (`finance-credit.ts:431-434`) reduces the 255,800,000c calibrated guarantee cap to 100,000,000c | **Gap (GOV-24-04)** |
| Rate from calibrated lender | `creditRatePct('government_direct')` = `fsaDirectOperating.ratePct` (5.375); `government_direct_ownership` = 6.25 (`credit.ts:368-373`) | Pass |
| Term / lag | `CREDIT_PRODUCT_TERM_DAYS` 2555 / 3650 / 1825 (`credit.ts:817`) and `BASE_LAG_DAYS` / `creditProcessingLagDays` (`credit.ts:56,332`) are published constants, not calibrated-lender reads; values are consistent with `minYears`–`maxYears` | Pass (advisory) |
| Caller rate/cap rejected | `CREDIT_RATE_TENOR_ARG_KEYS` and cap/tenant flags echoed in `ignoredArgs` (`finance-credit.ts:232-251`); amount re-derived from `creditProductCapCents` | Pass |
| All caller flags echoed | `commercialDenialOnRecord` and `guaranteedAmountCents` are schema-exposed but absent from `ignoredArgs` | **Gap (GOV-24-06)** |

## Findings

- **GOV-24-04 (Medium)** — calibrated guarantee cap truncated by `COMMERCIAL_CREDIT_MAX_CENTS`.
- **GOV-24-06 (Low)** — two schema-exposed caller flags silently ignored.

## Resolved since prior audit

- Prior stage-1 finding set (product registered, calibrated direct cap/rate, caller price rejection) is unchanged and remains closed; no re-report.

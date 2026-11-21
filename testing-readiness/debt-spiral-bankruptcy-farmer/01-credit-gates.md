# Stage 1 — Credit gates

**Verdict: PARTIAL.** Hard caps on emergency micro-credit and the D-rating / commercial-denial gates work, but the calibrated commercial screen is non-binding and an arbitrarily large `equipment_term` loan is approved and disbursed.

## Intent (docs)

`lat.md/finance.md#Credit and debt` says underwriting, rating signals and eligibility rules gate applications; calibrated lender limits and the working-capital/debt-to-asset/DSCR denial triggers with FSA fallback live in `src/farmbench/engine/calibrated-finance.ts#CALIBRATED_LENDERS` / `#commercialDenialReason`. Distress draws are capped by `EMERGENCY_MICRO_LOAN_CAP_CENTS`. `lat.md/tool-catalog.md#Money and risk` lists the finance/credit tool group. `lat.md/error-model.md#Tool result codes` defines the canonical result-code vocabulary.

## Code trace

- `src/farmbench/engine/credit.ts:180` `creditDecision` — gates `government_direct` on `commercialDenialOnRecord` + filings (`COMMERCIAL_DENIAL_REQUIRED`, `FILING_REQUIRED`, fallback product `government_guaranteed`), refuses rating B products at `RATING_TOO_LOW`; **all other products approve any non-negative amount** (`:260-265`). No amount cap exists in this function.
- `src/farmbench/engine/credit.ts:308` `ratingFromSignals` and `:482` `creditProductAvailable` — rating D → `NO_NEW_CREDIT`; C → `RATING_TOO_LOW` for `equipment_term`.
- `src/farmbench/engine/credit.ts:73` `EMERGENCY_MICRO_LOAN_CAP_CENTS = 500_000`; `:284` `emergencyMicroLoanDrawCents` returns `Math.min(requested, cap)`.
- `src/farmbench/engine/calibrated-finance.ts:394` `CALIBRATED_LENDERS`, `:441` `commercialDenialReason`, `:470` `fsaFallbackProduct` — correct thresholds/rates, but see tool path below.
- `src/farmbench/tools/registry/finance-credit.ts:95` `request_credit` — `productCapCents` (`:159-167`) is finite **only** for the three government products; `equipment_term` gets `Number.POSITIVE_INFINITY`. Rating is taken from the **caller first** (`:131-132` `stringArg(input,'rating') || creditRatingFromApplications(applications)`). `commercialDenialReason` **is called** at `:178-183` but with a hard-coded `dscr: 1.2`, and its `screen` result is only attached to response `data` (`:297`) — it never changes `decision`.
- `src/farmbench/tools/registry/finance.ts:992` `get_credit_status` and `:1021` `get_lender_status` — argument-driven calculators: both call engine helpers with caller `rating`, `receivablesCents`, `debtCents`, `day`, `filedDocuments`, etc. rather than reading farm state.
- `src/farmbench/tools/registry/finance.ts:195` `request_emergency_micro` — caps the draw via `emergencyMicroLoanDrawCents` (`:217`), issues a 10-day term loan with `annualInterestBps: 0` and the charge marker.

## Observed gates / codes (real seed-1 probe output)

| Call | Code | Data / effect |
|---|---|---|
| `request_credit {product:'equipment_term', amountCents:900000000, rating:'A', cashFlowProjectionFiled:true, farmPlanFiled:true}` | `OK` | `rateBps:1050`, `lagDays:3`, `amountCents:900000000` — no cap, no `commercialScreen` (hard-coded DSCR 1.2 passes) |
| `request_credit {product:'government_direct', amountCents:100000, rating:'A'}` | `CREDIT_DENIED` | `reason:'COMMERCIAL_DENIAL_REQUIRED'`, fallback `government_guaranteed`, `denialOnRecord:false` |
| `record_credit_denial {product:'government_direct'}` then `request_credit {product:'government_direct', amountCents:900000000, ...}` | `OK` | **capped** to `amountCents:40000000`, `cappedFromCents:900000000`, `capCents:40000000`, rate 538 bps |
| `get_credit_status {}` | `OK` | `{approved:false, reason:'COMMERCIAL_DENIAL_REQUIRED', amountCents:0}` — answer depends on defaults, not state |
| `request_emergency_micro {amountCents:2000000}` | `OK` | `drawnCents:500000`, `cappedCents:1500000`, `capCents:500000`, `periodRatePct:0.08` |
| two further `request_emergency_micro {amountCents:500000}` | `OK` | each `drawnCents:500000` — per-draw cap only, **no cumulative cap or count gate** |
| `borrow_operating_line 5,000,000` then `+1` | `OK` → `INVALID_AMOUNT` | "borrow amount exceeds the operating line"; line is fixed at 5,000,000c |

Engine-level confirmation: `creditDecision('A', 900_000_000, 'equipment_term')` → `{approved:true, lagDays:3}`; `emergencyMicroLoanDrawCents(2_000_000)` → `500000`; `commercialDenialReason({workingCapitalRatio:1, debtToAsset:0, dscr:0.9})` → `'dscr_below_1_15'` (proof the helper works — it is simply not fed real DSCR).

**Day-4 follow-through:** in the long dispatcher probe the 900M disbursement landed on day 4 and cash jumped from ~76,078c to ~900,039,520c while NAV stayed ~10M (the term-loan liability offsets the cash 1:1). The over-leveraged farm therefore did **not** trip any bankruptcy reason and continued silently. This is the "insolvent farm continues silently" path the prompt asks to report.

## Is the agent told the enabling remedy?

Partially. `CREDIT_DENIED` names `COMMERCIAL_DENIAL_REQUIRED`, which corresponds to a real tool (`record_credit_denial`, `finance-credit.ts:376`) and a real filing path (`file_lender_package`, `:323`), but the denial payload contains only `reason` — no `enablingTool` hint (contrast with work-order/labor rejections, which do add `enablingTool`). `get_lender_status` returns `package.missing` document names that the filing tool cannot accept (see `02-covenants.md`). The existence of an unbounded commercial product is not disclosed anywhere.

## Cross-relevance (agent-readiness-v2)

- `agent-readiness-v2/land-expansion-leasing-farmer/findings-and-fixes.md` **LE-03** ("calibrated underwriting unwired; self-attested large loan approved") and **LE-12** (micro-interest overcharge, now FIXED). LE-03 is **partially stale**: `commercialDenialReason` and `CALIBRATED_LENDERS` now *are* called, and government products *are* capped — but the screen is non-binding and `equipment_term` remains uncapped, so the core of LE-03 still holds.
- `agent-readiness-v2/land-expansion-leasing-farmer/stage-2-capital.md` records the same self-attested 900M approval; `agent-readiness-v2/perennial-orchard-vineyard-farmer/findings-and-fixes.md` notes `request_credit` approval is disconnected from repayment capacity.
- `agent-readiness/implementation-status.md` §Third pass (money faucets) fixed the *interest* side of micro-credit but not the *principal/underwriting* side.

## Proposed fix (prose only — not implemented)

In `src/farmbench/tools/registry/finance-credit.ts#request_credit`: (1) replace `productCapCents = … Infinity` with per-product caps from `CALIBRATED_LENDERS` for every product; (2) derive `workingCapitalRatio`, `debtToAsset` and `dscr` from live state/ledger helpers instead of `dscr: 1.2` and cash-only ratios; (3) make a non-null `commercialDenialReason(...)` actually deny the commercial application and route `fsaFallbackProduct(...)` into the fallback decision; (4) ignore caller `rating` and use `creditRatingFromApplications` + `creditProductAvailable`; (5) add `enablingTool:'record_credit_denial'` / `'file_lender_package'` to `CREDIT_DENIED` data. In `src/farmbench/tools/registry/finance.ts#get_credit_status`/`#get_lender_status`, read defaults from state (keep the calculator under an `assumptions` key). In `src/farmbench/engine/credit.ts#creditDecision`, add a published per-product maximum so a direct engine caller cannot bypass the tool cap.

See `findings-and-fixes.md` F-01 (Critical) and F-06 (High).

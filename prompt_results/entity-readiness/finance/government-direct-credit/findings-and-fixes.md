# Findings and fixes — Government direct credit (renewed analysis, 2026-11-30 current-source trace)

Ranking: **Critical** = core-loop blocker / corruption / crash / money mint; **High** = advertised capability dead, materially misleading or exploitable; **Medium** = partial mechanic, hidden state or material friction; **Low** = localized schema/document/helper drift.

Verdict: **Partially functional**. Technical support: Caller flags echoed in `ignoredArgs`, calibrated caps, advisory denial marker, horizon guard and Night settlement live. Economic result: No entity economics evidence; horizon guard returns `LEAD_TIME_EXCEEDS_HORIZON` before the guarantee fee posts.

**Renewal trace.** All statuses re-derived from current `src/farmbench` by direct symbol reads; prior dated reports are **committed-artifact** leads only. No live model provider, full test suite or `bun test` was run, so no claim here is **runtime-probed**. A helper, constant, notice or state field with no live caller is not an implemented loop.

**Current symbols verified in this renewal:** `src/farmbench/engine/credit.ts#lenderStandingTermFactor`.

## Open findings

## GOV-01 [Critical] Repeated `request_credit` duplicates the loan

`request_credit` (`tools/registry/finance-credit.ts:147-479`) allocates a fresh monotonic `scheduledId` (`credit_request_seq`, lines 350-358) for every approved call and pushes a new `credit_disbursement` scheduled item (441-451). There is no check for an existing pending `credit_disbursement` of the same product, no one-loan-per-product/year guard, and `creditProductAvailable` is not consulted. `settleDueCreditDisbursements` (`engine/finance.ts:668-753`) issues one `issueTermLoan` per due item, each posting a `cash` debit / `term_loan` credit (finance.ts:396-423). Two approved `government_direct` calls therefore mint a second 40,000,000c cash posting and debt record under distinct ids.

- **Exact fix**: in `tools/registry/finance-credit.ts#request_credit`, before scheduling, reject when a pending `CREDIT_DISBURSEMENT_KIND` item with the same `productId` exists (`DUPLICATE_CREDIT_REQUEST`, echo pending id and `enablingTool:'get_credit_status'`); alternatively key one loan per product per crop year in `programsState.applications`.
- **Positive regression**: first request schedules one item; an immediate second request returns the duplicate code with no new scheduled item, cash or debt.
- **Negative regression**: a different product, or a new year after the prior item settled, can still request once; a denied request posts no disbursement.

## GOV-02 [High] Supplier hold writes an authoritative commercial denial

`COMMERCIAL_CREDIT_PRODUCTS` (`tools/registry/finance-credit.ts:109-113`) includes `supplier_credit`. When a supplier hold is on record, the handler returns `SUPPLIER_HOLD` (248-258) and then, at lines 276-281, appends `COMMERCIAL_DENIAL_PREFIX + product` because the decision was not approved. `commercialDenialOnRecord` (`engine/credit.ts:688-695`) reads that marker, and `creditDecision` (231-268) treats it as the gate unlocking `government_direct`. A payment hold is not a credit-underwriting denial, so the gate is satisfied by the wrong authority.

- **Exact fix**: only write `COMMERCIAL_DENIAL_PREFIX` when the adverse reason is an underwriting denial (`COMMERCIAL_DENIAL_REQUIRED`/`NO_COMMERCIAL_DENIAL`/`RATING_TOO_LOW`); exclude `SUPPLIER_HOLD` in `finance-credit.ts#request_credit` line 276.
- **Positive regression**: a genuinely declined commercial application records the denial and unlocks direct credit.
- **Negative regression**: a supplier hold returns `SUPPLIER_HOLD` and leaves `commercialDenialOnRecord` false; a forged `record_credit_denial` claim remains non-authoritative.

## GOV-03 [Medium] 14-day fallback is advisory-only

`creditDecision` (`engine/credit.ts:231-261`) returns an adverse decision carrying `product:'government_guaranteed'`, `lagDays:14` when the denial/filing gates fail. The tool's denial branch (`finance-credit.ts:274-306`) only returns `CREDIT_DENIED` data; it never schedules a `credit_disbursement`. `fsaFallbackProduct` (`calibrated-finance.ts:556-564`) is likewise a read-only classifier. Per the prompt scope guardrail, this advisory leg is reported rather than assumed to pay.

- **Exact fix**: either schedule a `credit_disbursement` for the fallback product at `day + 14` on an adverse decision (with its own cap/rate/id), or remove the product/lag from the decision payload and label it explicitly advisory in `get_credit_status`.
- **Positive regression**: a documented denial produces either one scheduled 14-day disbursement or an explicit `advisoryOnly:true` marker.
- **Negative regression**: an approved `government_direct` request still schedules exactly one item.

## GOV-04 [Medium] Documented lag can exceed the horizon

`creditProcessingLagDays('government_direct', rating)` (`engine/credit.ts:161-175`) returns 30 (A), 45 (B) or 60 (C) days. `request_credit` (`finance-credit.ts:308-325`) rejects when `day + lag > day 365` with `LEAD_TIME_EXCEEDS_HORIZON`. A C-rated application after day 305, a B-rated one after day 320, or an A-rated one after day 335 therefore cannot disburse inside a 365-day run — no cash, no debt, despite an approved underwriting decision.

- **Exact fix**: publish the last application day per rating in `get_credit_status` (`nextApplicationDay`) and/or allow the scheduled due date to roll into `yearIndex + 1` with a disclosed `settlementYearIndex`.
- **Positive regression**: an application before the published day schedules one disbursement inside the horizon.
- **Negative regression**: a late application returns the specific horizon code with no state change.

## GOV-05 [Low] `creditProductAvailable` is not on the live government-direct path

`creditProductAvailable` (`engine/credit.ts:597-628`) encodes the same denial/rating gates, but its only live engine caller is `tools/registry/machinery.ts#dealerFinancingDecision` (line 375). `request_credit` calls `creditDecision` directly (line 259) and uses `creditProductCapCents`/`CREDIT_PRODUCT_CAPS_CENTS` (219-220) for size. The helper is exported publicly but is not the implemented authority for this instrument.

- **Exact fix**: call `creditProductAvailable(product, rating, prerequisites)` in `request_credit` before `creditDecision` and surface its `reason`, or document `creditDecision` as the single authority in `lat.md/finance.md#Credit and debt`.
- **Positive regression**: both predicates agree on an approved and a denied request.
- **Negative regression**: a caller-supplied rating/filing flag is still ignored (echoed in `ignoredArgs`).


## Resolved since the prior audit

- None: no prior deliverable existed at this path; every finding above was derived from current source.
- Confirmed live and **not** findings: caller `cashFlowProjectionFiled`/`farmPlanFiled`/`rating`/`primePct` are ignored (`finance-credit.ts:180-195`); `record_credit_denial` writes only `unverified_denial_claim:` and returns `ADVISORY_ONLY` (632-673); caps derive from `CALIBRATED_LENDERS` (`credit.ts:87-99`, `calibrated-finance.ts:482-519`); Night settlement is `lending-night.ts:89`.
- No runtime probe was executed; no dispatcher success is asserted.

- **Resolved:** OL-04 horizon guard returns `LEAD_TIME_EXCEEDS_HORIZON` before the guarantee fee posts. Evidence: **source-verified**.
- **Resolved:** `credit.ts#lenderStandingTermFactor` and `#supplierHoldOnRecord` are the current standing/hold authorities. Evidence: **source-verified**.


## Renewal (current source, 2026-11-30)

Renewed on 2026-11-30 against current source. Verdict: **Partially functional**. Core gap: GOV-01 duplicate approved request still stacks a loan (money-mint risk); GOV-02..05 remain. Open and resolved counts are stated in `README.md`; no source, test, catalog, configuration, prompt, golden artifact or `lat.md/` file was modified during this renewal.

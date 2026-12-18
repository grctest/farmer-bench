# Findings and fixes — government direct credit

Re-derived from current source at snapshot `4c62961e3`. All findings **source-verified**; no runtime probe was run.
Severity order: Critical > High > Medium > Low. No Critical findings.

---

## GOV-24-01 — High — denial gate bypassed for `government_direct_ownership`

- **Where**: `src/farmbench/engine/credit.ts#creditDecision` (`:401-484`). The only commercial-denial check is inside `if (product === 'government_direct')`. `REQUIRES_COMMERCIAL_DENIAL` (`:44-47`) includes `government_direct_ownership`, and `creditProductAvailable` (`:789-799`) refuses it with `COMMERCIAL_DENIAL_REQUIRED`, but `creditDecision` approves it at ratings A/B with no denial marker. `src/farmbench/tools/registry/finance-credit.ts#request_credit` (`:316-335`) decides with `creditDecision`, so `availabilityReason` can say unavailable while a disbursement is scheduled.
- **Why**: one of the three government-direct products is freely requestable without the denial the published rule requires; the two authorities disagree.
- **Fix**: in `credit.ts#creditDecision`, change the gate condition from `product === 'government_direct'` to `requiresCommercialDenial(product)` so both products require `commercialDenialOnRecord === true` and a non-null `commercialDenialScreen`; keep the `cashFlowProjectionFiled`/`farmPlanFiled` checks scoped to `government_direct` (or add them to both, matching the intended policy).
- **Positive regression**: an A/B-rated farm with no recorded denial requesting `government_direct_ownership` is denied `COMMERCIAL_DENIAL_REQUIRED` with no scheduled item; after an authoritative `commercial_denial:` marker it approves and schedules exactly one disbursement.
- **Negative regression**: `record_credit_denial` (forged claim) never unlocks either product; `availabilityReason` and the decision agree for both products at every rating.

## GOV-24-02 — Medium — the documented 14-day guaranteed fallback does not pay

- **Where**: `src/farmbench/engine/credit.ts#creditDecision` (`:401-431`) returns `approved:false, product:'government_guaranteed', lagDays: CREDIT_FALLBACK_ADVISORY_LAG_DAYS (14)` for `COMMERCIAL_DENIAL_REQUIRED`, `NO_COMMERCIAL_DENIAL` and `FILING_REQUIRED`. `src/farmbench/tools/registry/finance-credit.ts#request_credit` denial branch (`:336-378`) sets `advisoryOnly: true` and `fallbackDisbursementScheduled: false`.
- **Why**: the response looks like a guaranteed-loan decision, but no disbursement is scheduled; the agent must issue a second request. The prompt explicitly forbids assuming an advisory leg pays.
- **Fix**: either schedule one labelled `credit_disbursement` for `government_guaranteed` after the 14-day advisory lag on the denial path (with the same unique-id and once-guarantee-fee discipline), or add `requiresNewApplication: true` and `enablingTool: 'request_credit'` (with the product already named) to the denial data so the advisory nature is explicit.
- **Positive regression**: a denied direct request either schedules exactly one labelled guaranteed disbursement or clearly reports a new application is required; lag shown matches the published 14 days.
- **Negative regression**: the first (denial) call never posts cash, creates a loan, or charges a guarantee fee; no caller flag turns the advisory leg into a settlement.

## GOV-24-04 — Medium — calibrated guarantee cap is truncated by a generic commercial ceiling

- **Where**: `src/farmbench/tools/registry/finance-credit.ts#request_credit` (`:275-276`, `:431-434`): `amountCents = min(requested, creditProductCapCents(product))` can reach `CREDIT_PRODUCT_CAPS_CENTS.government_guaranteed = CALIBRATED_LENDERS.fsaGuaranteed.maxCents = 255,800,000c` (`credit.ts#CREDIT_PRODUCT_CAPS_CENTS:105`), but `approvedAmountCents = min(amountCents, COMMERCIAL_CREDIT_MAX_CENTS = 100,000,000c)`.
- **Why**: the calibrated FSA guarantee limit is unreachable; the response can advertise `capCents` 255.8M while disbursing at most 100M. `lat.md/finance.md#Credit and debt` describes per-product calibrated caps *plus* a separate commercial cap.
- **Fix**: size `approvedAmountCents` from `productCapCents` (i.e. `creditProductCapCents(product)`) for all requestable products and drop the blanket `COMMERCIAL_CREDIT_MAX_CENTS` min on this path; keep the finite cap in `creditProductCapCents` so no product is unbounded.
- **Positive regression**: a request of 255,800,000c for `government_guaranteed` schedules exactly 255,800,000c; `government_direct` still schedules at most 40,000,000c.
- **Negative regression**: no product disburses above its calibrated cap; caller amount/rate/cap keys remain in `ignoredArgs`.

## GOV-24-07 — Medium — calibrated commercial-denial screen never denies commercial credit

- **Where**: `src/farmbench/engine/credit.ts#creditDecision` (`:440-484`) never reads `prerequisites.commercialDenialScreen`; it is read only for `government_direct` (`:411`). `src/farmbench/tools/registry/finance-credit.ts#request_credit` computes `screen = commercialDenialReason({...})` (`:291-295`) and passes it (`:301-310`) but only writes `commercial_denial:<product>` when a commercial product is denied (`:336-357`). The only denial reason a commercial product produces is `RATING_TOO_LOW` from a C-rated `equipment_term` request.
- **Why**: an A/B-rated farm that fails the calibrated working-capital / debt-to-asset / DSCR triggers is approved for commercial credit, so no authoritative denial is written and `government_direct` is unreachable — the documented fallback path is severed.
- **Fix**: in `credit.ts#creditDecision`, return `approved:false` with reason `COMMERCIAL_UNDERWRITING_FAILED` for `equipment_term`/`dealer_financing`/`supplier_credit` when `prerequisites.commercialDenialScreen !== null` (keep the C-rating branch and the `SUPPLIER_HOLD` exclusion in the handler's denial-writer test).
- **Positive regression**: a B-rated farm failing the working-capital ratio requests `equipment_term`, is denied, and writes `commercial_denial:equipment_term`; after filings, `government_direct` becomes approvable.
- **Negative regression**: a farm clearing all three triggers still receives commercial credit with no denial marker; `fsaFallbackProduct` and `commercialDenialReason` stay on the same calibrated table.

## GOV-24-03 — Low — two underwriting authorities can disagree on `FILING_REQUIRED`

- **Where**: `src/farmbench/engine/credit.ts#creditProductAvailable` (`:779-810`) does not check `cashFlowProjectionFiled`/`farmPlanFiled`, while `creditDecision` (`:420-431`) returns `FILING_REQUIRED`. `src/farmbench/tools/registry/finance-credit.ts#request_credit` (`:311-315`, `:372`) computes `availability` and echoes `availabilityReason: null` on a `FILING_REQUIRED` denial; `src/farmbench/tools/registry/finance.ts#get_credit_status` (`:1388-1445`) returns both fields.
- **Why**: a status/denial response can show "available" next to a `FILING_REQUIRED` refusal.
- **Fix**: make `creditDecision` the single gate by calling `creditProductAvailable` at the top of `creditDecision` and returning its reason when unavailable (or add the two filing checks to `creditProductAvailable`); stop emitting a contradictory `availabilityReason` on a denial.
- **Positive regression**: for every product/rating/prerequisite combination, `availability.available === decision.approved` and the reasons match.
- **Negative regression**: no caller boolean (`cashFlowProjectionFiled`, `farmPlanFiled`, `commercialDenialOnRecord`) can change either result.

## GOV-24-05 — Low — status lag readout can disagree with the decision lag

- **Where**: `src/farmbench/tools/registry/finance.ts#get_credit_status` (`:1399-1401`) sets `processingLagDays = creditProcessingLagDays(product, rating)`, while `credit.ts#creditDecision` (`:475-483`) returns `lagDays = 3` for rating A on generic products (including `government_guaranteed`, whose table lag is 21). The advisory fallback lag is 14 (`CREDIT_FALLBACK_ADVISORY_LAG_DAYS`).
- **Why**: an agent can be told a lag that is not the disbursement date actually scheduled.
- **Fix**: set `processingLagDays = decision.lagDays` in `get_credit_status` and publish the table value separately as `publishedLagDays`; label the 14-day advisory lag explicitly as `advisoryLagDays` in the denial response.
- **Positive regression**: `get_credit_status.processingLagDays === decision.lagDays` for every product/rating.
- **Negative regression**: no advisory lag is presented as a settlement date.

## GOV-24-06 — Low — two schema-exposed caller flags are silently ignored

- **Where**: `src/farmbench/tools/input-schema-fallbacks.json#request_credit` advertises `commercialDenialOnRecord` and `guaranteedAmountCents`; `src/farmbench/tools/registry/finance-credit.ts#request_credit` (`:229-251`) builds `ignoredArgs` without either key, and neither is read by the handler.
- **Why**: violates the codebase boundary convention that an accepted-but-unmodelled argument is echoed as ignored, so an agent may believe a forged denial flag or guarantee amount took effect.
- **Fix**: add `'commercialDenialOnRecord'` and `'guaranteedAmountCents'` to the `ignoredArgs` push loop in `finance-credit.ts#request_credit` (alongside `rating`, `cashFlowProjectionFiled`, `farmPlanFiled`, …).
- **Positive regression**: a call supplying either key returns it in `ignoredArgs` with `OK`/`CREDIT_DENIED` as appropriate.
- **Negative regression**: neither key changes `denialOnRecord`, the approved amount, or the guarantee fee.

## GOV-24-08 — Low — post-settlement re-application can create a second loan in the same year

- **Where**: `src/farmbench/engine/credit.ts#hasPendingCreditDisbursement` (`:1014-1023`) scans only `state.scheduled`; `src/farmbench/engine/finance.ts#settleDueCreditDisbursements` (`:1026-1028`) removes the scheduled item after settlement; `issueTermLoan` (`:455`) only rejects a duplicate *id*, and each re-application mints a new `CRD-…` sequence id (`finance-credit.ts:435-448`).
- **Why**: the resolved GOV-01 guard prevents only two *pending* disbursements; after the first settles, a second `request_credit` for the same product in the same crop year is approved and issues a second term loan. This is a residual, not a re-report of GOV-01.
- **Fix**: add `hasSettledCreditDisbursement(state, product, yearIndex)` scanning `state.finance.termLoans` for ids matching `CREDIT-${product}-CRD-${yearIndex}-` and combine it with `hasPendingCreditDisbursement` in the `request_credit` duplicate guard.
- **Positive regression**: a second application for the same product after settlement is refused `DUPLICATE_CREDIT_REQUEST` with `enablingTool:'get_credit_status'`; a different product in the same year is still allowed.
- **Negative regression**: the first disbursement still posts exactly one cash/term-loan pair and persists through the tick and year boundary.

---

## Resolved / cross-checked — not re-reported as open

- **GOV-01** — `request_credit` rejects a second *pending* disbursement per product via `hasPendingCreditDisbursement` (`credit.ts:1014`, `finance-credit.ts:209`).
- **OL-04** — horizon guard `LEAD_TIME_EXCEEDS_HORIZON` returns before the guarantee fee posts (`finance-credit.ts:383-410` before `:449`).
- **GOV-02** — not present: a supplier hold (`record_returned_payment`) writes `SUPPLIER_HOLD_PREFIX` and a rating event, not an authoritative `commercial_denial:`; the sole writer of that prefix is an adverse commercial `request_credit`.
- **GOV-03** — confirmed: the 14-day fallback is advisory-only (`advisoryOnly:true`, `fallbackDisbursementScheduled:false`). Reported as GOV-24-02, not assumed to pay.
- **GOV-04** — all published processing lags are ≤75 days; terms can exceed 365 but are debt horizons, not disbursement lags. Cross-year settlement is refused by the crop-year guard. No open defect.
- **GOV-05** — confirmed: `creditProductAvailable` is off the live decision path; tracked as GOV-24-03.

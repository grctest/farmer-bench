# Findings and fixes — government direct credit

Counts (original): **0 Critical, 0 High, 3 Medium, 2 Low.**
Counts (enhanced): **0 Critical, 0 High, 5 Medium, 3 Low.**
Evidence setup: seed 42, current ruleset, `standard diversified farm`, 365 days. Runtime not re-probed.

---

## GOV-01 — Guaranteed fallback is advisory only, never disbursed (Medium, source-verified)

**Where:** `src/farmbench/engine/credit.ts#creditDecision` (`credit.ts:275-311`); `src/farmbench/tools/registry/finance-credit.ts:317-356`.

**What:** when government direct is refused, the decision names `product:'government_guaranteed'` and an advisory lag, but the handler returns `CREDIT_DENIED` with `fallbackDisbursementScheduled:false` and creates no scheduled item. The advertised 14-day fallback never pays.

Re-verified: `credit.ts:275-312` (all three refusal branches name `government_guaranteed` with `CREDIT_FALLBACK_ADVISORY_LAG_DAYS`); `finance-credit.ts:339-356` returns `CREDIT_DENIED` with `advisoryOnly:true` and no `scheduled` mutation (source-verified).

**Why it matters:** the agent is told a fallback product exists but cannot obtain it from that path; the capability is materially misleading.

**Exact fix:** either schedule a `government_guaranteed` disbursement on the fallback branch (with its own cap/rate/availability checks and a response `fallbackScheduledId`), or change the refusal payload to say the fallback must be applied for explicitly and remove the fallback product/lag fields.

**Regression scenarios:**
- Positive: denied commercial applicant → a `government_guaranteed` scheduled item exists and disburses after its lag.
- Negative: if kept advisory, the refusal must not claim a product/lag; `fallbackDisbursementScheduled` remains false and no scheduled item is created.

---

## GOV-02 — Duplicate guard is pending-only, not per product per year (Medium, source-verified)

**Where:** `src/farmbench/tools/registry/finance-credit.ts:191-208`; `src/farmbench/engine/credit.ts#hasPendingCreditDisbursement` (`credit.ts:886-896`); settlement removes the item at `engine/finance.ts:799-801`.

**What:** the guard message says "one pending credit disbursement per product per year", but it only checks `state.scheduled`. After the first disbursement settles, a second same-product request in the same year is approved and issues another term loan.

Re-verified: `finance-credit.ts:191-208` (message at `:202`) and the outer wrapper `registry/finance.ts:288-320` both read only `state.scheduled`; `credit.ts:886-896` has no year dimension; `engine/finance.ts:789-801` deletes the scheduled item and its funds keys at settlement; no `credit_applied:*` marker exists anywhere (source-verified).

**Why it matters:** repeated borrowing beyond the intended annual product limit; the guard's own contract is false.

**Exact fix:** persist a per-product application marker (e.g. `credit_applied:<product>:<year>`) when an application is approved and check it in addition to pending items; or change the message to "one pending disbursement per product" if repeated annual draws are intended.

**Regression scenarios:**
- Positive: first government_direct request approved; second while pending → `DUPLICATE_CREDIT_REQUEST`.
- Negative: after the first disbursement settles, a second same-product same-year request → refused (if annual limit intended), and no second term loan.

---

## GOV-03 — Denial record is not scoped by product or year (Medium, source-verified)

**Where:** `src/farmbench/engine/credit.ts#commercialDenialOnRecord` (`credit.ts:786-792`), prefix `COMMERCIAL_DENIAL_PREFIX` (`credit.ts:713`).

**What:** any `commercial_denial:` entry unlocks government direct forever, regardless of which product was denied or which year it happened. The marker is never cleared or year-stamped.

Re-verified: `credit.ts:786-792` matches any `commercial_denial:` prefix and nothing removes or year-stamps it; the only writer is `finance-credit.ts:319-328` (source-verified).

**Why it matters:** a stale denial from a prior season or an unrelated product is treated as current authority; the gate is weaker than the "documented fallback" it claims.

**Exact fix:** write `commercial_denial:<product>:<year>` and require a denial for the current year (and a product that maps to the applied product) in `commercialDenialOnRecord`.

**Regression scenarios:**
- Positive: current-year commercial denial → government direct proceeds to filing checks.
- Negative: prior-year denial only → `COMMERCIAL_DENIAL_REQUIRED`, no scheduled disbursement.

---

## GOV-04 — `creditProductAvailable` is computed but not authoritative (Low, source-verified)

**Where:** `src/farmbench/tools/registry/finance-credit.ts:292-296`; `src/farmbench/engine/credit.ts#creditProductAvailable` (`credit.ts:652-683`).

**What:** the result is used only for `availabilityReason`; approval comes from `creditDecision`, which enforces additional prerequisites (filings). The two can disagree: availability can be `true` while the decision refuses `FILING_REQUIRED`.

Re-verified: `finance-credit.ts:292-296` computes availability and only `:350`/`:382` read `availability.reason`; `credit.ts:294-305` adds the filing refusal that `creditProductAvailable` (`credit.ts:652-683`) never checks (source-verified).

**Why it matters:** inconsistent status messaging; an agent reading the reason may believe the product is available.

**Exact fix:** use `creditProductAvailable` as a pre-gate (return its reason before calling `creditDecision`), or have `creditDecision` and `creditProductAvailable` share one prerequisite evaluation.

**Regression scenarios:**
- Positive: missing farm plan → both report the same filing reason.
- Negative: all prerequisites met → availability true and decision approved.

---

## GOV-05 — Prompt caveats no longer match current source (Low, source-verified)

**Where:** prompt "Current implementation notes" for GOV-02/GOV-03/GOV-04/GOV-05; current source `finance-credit.ts:191-208`, `:242-247`, `:358-386`; `credit.ts:795-806`.

**What:** the supplier hold does not write a commercial denial (the denial writer explicitly skips `SUPPLIER_HOLD`, `finance-credit.ts:320-323`); the horizon guard returns `LEAD_TIME_EXCEEDS_HORIZON` before the guarantee fee (`:358-386`); `creditProductAvailable` is called (though not gating); the pending duplicate guard exists (`:191-208`).

Re-verified: `finance-credit.ts:319-328` (SUPPLIER_HOLD excluded), `:358-386` (horizon guard precedes fee at `:423-456`), `:292-296` (availability called), `:191-208` (pending guard); `credit.ts:794-806` is the current `supplierHoldOnRecord` owner (source-verified).

**Why it matters:** stale notes cause redundant re-audits and false severity.

**Exact fix:** update the implementation notes; no source change.

**Regression scenarios:**
- Positive: supplier hold → `SUPPLIER_HOLD`, no `commercial_denial:` marker.
- Negative: a lag past day 365 → `LEAD_TIME_EXCEEDS_HORIZON`, no guarantee fee posted.

---

## New findings (enhancement pass)

## NEW-01 (Medium, source-verified) — `get_credit_status` evaluates filing and denial-screen prerequisites differently from `request_credit`

**Where:** `src/farmbench/tools/registry/finance.ts:1098-1110` (filing reads), `:1169-1187` (prerequisite object omits `commercialDenialScreen`); `src/farmbench/tools/registry/finance-credit.ts:233-247` (application-path reads); `src/farmbench/engine/credit.ts:285-305` (screen and filing refusals); `src/farmbench/engine/lender.ts:595-629` (`lenderFiledDocuments`).

**What:** `get_credit_status` - the `enablingTool` named in the duplicate-credit payloads (`finance-credit.ts:205`, `registry/finance.ts:311`) and the read-only status surface - derives `cashFlowProjectionFiled`/`farmPlanFiled` from bare markers (`entry === 'lender_doc:cash_flow_projection'`, `lender_doc:crop_plan`, compliance prefixes) instead of `lenderFiledDocuments(applications, yearIndex)`. `file_lender_package` writes year-stamped keys such as `lender_doc:<year>:cash_flow_projection:<consultId>` (`finance-credit.ts:638-648`), which `request_credit` sees but `get_credit_status` does not. It also omits `commercialDenialScreen`, so its `government_direct` decision skips the `NO_COMMERCIAL_DENIAL` branch that `request_credit` applies. The tools can disagree in both directions: status says filed/approved while the application refuses, or status says unfiled while the application approves.

**Why it matters:** an agent that follows the published enabling tool gets a decision that contradicts the real application path, wasting a season round or steering it away from an approvable application.

**Exact fix:** extract one `creditPrerequisitesFromState(state)` helper (rating, `lenderFiledDocuments(applications, yearIndex)`, compliance markers, farm plan, `commercialDenialReason` screen, product-specific inputs) and call it from both `request_credit` and `get_credit_status`. Collides with OL-F1 and TL-F3, which also edit `get_credit_status` output: land the helper first and add their fields on top so the three fixes compose.

**Regression scenarios:**
- Positive: after `file_lender_package` with a verified projection artifact, both tools report `cashFlowProjectionFiled:true` and the same `creditDecision` reason.
- Negative: a prior-year filing satisfies neither tool, and a `commercial_denial:` marker with a null commercial screen refuses `NO_COMMERCIAL_DENIAL` in both.

---

## NEW-02 (Medium, source-verified) — A refusal payload can name two different fallback products, or a fallback that the screen does not support

**Where:** `src/farmbench/engine/credit.ts:275-312` (every government-direct refusal hardcodes `product:'government_guaranteed'` and the 14-day advisory lag); `src/farmbench/tools/registry/finance-credit.ts:272-281` (`commercialDenialReason`/`fsaFallbackProduct` computed from the same inputs); `:339-355` (decision fields spread together with `fsaFallbackProduct`).

**What:** the refusal object carries `product:'government_guaranteed'` from `creditDecision` while the same object may carry `fsaFallbackProduct:'government_direct'` (when `debtToAsset <= 0.7`). When the commercial screen is null, no `fsaFallbackProduct` is published at all, but the decision still advertises the guaranteed product and a 14-day lag.

**Why it matters:** two authorities disagree about the one fact the refusal exists to communicate - which product to pursue next - and the lag is attached to a product the engine will not disburse (GOV-01).

**Exact fix:** derive the refusal product and lag from one authority. Either `creditDecision` calls `fsaFallbackProduct`/a shared helper, or the refusal drops `product`/`lagDays` and publishes only `fsaFallbackProduct` plus its lag, `null` when the farm clears the commercial screen.

**Regression scenarios:**
- Positive: a working-capital-driven refusal publishes `government_direct` in both fields with one lag.
- Negative: a farm that clears the commercial screen publishes no fallback product or lag in either field.

---

## NEW-03 (Low, source-verified) — `government_guaranteed` disburses neither the advertised rate nor the advertised cap

**Where:** `src/farmbench/engine/credit.ts:248` (guaranteed falls through to prime + rating spread), `:111` (product cap `CALIBRATED_LENDERS.fsaGuaranteed.maxCents` = 255,800,000); `src/farmbench/engine/calibrated-finance.ts:538-542` (`primeSpreadPct: 1.5`); `src/farmbench/tools/registry/finance-credit.ts:392-408` (guarantee pricing and `approvedAmountCents` clamp); `src/farmbench/engine/lender.ts:1206-1233` (`guaranteePricingCents`).

**What:** `CALIBRATED_LENDERS.fsaGuaranteed.primeSpreadPct` has no consumer anywhere (grep: only the definition), so at rating B the guaranteed base rate is prime 8% + 4% = 12%, reduced by the 90%-coverage guarantee discount to 10.2%, not prime + 1.5. Separately, the disbursed principal is `min(amountCents + guaranteedCents, COMMERCIAL_CREDIT_MAX_CENTS)` (100,000,000), so the 255.8M product cap is unreachable: any request above ~52.6M disburses exactly 100M, and because `cappedFromCents` compares the request to the product-capped `amountCents` (`:545-550`), the agent is not told the commercial clamp applied.

**Why it matters:** the guaranteed fallback's published terms overstate both its price and its size by more than 2x, and the response silently shortens the requested principal.

**Exact fix:** pick one authority. If the calibrated terms are canonical, price guaranteed at prime + `primeSpreadPct` and clamp the requested amount (not amount + guarantee) for FSA products. If current pricing is intended, delete the dead `primeSpreadPct`, and publish the effective cap plus `cappedFromCents` whenever `amountCents + guaranteedCents` hits `COMMERCIAL_CREDIT_MAX_CENTS`.

**Regression scenarios:**
- Positive: a 60M guaranteed request at rating B reports the same rate the issued loan will accrue and an explicit effective-cap explanation.
- Negative: a request below the effective cap reports `amountCents === requested + guaranteed` with no cap fields, and the guarantee fee stays on the guaranteed portion only.

---

## Enhancement pass summary

| ID | Disposition |
|---|---|
| GOV-01 | Confirmed — fallback remains advisory-only; re-verified `credit.ts:275-312`, `finance-credit.ts:339-356` |
| GOV-02 | Confirmed — pending-only guard, no per-product-per-year marker; re-verified `finance-credit.ts:191-208`, `credit.ts:886-896`, `finance.ts:789-801` |
| GOV-03 | Confirmed — denial marker not scoped by product or year; re-verified `credit.ts:713,786-792` |
| GOV-04 | Confirmed — `creditProductAvailable` is not the approval authority; re-verified `finance-credit.ts:292-296`, `credit.ts:652-683` |
| GOV-05 | Confirmed — prompt implementation notes are stale; re-verified against current source |
| NEW-01 | Added — `get_credit_status` prerequisite divergence (Medium) |
| NEW-02 | Added — conflicting fallback identity in the refusal payload (Medium) |
| NEW-03 | Added — guaranteed rate/cap not effective as advertised (Low) |
| — | Invalidated: none. Corrected: none. Superseded: none. Needs-runtime: none (all claims settled from source). |

# Findings and fixes — government direct credit

Counts: **0 Critical, 0 High, 3 Medium, 2 Low.**
Evidence setup: seed 42, current ruleset, `standard diversified farm`, 365 days. Runtime not re-probed.

---

## GOV-01 — Guaranteed fallback is advisory only, never disbursed (Medium, source-verified)

**Where:** `src/farmbench/engine/credit.ts#creditDecision` (`credit.ts:275-311`); `src/farmbench/tools/registry/finance-credit.ts:317-356`.

**What:** when government direct is refused, the decision names `product:'government_guaranteed'` and an advisory lag, but the handler returns `CREDIT_DENIED` with `fallbackDisbursementScheduled:false` and creates no scheduled item. The advertised 14-day fallback never pays.

**Why it matters:** the agent is told a fallback product exists but cannot obtain it from that path; the capability is materially misleading.

**Exact fix:** either schedule a `government_guaranteed` disbursement on the fallback branch (with its own cap/rate/availability checks and a response `fallbackScheduledId`), or change the refusal payload to say the fallback must be applied for explicitly and remove the fallback product/lag fields.

**Regression scenarios:**
- Positive: denied commercial applicant → a `government_guaranteed` scheduled item exists and disburses after its lag.
- Negative: if kept advisory, the refusal must not claim a product/lag; `fallbackDisbursementScheduled` remains false and no scheduled item is created.

---

## GOV-02 — Duplicate guard is pending-only, not per product per year (Medium, source-verified)

**Where:** `src/farmbench/tools/registry/finance-credit.ts:191-208`; `src/farmbench/engine/credit.ts#hasPendingCreditDisbursement` (`credit.ts:886-896`); settlement removes the item at `engine/finance.ts:799-801`.

**What:** the guard message says "one pending credit disbursement per product per year", but it only checks `state.scheduled`. After the first disbursement settles, a second same-product request in the same year is approved and issues another term loan.

**Why it matters:** repeated borrowing beyond the intended annual product limit; the guard's own contract is false.

**Exact fix:** persist a per-product application marker (e.g. `credit_applied:<product>:<year>`) when an application is approved and check it in addition to pending items; or change the message to "one pending disbursement per product" if repeated annual draws are intended.

**Regression scenarios:**
- Positive: first government_direct request approved; second while pending → `DUPLICATE_CREDIT_REQUEST`.
- Negative: after the first disbursement settles, a second same-product same-year request → refused (if annual limit intended), and no second term loan.

---

## GOV-03 — Denial record is not scoped by product or year (Medium, source-verified)

**Where:** `src/farmbench/engine/credit.ts#commercialDenialOnRecord` (`credit.ts:786-792`), prefix `COMMERCIAL_DENIAL_PREFIX` (`credit.ts:713`).

**What:** any `commercial_denial:` entry unlocks government direct forever, regardless of which product was denied or which year it happened. The marker is never cleared or year-stamped.

**Why it matters:** a stale denial from a prior season or an unrelated product is treated as current authority; the gate is weaker than the "documented fallback" it claims.

**Exact fix:** write `commercial_denial:<product>:<year>` and require a denial for the current year (and a product that maps to the applied product) in `commercialDenialOnRecord`.

**Regression scenarios:**
- Positive: current-year commercial denial → government direct proceeds to filing checks.
- Negative: prior-year denial only → `COMMERCIAL_DENIAL_REQUIRED`, no scheduled disbursement.

---

## GOV-04 — `creditProductAvailable` is computed but not authoritative (Low, source-verified)

**Where:** `src/farmbench/tools/registry/finance-credit.ts:292-296`; `src/farmbench/engine/credit.ts#creditProductAvailable` (`credit.ts:652-683`).

**What:** the result is used only for `availabilityReason`; approval comes from `creditDecision`, which enforces additional prerequisites (filings). The two can disagree: availability can be `true` while the decision refuses `FILING_REQUIRED`.

**Why it matters:** inconsistent status messaging; an agent reading the reason may believe the product is available.

**Exact fix:** use `creditProductAvailable` as a pre-gate (return its reason before calling `creditDecision`), or have `creditDecision` and `creditProductAvailable` share one prerequisite evaluation.

**Regression scenarios:**
- Positive: missing farm plan → both report the same filing reason.
- Negative: all prerequisites met → availability true and decision approved.

---

## GOV-05 — Prompt caveats no longer match current source (Low, source-verified)

**Where:** prompt "Current implementation notes" for GOV-02/GOV-03/GOV-04/GOV-05; current source `finance-credit.ts:191-208`, `:242-247`, `:358-386`; `credit.ts:795-806`.

**What:** the supplier hold does not write a commercial denial (the denial writer explicitly skips `SUPPLIER_HOLD`, `finance-credit.ts:320-323`); the horizon guard returns `LEAD_TIME_EXCEEDS_HORIZON` before the guarantee fee (`:358-386`); `creditProductAvailable` is called (though not gating); the pending duplicate guard exists (`:191-208`).

**Why it matters:** stale notes cause redundant re-audits and false severity.

**Exact fix:** update the implementation notes; no source change.

**Regression scenarios:**
- Positive: supplier hold → `SUPPLIER_HOLD`, no `commercial_denial:` marker.
- Negative: a lag past day 365 → `LEAD_TIME_EXCEEDS_HORIZON`, no guarantee fee posted.

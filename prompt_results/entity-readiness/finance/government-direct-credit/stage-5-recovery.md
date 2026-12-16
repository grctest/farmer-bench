# Stage 5 — Recovery (government direct credit)

Verdict: **Partially functional**. Evidence class: **source-verified**.

| Gate | Evidence | Result |
|---|---|---|
| Forged denial prefix | Only `unverified_denial_claim:` is caller-writable; it does not unlock underwriting | Pass |
| Second application | One pending disbursement per product per year; duplicate credit loan ids rejected by `issueTermLoan` | Pass |
| Two underwriting authorities | `creditProductAvailable` is computed but only echoed as `availabilityReason`; the approval is `creditDecision` | **Gap (GOV-A)** |
| Guaranteed fallback | `creditDecision` returns `approved: false` with `product: 'government_guaranteed'` and the 14-day advisory lag; the request path does not auto-apply | **Gap (GOV-B)** |

Findings **GOV-A** (Low): a status query can disagree with the request path if the two helpers diverge; use one authority. **GOV-B** (Medium): the guaranteed fallback is advisory only; the agent must submit a second request, so the documented fallback does not itself pay. Fix: either schedule the fallback explicitly (one disbursement, labelled) or state in the denial and in `lat.md` that a new application is required. Positive regression: a denied direct request names the guaranteed product and the next tool. Negative regression: no second loan is created from the first call.

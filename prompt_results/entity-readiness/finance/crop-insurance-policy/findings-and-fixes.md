# Findings and fixes — crop insurance policy

Severity: Critical = core-loop blocker/state corruption/money mint; High = advertised capability dead or materially misleading; Medium = partial mechanic/hidden state/material friction; Low = localized schema/document/helper drift.

Verdict: **Partially functional** (technical partial; economics not evidenced). All four findings below were re-derived against current source on 2026-11-28.

| ID | Severity | Class | Status | Summary |
|---|---|---|---|---|
| CI-01 | Medium | source-verified | open | Prompt-cited deadlines 15/137/200 are legacy fallbacks; live tool uses 74/196/227 |
| CI-02 | Medium | source-verified | open | Fraud fine skipped when cash is insufficient |
| CI-03 | Medium | source-verified / committed-artifact | open | No entity-specific seed-1 economics evidence |
| CI-04 | Low | source-verified | open | Adjuster is standing-neutral; reputation stage not implemented |

## Finding detail

### CI-01 — Prompt deadlines stale; live tool uses calibrated 74/196/227
`createInsurancePolicy` (`engine/insurance-engine.ts:171-175`) still defaults deadlines to 15/137/200 when the caller omits them, while `tools/registry/insurance.ts:207-229` passes `RMA_INSURANCE_DEADLINES` (74/196/227 from `calibrated-finance.ts#RMA_DEADLINES`) and status publishes the same. `preventedPlantingCents` 0.55 is current. **source-verified.**
- Exact fix: update the prompt/design citation to the calibrated deadlines; label 15/137/200 as legacy fallback and remove the fallback once all callers pass explicit deadlines.
- Positive regression: enrollment and status agree on 74/196/227 for every crop.
- Negative regression: a caller-supplied `premiumDueDay` cannot change the stored policy.

### CI-02 — Fraud fine skipped when cash is insufficient
`finance/insurance-night.ts:184-211` detects over-insurance and computes a 25%-of-premium fine but posts it only under `if (fine > 0 && next.finance.cashCents >= fine)` (`:188`). An insolvent over-insurer keeps the denial but accrues no payable. **source-verified.**
- Exact fix: at `:188-211`, post the fine as an accounts-payable obligation, or disclose a cash-capped recovery plus an explicit remaining liability.
- Positive regression: a cash-poor fraudster still accrues the published fine.
- Negative regression: an honest matched-acre policy posts none.

### CI-03 — Entity economics not evidenced
No fixed-seed insurance driver or published premium-minus-indemnity figure exists; the scripted artifact README limits itself to reproducibility evidence. **source-verified / committed-artifact.**
- Exact fix: add a driver/lens in `runner/lifecycle-drivers.ts` / `runner/scenario-library.ts` publishing recomputed insurance cash and two-year claim/hold continuity.
- Positive regression: recomputed cash matches the ledger.
- Negative regression: a forged claim amount cannot alter it.

### CI-04 — Adjuster standing-neutral, contradicting prompt stage 6
`insurance-engine.ts#INSURANCE_ADJUSTER_SERVICE:64-68` declares `standingNeutral: true`; no insurance handler reads a reputation score and `COUNTERPARTY` has no insurance key. **source-verified.**
- Exact fix: update the prompt/design doc, or add a published standing-linked premium adjustment with a live caller.
- Positive regression: status discloses the neutral descriptor.
- Negative regression: a default in another domain cannot silently reprice a policy.

## Now-fixed / resolved items (verified against current source)
None. CI-01 through CI-04 all reproduce in current source. No prior finding was removed as resolved in this re-run.

## Verified present (no finding)
Catalog-bound premium/coverage terms, live `indemnityCents` at settlement, `preventedPlantingCents` 0.55 and dedupe key, appeal/denial machinery, premium billing on due day, insurance-maintained covenant, lien gate, `assertInsuranceState` payout guard, balanced ledger, and observation deadlines/hold flags — all **source-verified**.

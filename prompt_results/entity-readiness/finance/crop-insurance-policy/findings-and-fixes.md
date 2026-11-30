# Findings and fixes — Crop insurance policy (renewed analysis, 2026-11-30 current-source trace)

Ranking: **Critical** = core-loop blocker / corruption / crash / money mint; **High** = advertised capability dead, materially misleading or exploitable; **Medium** = partial mechanic, hidden state or material friction; **Low** = localized schema/document/helper drift.

Verdict: **Partially functional**. Technical support: Catalog-bound premium/coverage, live indemnity, fraud notice, appeal/denial, premium billing and balanced ledger. Economic result: No entity-specific seed-1 economics; indemnity pricer `indemnityCentsFromPolicy` is live.

**Renewal trace.** All statuses re-derived from current `src/farmbench` by direct symbol reads; prior dated reports are **committed-artifact** leads only. No live model provider, full test suite or `bun test` was run, so no claim here is **runtime-probed**. A helper, constant, notice or state field with no live caller is not an implemented loop.

**Current symbols verified in this renewal:** `src/farmbench/engine/insurance-engine.ts#indemnityCentsFromPolicy`.

## Open findings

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


## Resolved since the prior audit

None. CI-01 through CI-04 all reproduce in current source. No prior finding was removed as resolved in this re-run.



## Verified present (no finding)
Catalog-bound premium/coverage terms, live `indemnityCents` at settlement, `preventedPlantingCents` 0.55 and dedupe key, appeal/denial machinery, premium billing on due day, insurance-maintained covenant, lien gate, `assertInsuranceState` payout guard, balanced ledger, and observation deadlines/hold flags — all **source-verified**.

## Renewal (current source, 2026-11-30)

Renewed on 2026-11-30 against current source. Verdict: **Partially functional**. Core gap: CI-01 stale prompt deadlines; CI-02 fraud fine skipped when cash short; CI-03 economics; CI-04 standing-neutral. Open and resolved counts are stated in `README.md`; no source, test, catalog, configuration, prompt, golden artifact or `lat.md/` file was modified during this renewal.

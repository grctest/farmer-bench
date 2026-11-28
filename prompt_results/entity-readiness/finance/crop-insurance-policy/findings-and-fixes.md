# Findings and fixes — `crop insurance policy`
Severity: Critical = core-loop blocker/state corruption/money mint; High = advertised capability dead or materially misleading; Medium = partial mechanic/hidden state/material friction; Low = localized schema/doc drift.
## Open findings
### CI-01 — Medium — Prompt deadlines stale; live tool uses calibrated 74/196/227

- **Finding:** The prompt cites 15/137/200 from `insurance-engine.ts#createInsurancePolicy:171-175` where they are defaults only when no `deadlines` argument is supplied. The public `enroll_insurance` tool passes `RMA_INSURANCE_DEADLINES` (`tools/registry/insurance.ts:207-229`) from `calibrated-finance.ts#RMA_DEADLINES:216-219` as 74/196/227; `get_insurance_status` publishes the same. `preventedPlantingCents` 0.55 **is** current. **source-verified.**
- **Fix (exact symbols):** Update the prompt/design doc to the calibrated deadlines and label 15/137/200 as legacy fallback literals; optionally remove the fallback once all callers pass explicit deadlines.
- **Positive regression:** Enrollment and status agree on 74/196/227.
- **Negative regression:** A caller-supplied `premiumDueDay` cannot change the stored policy.
### CI-02 — Medium — Fraud fine skipped when cash is insufficient

- **Finding:** `finance/insurance-night.ts:184-211` detects insured acres > planted × 1.05 and computes a 25%-of-premium fine, but posts it only inside `if (fine > 0 && next.finance.cashCents >= fine)` (`:188`). An insolvent over-insurer keeps the denial but accrues no payable, so the published compliance consequence is evadable by being broke. **source-verified.**
- **Fix (exact symbols):** Post the fine as an accounts-payable obligation (or disclose a cash-capped recovery with an explicit remaining liability) at `:188-211`.
- **Positive regression:** A cash-poor fraudster still accrues the published fine.
- **Negative regression:** An honest policy with matched acres posts none.
### CI-03 — Medium — Entity economics not evidenced

- **Finding:** No seed-1 insurance driver or published premium-minus-indemnity figure; `README.md:3-5` limits the scripted artifact to reproducibility evidence. **source-verified / committed-artifact.**
- **Fix (exact symbols):** Add a driver/lens in `runner/lifecycle-drivers.ts` / `runner/scenario-library.ts` publishing recomputed insurance cash and two-year claim/hold continuity.
- **Positive regression:** Recomputed cash matches the ledger.
- **Negative regression:** A forged claim amount cannot alter it.
### CI-04 — Low — Adjuster is standing-neutral, contradicting prompt stage 6

- **Finding:** `insurance-engine.ts#INSURANCE_ADJUSTER_SERVICE:64-68` declares `standingNeutral: true`; no insurance handler reads a reputation score and `COUNTERPARTY` has no insurance key. The prompt expectation that reputation multipliers move insurance terms is not implemented. **source-verified.**
- **Fix (exact symbols):** Update the prompt/design doc, or add a published standing-linked premium adjustment with a live caller.
- **Positive regression:** Status discloses the neutral descriptor.
- **Negative regression:** A default in another domain cannot silently reprice a policy.

## Now-fixed / resolved items (verified against current source)

No stale finding in this pack was verified as fixed in current source: CI-01 through CI-04 remain open (see findings-and-fixes.md).

## Verified present (no finding)

`createInsurancePolicy` catalog-bound terms, `indemnityCents` live at day-365 settlement (`insurance-night.ts:233-238`), `preventedPlantingCents` 0.55 and dedupe key, appeal/denial machinery, premium billing on due day, insurance-maintained covenant (`lender.ts:374-378`), lien gate, `assertInsuranceState` payout guard, balanced ledger and observation deadlines/hold flags — all **source-verified**.

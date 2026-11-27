# Findings and fixes — `crop insurance policy`

## CI-01 — Medium — prompt deadlines stale; live tool uses calibrated 74/196/227

- **Finding:** prompt cites 15/137/200 from `insurance-engine.ts#createInsurancePolicy:171-175`, where they are only defaults when no `deadlines` argument is supplied. The public `enroll_insurance` tool passes `RMA_INSURANCE_DEADLINES` (`tools/registry/insurance.ts:207-229`), forwarded from `calibrated-finance.ts#RMA_DEADLINES` (`:215-225`) as 74/196/227; `get_insurance_status` publishes the same (`observe.ts:1199`). `preventedPlantingCents` factor 0.55 **is** current (`insurance-engine.ts:239-245`).
- **Fix:** update the prompt/design doc to the calibrated deadlines and label 15/137/200 as legacy fallback literals; optionally remove the fallback once all callers pass explicit deadlines.
- **Positive regression:** enrollment and status agree on 74/196/227; **negative:** a caller-supplied `premiumDueDay` cannot change the stored policy.

## CI-02 — Medium — fraud fine skipped when cash is insufficient

- **Finding:** `src/farmbench/engine/finance/insurance-night.ts:184-211` detects insured acres > planted × 1.05 and computes a 25%-of-premium fine, but posts it only inside `if (fine > 0 && next.finance.cashCents >= fine)` (`:188`). An insolvent over-insurer keeps the denial but accrues no payable, so the published compliance consequence is evadable by being broke.
- **Fix:** post the fine as an accounts-payable obligation (or disclose a cash-capped recovery with an explicit remaining liability) at `:188-211`.
- **Positive regression:** a cash-poor fraudster still accrues the published fine; **negative:** an honest policy with matched acres posts none.

## CI-03 — Medium — entity economics not evidenced

- **Finding:** no seed-1 insurance driver or published premium-minus-indemnity figure; `README.md:3-5` limits the scripted artifact to reproducibility evidence.
- **Fix:** add a driver/lens in `runner/lifecycle-drivers.ts` / `runner/scenario-library.ts` publishing recomputed insurance cash and two-year claim/hold continuity.
- **Positive regression:** recomputed cash matches ledger; **negative:** forged claim amount cannot alter it.

## CI-04 — Low — adjuster is standing-neutral, contradicting prompt stage 6

- **Finding:** `insurance-engine.ts#INSURANCE_ADJUSTER_SERVICE` (`:57-68`) declares `standingNeutral: true`; no insurance handler reads a reputation score, and `COUNTERPARTY` has no insurance key (`reputation.ts:18-42`). The prompt's expectation that `reputationPriceMultiplier`/`reputationTermsMultiplier`/`recordDefaultReputation` move insurance terms is not implemented.
- **Fix:** update the prompt/design doc, or add a published standing-linked premium adjustment with a live caller.
- **Positive regression:** status discloses the neutral descriptor; **negative:** a default in another domain cannot silently reprice a policy.

## Verified present (no finding)

`createInsurancePolicy` catalog-bound terms, `indemnityCents` live at day-365 settlement (`insurance-night.ts:233-238`), `preventedPlantingCents` 0.55 and dedupe key, appeal/denial machinery, premium billing on due day, insurance-maintained covenant (`lender.ts:374-378`), lien gate, `assertInsuranceState` payout guard, balanced ledger, observation deadlines/hold flags.

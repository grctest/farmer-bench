# Stage 12 — Profit and repeatability

**Stage verdict: Not verifiable.** No fixed-seed 365-day run was executed (dispatcher probes are not authorized), so no season-level premium-versus-indemnity profit figure or terminal-state observation is claimed. Source-derived arithmetic shows the crop payout ratio is large and that neither crop nor non-crop coverage strictly requires renewal at the year boundary.

## Evidence matrix

| Claim | Evidence class | Source symbol / location |
|---|---|---|
| Corn 80% coverage premium is catalog-derived: 1285¢/ac gross, 48% subsidy → 668¢/ac farmer-paid | source-verified | `engine/calibrated-finance.ts#RMA_CROP_PROFILES` :132-145; `tools/registry/insurance.ts:119-136` (coveragePct, premiumRate 0, subsidyPct 0.48); `engine/insurance-engine.ts#insuranceSubsidyCents` :249 |
| Full shortfall indemnity is 164 bu/ac × 475¢ × acres = 77,900¢/ac, ≈117× the farmer premium | source-verified (arithmetic) | `RMA_CROP_PROFILES.corn.aphBuPerAcre` 205 × coverage 0.8 = 164 (`insurance-night.ts:120`); `harvestPriceCentsPerBu` 475 (`calibrated-finance.ts:135`); `indemnityCents` `insurance-engine.ts:171-172` |
| The advertised denied-and-appealed claim cannot be exercised in a season | source-verified | `engine/finance/insurance-night.ts:95-97,217-239` (denial only at day-365 Night); `runner/dispatcher.ts:1015-1035` (night non-interactive); `engine/insurance-engine.ts:492-515` |
| Crop policy has no expiry/lapse state and remains usable in year N+1 once `settledYear` differs | source-verified | `InsurancePolicy` fields `insurance-engine.ts:41-78`; `reportCropLossNotice` :599-601; `cropClaimReadiness` :644-649 |
| Non-crop `policyActive` ignores `yearIndex`; the day reset makes a lapsed policy active again in year N+1 without `renew_non_crop_policy` | source-verified | `engine/non-crop-insurance.ts#policyActive` :144-155; `#settleDueNonCropPremiums` :601-626 uses `clock.day` only |
| Non-crop premium is re-charged each year on renewal day via a per-year paid marker | source-verified | `engine/non-crop-insurance.ts#nonCropPremiumPaidKey` :244-249, `settleDueNonCropPremiums` :600-676 |
| A committed 365-day reference exists but is for the scripted driver, not this entity | committed-artifact | `docs/reference/scripted-year-baseline.json`; `README.md:3-5`; `lat.md/validity-evidence.md:11` |
| Published reference profitability is seed-dependent (seed 3 positive, seeds 1–2 negative) and is verified bidirectionally | committed-artifact / historical | `README.md:3`; `lat.md/validity-evidence.md:11`; `lat.md/agent-readiness.md:83` |

## Complete end-to-end trace

- **Public tool/action + exact schema:** `enroll_insurance`, `renew_non_crop_policy`, `enroll_non_crop_policy`, `report_crop_loss`, `claim_prevented_planting`, `appeal_insurance_denial`, `claim_non_crop_loss`, `get_insurance_status`.
- **Registration / availability predicate:** M/A/E, no state predicate; `exportToolSchemas` exposes all once.
- **Handler:** `insurance.ts:67-876`.
- **Engine mutation:** policy creation/reuse, claim fields, scheduled PP items, notices, ledger postings, annual premium markers.
- **Scheduler / Night caller:** `finance-system.ts:116,118`; `lending-night.ts:101-102`; `runTick` (`tick.ts:80-106`) advances the year boundary and validates invariants.
- **Persisted state + invariants:** `settledYear`, claim fields, `noncrop_premium_paid:*`/`noncrop_lapsed:*`/`noncrop_reenroll:*` markers, claim count funds, ledger/cash; `assertStateInvariants` generic checks only.
- **Observation / alert:** `get_insurance_status`, `namedDeadlines`, Dec-10 deadline; notices for premium/lapse/payment/blocked.
- **Ledger / NAV settlement:** premium/indemnity/PP/appeal/non-crop postings as in stage 10; `scoreFarmRun` reads cash/receivables.
- **Exact source symbols:** `TOOL_REGISTRY` → `providerVisibleTools` → `exportToolSchemas` → `availableToolsForState` → `validateToolArgs` → `invokeTool` → `normalizeToolArgKeys` → handler → engine helpers → Night passes → `buildObservation` → `postLedgerEntry` → `scoreFarmRun` → `assertStateInvariants`.

## Gate assessment

- **Exposed — PASS.**
- **Reachable — PASS for enrollment/claim tools; appeal unreachable (IA-04).**
- **Executed — NOT VERIFIED at season scale.**
- **Effective — PARTIAL (source-verified payout math; runtime not re-probed).**
- **Observable and recoverable — PARTIAL.**
- **Settled and durable — PARTIAL:** year-boundary guards exist but renewal semantics are not enforced (IA-16).
- **Repeatable and economical — NOT VERIFIED:** no fixed-seed run, no persona-pure margin measurement, and no denied-and-appealed path in a season.

## Finding links

- **IA-16 (Medium):** day-only `policyActive` and crop-policy persistence make second-year coverage renew without an explicit renewal step.
- **IA-14 / IA-02 / IA-03 (Critical):** the source-verified payout arithmetic is dominated by mint paths, so a season-level profit figure from source alone would be meaningless.
- **IA-04 (High):** denied-and-appealed claim cannot be part of a 365-day persona run.

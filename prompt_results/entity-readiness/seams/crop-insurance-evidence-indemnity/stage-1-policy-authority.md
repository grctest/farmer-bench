# Stage 1 — Policy authority

## Scope

APH, coverage level, projected/harvest price and premium must come from persisted policy state and the RMA catalog, never from a caller label. Verify the exposure, derivation, persistence, observation and ledger effect.

## Evidence matrix

| Gate | Public tool / handler | Mutation | Night caller | Observation | Ledger effect | Source symbol (current tree) | Class |
|---|---|---|---|---|---|---|---|
| Exposed | `enroll_insurance` patch 23, phase `M/A/E` (`src/farmbench/tools/registry/insurance.ts:217`); schema via `schemaWithExtraArgs`; read side `get_insurance_status` order 29, phase `*` (`src/farmbench/tools/registry/observe.ts:1263`) | — | — | `get_insurance_status` returns `policies`, `coverageBasis`, `rmaDeadlines` | — | `insuranceToolEntries`, `observeToolEntries` | source-verified |
| Reachable | `enroll_insurance` validates crop in `RMA_CROP_PROFILES` (`UNSUPPORTED_CROP` elsewhere), coverage in `{65,75,80,85}`, positive acres, existing `fields` only (`VALIDATION_ERROR` + `enablingTool:'get_fields'`), one active policy per crop-year (`ALREADY_FILED`), before `RMA_INSURANCE_DEADLINES.salesClosingDay` (run day 15; `DEADLINE_PASSED`) | — | — | refusal payloads carry `enablingTool` where applicable | — | `insuranceToolEntries` (enroll branch), `insuredAcresAuthority`, `RMA_INSURANCE_DEADLINES` | source-verified |
| Executed | `enroll_insurance` builds the record with `createInsurancePolicy` | `aph` from `harvestYieldsBefore` (≥4 years) else `RMA_CROP_PROFILES[crop].aphBuPerAcre`; `projectedPriceCents` from profile; `premiumCents` from `rmaInsurancePremiumCents`; `subsidyPct` from `INSURANCE_RATES`; deadlines from `RMA_INSURANCE_DEADLINES`; writes `status:'active'`, `coverageYearIndex`, `coverageStartDay`, `aphHistoryYears`; caller `aph`/`projectedPriceCents`/`premiumRate`/`subsidyPct` are reported in `ignoredArgs` | `insuranceBillingNight` (`src/farmbench/engine/finance/insurance-night.ts:62`) bills on `premiumDueDay` and stamps `premiumBilledYearIndex` | `get_insurance_status` publishes `aph`, `coverageLevelPct`, `guaranteeBuPerAcre`, `subsidyPct`, `premiumCents`, `aphSource` (`harvest_history` / `rma_profile`), `premiumRateSource` | premium: debit `insurance`, credit `cash` by `policy.premiumCents` (farmer-paid share only) | `createInsurancePolicy` (`src/farmbench/engine/insurance-engine.ts:279`), `rmaInsurancePremiumCents` (`:345`), `aphYieldFromHistory` (`:439`), `harvestYieldsBefore` (`:485`), `cropPolicyCoversDay` (`:240`), `insuranceBillingNight` | source-verified |
| Effective | `indemnityCentsFromPolicy` and settlement read the persisted policy only (`policy.aph`, `policy.coverageLevel`, `policy.harvestPriceCentsPerBu`, `policy.insuredAcres`) | `createInsurancePolicy` stores `harvestPriceCentsPerBu` and `finalPlantingDay` when the crop is in `RMA_CROP_PROFILES` | `insuranceSettlementNight` (`src/farmbench/engine/finance/insurance-night.ts:180`) | `get_insurance_status.policies` echoes the persisted terms | — | `indemnityCentsFromPolicy` (`src/farmbench/engine/insurance-engine.ts:376`), `rmaHarvestPriceCentsPerBu` (`calibrated-finance.ts:260`) | source-verified |
| Repeatable | second `enroll_insurance` for same crop-year returns `ALREADY_FILED` with the existing `policyId` and `enablingArgs` for cancel | — | — | — | — | `insuranceToolEntries` (`cropYearPolicies` block) | source-verified |

## Trace

`enroll_insurance` → `createInsurancePolicy` → state.insurance.policies. The handler explicitly ignores caller pricing labels: `ignoredArgs = ['aph','projectedPriceCents','premiumRate','subsidyPct']` when present. `cropPolicyCoversDay` confines coverage to `coverageYearIndex` and `coverageStartDay`, and `cropPolicyActiveFor` excludes cancelled/lapsed/wrong-crop policies from the `insurance_maintained` covenant. `insuranceBillingNight` posts only the producer-paid `premiumCents` once (`premiumBilledYearIndex` is the guard), consistent with `lat.md/finance-night.md#Insurance and payroll`.

## Verdict

**Fully functional (source-verified).** Terms and premium are derived from the persisted policy record and the RMA catalog; no caller-supplied APH/price/rate/subsidy path was found.

## Findings

None at this stage. See [findings-and-fixes.md](findings-and-fixes.md) for the seam-wide findings (CIE-04…CIE-08).

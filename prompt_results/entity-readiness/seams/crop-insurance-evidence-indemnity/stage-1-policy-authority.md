# Stage 1: Policy authority

Verdict: **Fully functional** · Evidence class: **source-verified** (static; no runtime probe)

Claim: APH, coverage and premium come from persisted policy state and the RMA catalog, never a caller label.

## Evidence matrix

| Gate | Status | Evidence / exact symbol | Class |
|---|---|---|---|
| Exposed | Pass | `enroll_insurance` (order 23), `get_insurance_status` (order 29) registered via `insuranceToolEntries` → `TOOL_REGISTRY` (`tools/registry.ts:62,174`; `tools/registry/insurance.ts:173`; `tools/registry/observe.ts:1192`) | source-verified |
| Reachable | Pass | Policy opened from catalog `RMA_CROP_PROFILES` and current clock; no caller-supplied price needed (`registry/insurance.ts:294-303,328-339`) | source-verified |
| Executed | Pass | APH from `harvestYieldsBefore` + `aphYieldFromHistory` (`:360-370`); price from `profile.projectedPriceCentsPerBu` (`:383`); premium from `rmaInsurancePremiumCents` (`:386-390`); subsidy from `INSURANCE_RATES` (`:316-319`). Caller `aph`/`projectedPriceCents`/`premiumRate`/`subsidyPct` echoed in `ignoredArgs` (`:340-345`) | source-verified |
| Effective | Pass | Settlement reads the persisted record: `indemnityCentsFromPolicy` uses `policy.aph`, `coverageLevel`, `harvestPriceCentsPerBu` (`insurance-engine.ts:371-404`); Night reads policy.fields/insuredAcres (`insurance-night.ts:202-217,317`) | source-verified |
| Observable | Pass | Enrollment result returns the full policy plus `ignoredArgs` (`registry/insurance.ts:404-408`); `get_insurance_status` publishes decoded policies, deadlines, totals and adjuster descriptor (`observe.ts:1198-1257`) | source-verified |
| Settled | Pass | `insuranceBillingNight` posts the farmer-paid share on `premiumDueDay` and stamps `premiumBilledYearIndex` (`insurance-night.ts:63-135`), wired at `finance-system.ts:162` | source-verified |
| Repeatable | Pass | Unique policy id guard (`registry/insurance.ts:349-359`), sales-closing deadline (`:328-339`), once-per-year billing stamp (`insurance-night.ts:78`) | source-verified |

## Complete trace

| Element | Current reality | Exact source symbol | Class |
|---|---|---|---|
| Public tool | `enroll_insurance` with `action=enroll\|cancel\|renew`; `get_insurance_status` read | `tools/registry/insurance.ts:177`, `tools/registry/observe.ts:1192` | source-verified |
| Handler | `enroll_insurance.invoke` derives every number from state/catalog and ignores caller price labels | `tools/registry/insurance.ts:183-409` | source-verified |
| Mutation | Appends active `InsurancePolicy` to `state.insurance.policies` with `coverageYearIndex`, `coverageStartDay`; cancel/renew mutate status and effective day | `tools/registry/insurance.ts:226-237,276-292,394-405` | source-verified |
| Night caller | `insuranceBillingNight` (composer `finance-system.ts:162`); `insuranceSettlementNight` reads the policy as authority (`finance-system.ts:164`) | `engine/finance/insurance-night.ts:63`, `:178` | source-verified |
| Observation | Policy fields, `ignoredArgs`, premium totals, deadlines, adjuster service descriptor | `tools/registry/observe.ts:1198-1257`; `tools/registry/insurance.ts:407` | source-verified |
| Ledger effect | Premium: debit `insurance`, credit `cash` of gross × (1 − subsidy), once on due day; federal share never touches cash | `engine/finance/insurance-night.ts:82-108` | source-verified |

## Notes

- `cropPolicyActiveFor` (`insurance-engine.ts:36-54`) is the authority used by the insurance-maintained covenant and refuses cancelled/lapsed/wrong-crop policies; `cropPolicyCoversDay` (`:238-249`) is the shared effective-day predicate used by both the filing tools and settlement.
- APH uses only pre-current-year harvest history (`harvestYieldsBefore`, `:476-498`), backfilled by the RMA replacement yield (`aphYieldFromHistory`, `:430-468`), so a caller cannot raise its own guarantee with a label.
- No findings at this stage. This is a **source-only** pass; it does not prove a dispatcher enrollment call succeeds at runtime.

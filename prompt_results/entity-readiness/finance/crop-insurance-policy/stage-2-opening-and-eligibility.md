# Opening and eligibility

## Scope

Verify that `enroll_insurance` checks the published eligibility and capacity gates, charges or credits cash once (or defers to the published billing day), records the position with a unique id and dates, and that a rejected opening posts nothing. Also verify cancel and renew.

## Stage verdict

**Partially functional (source-verified; runtime not probed).**

The eligibility, capacity, unique-id and no-post-on-rejection rules are implemented. Two schema-level defects remain: the required `crop` alternative blocks cancel/renew without a crop (CI-07) and caller premium/deadline keys are silently ignored (CI-09).

## Evidence matrix

| Check | Source symbol | Observed fact | Evidence class |
|---|---|---|---|
| Crop eligibility | `src/farmbench/tools/registry/insurance.ts` (`enroll_insurance`) | Crop must be a key in `RMA_CROP_PROFILES`; unsupported crops return `UNSUPPORTED_CROP` with the allowed list | source-verified |
| Coverage levels | `enroll_insurance` | Coverage rounded to 65/75/80/85; other values return `VALIDATION_ERROR` with allowed levels | source-verified |
| Acreage capacity | `insuredAcresAuthority`, `farmAcreageForAid` | Insured acres must be positive and ≤ the sum of the named persisted fields (or the farm total if no fields); unknown field ids are refused with `VALIDATION_ERROR` and `get_fields` hint; over-cap returns `INVALID_ACRES` | source-verified |
| One active policy per crop-year | `enroll_insurance` | Second active policy for the same crop/year returns `ALREADY_FILED` with the existing id and `enablingArgs: { action: 'cancel' }` | source-verified |
| Sales-closing deadline | `enroll_insurance`, `RMA_INSURANCE_DEADLINES.salesClosingDay` | Enrollment after the converted sales-closing day returns `DEADLINE_PASSED` | source-verified |
| Unique policy id | `enroll_insurance` | Caller-supplied/derived `policyId` is refused with `ALREADY_FILED` if already present; ids are non-empty in the invariant | source-verified |
| Dates on opening | `createInsurancePolicy` + `enroll_insurance` | Writes `coverageYearIndex`, `coverageStartDay = currentDay`, `status: 'active'`, all four deadlines, `finalPlantingDay`, `harvestPriceCentsPerBu` | source-verified |
| Cash-at-open | `enroll_insurance` | No ledger posting at enrollment; the premium is billed on the policy's `premiumDueDay` by `insuranceBillingNight` and is non-refundable on cancel | source-verified |
| Rejected opening | all refusal branches | Every refusal returns the original `state` object; no ledger, scheduled item or notice is created | source-verified |
| Cancel | `enroll_insurance` (`action: 'cancel'`) | Refused after a current-year crop or prevented-planting claim; non-refundable; sets `status: 'cancelled'` | source-verified |
| Renew | `enroll_insurance` (`action: 'renew'`) | Only on/before the policy's `salesClosingDay`; sets `coverageYearIndex`, `coverageStartDay`; refuses an already-active current-year policy | source-verified |
| Sales-closing filing marker | `enroll_insurance` | Writes `filed:insurance_sales_closing:<day>` when absent so coverage is not voided for an enroll-in-window; marker is not year-scoped (CI-16) | source-verified |

## Complete trace

- **Public tool/action and schema:** `enroll_insurance` (`domain: insurance`, `action: enroll`, `phase: 'M/A/E'`); generated closed schema (see stage 1). Schema requires `crop` unconditionally (CI-07) and advertises `premiumCents` and deadline keys (CI-09). `get_insurance_status` is the read-side companion.
- **Registration and availability predicate:** single entry in `src/farmbench/tools/registry/insurance.ts#insuranceToolEntries`; `availableToolsForState` gates by phase only (`M/A/E`).
- **Handler:** `src/farmbench/tools/registry/insurance.ts` `enroll_insurance` — validates crop, coverage, acres, field ids, duplicate crop-year, deadline, duplicate policy id; builds the policy from persisted `harvestYieldsBefore`/`aphYieldFromHistory` or the RMA profile.
- **Engine mutation:** `createInsurancePolicy` builds terms; the handler appends the policy to `state.insurance.policies`, adds the sales-closing application marker, and returns `OK` without a ledger entry.
- **Scheduler/Night caller:** no Night work at open; the policy is later read by `insuranceBillingNight` on `premiumDueDay` and `insuranceSettlementNight` on day 365 (`finance-system.ts#createFinanceSystem`).
- **Persisted state and invariants:** `InsurancePolicy` fields (`policyId`, `coverageYearIndex`, `coverageStartDay`, deadlines, `premiumCents`, `subsidyPct`, `aph`, `cropId`, `status`); `assertInsuranceState` validates them.
- **Observation / alert:** `get_insurance_status` exposes the new policy and `namedDeadlines` publishes global and per-policy sales-closing, acreage-report and premium-due rows. The `RMA_INSURANCE_DEADLINES.salesClosingDay` deadline names `enroll_insurance`.
- **Ledger / NAV settlement:** zero at open; the future premium is a future `insurance` expense (ledger) and future cash debit; no receivable or NAV asset is created.
- **Evidence class:** all claims source-verified; no runtime probe.

## Stage findings

- **CI-07 (Medium):** `REQUIRED_TOOL_ARGS.enroll_insurance = [['crop']]` makes `crop` mandatory for `action: cancel` / `renew` and contradicts the handler's documented corn default.
- **CI-09 (Medium):** caller `premiumCents` and deadline keys are advertised by the schema but not in the handler's `ignoredArgs`, so the discard is silent.
- **CI-16 (Low):** the sales-closing filing marker is not year-scoped.


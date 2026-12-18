# Stage 2 — Opening and eligibility

**Stage verdict:** Partially functional (open/eligibility live; schema reachability CI-D, no opening cash gate by design, CI-H at billing). **Evidence class:** `source-verified`.

## Trace

| Field | Current source |
|---|---|
| Public tool / action | `enroll_insurance` (`action: enroll|cancel|renew`, `crop`, `insuredAcres`, `coverageLevel`, `policyId`, `unitStructure`, `fields`). |
| Exact schema | `tools/registry.ts#REQUIRED_TOOL_ARGS.enroll_insurance = [['crop']]` → provider `allOf.anyOf(required:[crop])` and the same `allOf` in `validationInputSchema`; `phase M/A/E`, `domain insurance`. |
| Registration & availability | Single `insuranceToolEntries` entry at order 23; `availableToolsForState` filters only by phase/domain (no `available`/`prerequisite` gate on insurance), so it is reachable from a standard opening in M/A/E. |
| Handler | `insurance.ts#insuranceToolEntries` `enroll_insurance.invoke`: `cancel` branch (lines ~185–238), `renew` branch (~239–293), enrollment branch (~294–408). |
| Engine mutation | Enrollment appends an `InsurancePolicy`; no cash debit at open. `cancel` stamps `status:'cancelled'`; `renew` stamps `coverageYearIndex`, `coverageStartDay = currentDay`, requires `day <= salesClosingDay`. |
| Scheduler/Night caller | Premium cash charge happens later in `insurance-night.ts#insuranceBillingNight` on `premiumDueDay` (stage 4). |
| Persisted state & invariants | `state.insurance.policies[]`; `assertInsuranceState` (unique ids, safe-integer premium, bounded dates). |
| Observation | `get_insurance_status` reflects `status`, `coverageYearIndex`, `coverageStartDay`, `premiumDueDay`. |
| Ledger/NAV | No cash movement at open; premium billed once per coverage year at Night; cash reduced then, not minted. |

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Eligibility gates published | Crop restricted to `RMA_CROP_PROFILES` keys (`UNSUPPORTED_CROP` + `allowed`); coverage restricted to `[65,75,80,85]`; enrollment only through `RMA_INSURANCE_DEADLINES.salesClosingDay` (74) else `DEADLINE_PASSED`. | source-verified |
| Capacity/quantity guard | `insuredAcres` must be finite and non-negative; no upper bound against physical field acres at open — over-insurance is only caught at settlement as fraud. | source-verified |
| Cash charged once | `enroll_insurance` posts no ledger entry; `insuranceBillingNight` posts the farmer-paid share once using `premiumBilledYearIndex` stamp. | source-verified |
| Unique id + dates | `POL-<policyCount+1>` default with `ALREADY_FILED` duplicate guard; `coverageYearIndex`/`coverageStartDay` stamped. | source-verified |
| Rejected opening posts nothing | All early returns return the original `state` (no ledger, no policy). | source-verified |
| Cancel/renew reachable only with extra `crop` | Unconditional `crop` required by schema and dispatch `allOf`; handler cancel/renew branches never read `crop`. A documented `action=cancel, policyId=POL-1` call is rejected `VALIDATION_ERROR` at `/crop`. → **CI-D**. | source-verified |
| Cancellation non-refundable / claim lock | Cancel refuses when `claimYearIndex === currentYear` or a current-year prevented-planting claim key exists; returns `refundCents: 0`. | source-verified |
| Renew limited to sales-closing and coverage starts on renewal day | `renew` checks `day > target.salesClosingDay` → `DEADLINE_PASSED`; stamps `coverageStartDay = day`. | source-verified |

## Open items

- **CI-D (Medium)** — move `crop` to a conditional requirement for enrollment only; require `policyId` for cancel/renew.
- **CI-H (Low)** — no insufficient-cash rejection at premium billing (stage 4); cash can be driven negative without an explicit unpaid-premium notice.
- Over-insurance is only caught at settlement (5% tolerance), which is the root of **CI-A**.

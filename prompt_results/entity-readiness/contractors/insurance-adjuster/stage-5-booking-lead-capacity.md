# Stage 5 — Booking, lead time and capacity

**Stage verdict: Partially functional.** There is no invented capacity limit (correct for a claims process), and non-crop enrollment is idempotent by policy id. Crop enrollment is append-only, the crop hold is a static integer rather than a tick-driven clock, and three claim paths can double-file or double-pay.

## Evidence matrix

| Claim | Evidence class | Source symbol / location |
|---|---|---|
| Crop enrollment appends a new policy on every call; default id derived from policy count | source-verified | `tools/registry/insurance.ts:115-145` (`createInsurancePolicy`, `policies = [...existing, policy]`, id `POL-${length+1}` at :118) |
| Duplicate explicit crop `policyId` is not rejected and not invariant-checked | source-verified | `insurance.ts:116-118`; `engine/state/invariants.ts#assertUniqueIds` :789-844 has no insurance-policy collection |
| Non-crop enrollment replaces any existing record for the same policy id | source-verified | `tools/registry/insurance.ts:670-673` (filter via `findNonCropPolicy`) |
| Non-crop renewal appends a dated re-enrol marker; `nonCropReEnrolledDay` takes the latest | source-verified | `tools/registry/insurance.ts:715-723`; `engine/non-crop-insurance.ts#nonCropReEnrolledDay` :554-570 |
| Policy active predicate gates non-crop payout, lapsed policies pay zero | source-verified | `engine/non-crop-insurance.ts#policyActive` :144-155; `tools/registry/insurance.ts:788-815` |
| Crop claim has no active/lapse gate; only claim readiness and fraud/acres/void gates apply | source-verified | `engine/finance/insurance-night.ts:126-239` (no `policyActive` call); `engine/insurance-engine.ts#cropClaimReadiness` :639-663 |
| Hold is stored as an integer day (`reportedDay + 7`) and compared once at settlement | source-verified | `engine/insurance-engine.ts:616`, :656-661; single caller `insurance-night.ts:217` |
| `runTick` advances the clock and validates invariants but never advances a hold | source-verified | `engine/tick.ts#runTick` :80-106 |
| No capacity/labour/machine gate exists on insurance tools | source-verified | `tools/registry/insurance.ts:57-878` (no `prerequisite`/`available`); `engine/scheduler/index.ts#runScheduler` has no insurance work orders |
| Duplicate crop-loss filing produces duplicate notice id; no dedup | source-verified | `tools/registry/insurance.ts:226-242`; `engine/state/invariants.ts:826-829` |
| Appeal dedups granted appeals only | source-verified | `engine/insurance-engine.ts#insuranceAppealAlreadyGranted` :518-527; `tools/registry/insurance.ts:416-422` |
| Preemptive PP filing dedups against `scheduled` before Night | source-verified | `tools/registry/insurance.ts:346-349`; after settlement the scheduled item is removed (`insurance-engine.ts:310-312`) |

## Complete end-to-end trace

- **Public tool/action + exact schema:** `enroll_insurance` (`policyId`, `crop`, `coverageLevel`, `insuredAcres`, `unitStructure`, `fields`), `renew_non_crop_policy` (`policyId`), `enroll_non_crop_policy` (`policyId`, `sumInsuredCents`, `renewalDay`, `deductibleCents`, `carriedCents`, ignored `rate`), `report_crop_loss`, `claim_prevented_planting`, `appeal_insurance_denial`, `claim_non_crop_loss`.
- **Registration / availability predicate:** M/A/E, no `available`/`prerequisite`; `exportToolSchemas` exposes all once; `availableToolsForState` applies only phase filtering.
- **Handler:** `insurance.ts:67-146` (crop enroll), :627-692 (non-crop enroll), :704-729 (renew), :158-263 / :275-379 / :391-507 / :741-876 (claim paths).
- **Engine mutation:** `createInsurancePolicy`, encoded non-crop application strings, `noncrop_reenroll:` markers, scheduled PP item, claim fields, notices, ledger postings.
- **Scheduler / Night caller:** Night billing/settlement only (`finance-system.ts:116,118`); `settlementSweepsNight` (`lending-night.ts:101-102`); no scheduler capacity involvement.
- **Persisted state + invariants:** `insurance.policies`, `programsState.applications` (encoded policy/reenroll/lapse/paid markers), `programsState.funds` claim counts, `scheduled`, `notices`, `ledger`. `assertStateInvariants` checks generic ids and ledger/cash, not insurance semantics.
- **Observation / alert:** `get_insurance_status` returns `policyCount`, `totalPremiumCents`, decoded non-crop policies with `active`, `claims`, renewal premium (`observe.ts:1052-1107`); `namedDeadlines` publishes non-crop renewal with `enablingTool:'enroll_non_crop_policy'` (`observe-alerts.ts:477-491`).
- **Ledger / NAV settlement:** premium at `insuranceBillingNight` :36-80 and `settleDueNonCropPremiums` :600-676; cash/other_income for payouts; NAV via `scoreFarmRun` :813.
- **Exact source symbols:** `TOOL_REGISTRY` → `providerVisibleTools` → `exportToolSchemas` → `availableToolsForState` → `validateToolArgs` → `invokeTool` → `normalizeToolArgKeys` → handler → `createInsurancePolicy`/`encodeNonCropPolicy`/`policyActive`/`reportCropLossNotice` → Night `insuranceBillingNight`/`insuranceSettlementNight`/`settlementSweepsNight` → `buildObservation`/`get_insurance_status` → `postLedgerEntry` → `scoreFarmRun` → `assertStateInvariants`.

## Gate assessment

- **Exposed — PASS.**
- **Reachable — PASS.**
- **Executed — PARTIAL:** mutations execute, but the hold is not processed by `runTick`.
- **Effective — PARTIAL:** non-crop idempotency works; crop enrollment and claim dedup do not.
- **Observable and recoverable — PARTIAL:** status readouts are complete; duplicate-filing failures are not prevented up front.
- **Settled and durable — PARTIAL:** crop `settledYear` is durable; duplicate notice ids break durability (IA-01).
- **Repeatable and economical — NOT VERIFIED.**

## Finding links

- **IA-01 (Critical)** duplicate crop-loss notice id.
- **IA-02 (Critical)** non-crop double-pay / duplicate notice id.
- **IA-03 (Critical)** PP no per-event consumption.
- **IA-06 (Medium)** hold is not a tick-driven clock.
- **IA-07 (Medium)** no crop renewal/cancellation seam; duplicate crop policy ids allowed.

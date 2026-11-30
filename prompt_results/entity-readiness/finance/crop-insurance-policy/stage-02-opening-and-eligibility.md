# Stage 2 — Opening and eligibility — crop insurance policy

Verdict: **Functional**. The published enrollment gates are checked and a rejected opening returns without posting. Evidence: source-verified.

## Evidence matrix

| Claim | Evidence class | Source symbol | Status |
|---|---|---|---|
| Enrollment rejects after sales-closing deadline | source-verified | `tools/registry/insurance.ts:176-186` | present |
| Unique policy id and dates recorded | source-verified | `createInsurancePolicy` (`insurance-engine.ts:140-200`) | present |
| Cash charged once at enrollment | source-verified | `enroll_insurance` ledger post | present |
| Rejected opening posts nothing | source-verified | early `return {state, code}` before mutation | present |

## Complete trace

| Gate | Trace |
|---|---|
| Public tool/action | `enroll_insurance` {crop, insuredAcres, coverageLevel, policyId, ...} |
| Exact schema | aliases `crop_id`, `policy_id` admitted by fallback JSON |
| Registration / availability | insurance domain, finance group; acreage/crop prerequisites from state |
| Handler | checks `state.clock.day <= RMA_INSURANCE_DEADLINES.salesClosingDay`, resolves catalog crop and premium rate |
| Engine mutation | `createInsurancePolicy` appends a policy with id, dates, deadlines |
| Scheduler/Night caller | premium due posted on `premiumDueDay` in `insurance-night.ts` |
| Persisted state / invariants | `state.insurance.policies[]`; policy id uniqueness |
| Observation / alert | `get_insurance_status`, sales-closing deadline with `enablingTool:'enroll_insurance'` |
| Ledger / NAV settlement | one balanced premium posting at enrollment |
| Exact source symbols | `tools/registry/insurance.ts#enroll_insurance`, `createInsurancePolicy` |
| Evidence class | source-verified |

## Findings raised here
None newly raised; CI-01 (deadline table drift) applies to the eligibility cutoff value.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. CI-01 stale prompt deadlines; CI-02 fraud fine skipped when cash short; CI-03 economics; CI-04 standing-neutral. Post-remediation context:  Current authoritative symbols: `src/farmbench/engine/insurance-engine.ts#indemnityCentsFromPolicy`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.

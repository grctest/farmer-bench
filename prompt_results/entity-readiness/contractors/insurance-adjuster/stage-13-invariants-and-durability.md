# Stage 13: Invariants, guard paths and 365-day durability

Checks claim state validity across tick and year boundary.

## Complete trace

| Element | Current source state |
|---|---|
| Public tool / action | `insuranceToolEntries`: `enroll_insurance`, `report_crop_loss`, `claim_prevented_planting`, `appeal_insurance_denial`, `get_non_crop_insurance`, `enroll_non_crop_policy`, `renew_non_crop_policy`, `claim_non_crop_loss`, `get_insurance_status`. |
| Exported schema | Generated fallback schemas (no hand-written entries found in `insurance.ts`) admit policyId, claimId, noticeId, lossDay, reportedDay, evidence keys via `COMMON_TOOL_ARG_KEYS`; caller date/amount/evidence overrides are echoed in `ignoredArgs`. |
| Registration / availability | Each entry spread once into `TOOL_REGISTRY`; `TOOL_BY_NAME` duplicate guard; `get_insurance_status` phase '*' via observe group, mutations phase M/A/E. |
| Handler | `src/farmbench/tools/registry/insurance.ts#insuranceToolEntries`; engine authority `src/farmbench/engine/insurance-engine.ts` and `src/farmbench/engine/non-crop-insurance.ts`. |
| Engine mutation | `report_crop_loss` writes claim fields on the policy plus a notice id; appeal grants post a cash/other_income ledger pair; year-end settlement writes settledYear/settledCents and indemnity entries. |
| Scheduler / Night caller | `src/farmbench/engine/finance/insurance-night.ts#insuranceSettlementNight` runs only on day 365; `insuranceBillingNight` bills on premiumDueDay; claim readiness is checked there. |
| Persisted state / invariants | `state.insurance.policies` plus notices; `assertInsuranceState` in `invariants-insurance.ts` validates claim days, hold bounds and paid-claim prerequisites; reached from `assertStateInvariants`. |
| Observation / alert | `get_insurance_status` reports policies, totals, decoded non-crop policies, claim counts and `adjusterService: INSURANCE_ADJUSTER_SERVICE` (`observe.ts:1198`); notice codes carry enabling tools (`observe-alerts.ts:2291-2292`). |
| Ledger / NAV settlement | `postLedgerEntry` posts indemnity (`insurance` credit / `cash` debit at year end) and appeal payout (`other_income` credit / `cash` debit); cash recomputed from ledger. |
| Exact source symbols | `invariants-insurance.ts#assertInsuranceState`; `invariants.ts#assertStateInvariants`; `tick.ts#runTick`; `insurance-engine.ts#cropClaimReadiness` |

## Stage-specific reality

`assertInsuranceState` (`invariants-insurance.ts`) validates unique policy ids, non-negative money, claim year/days, hold bounds <=372, and requires noticed+documented+same-year state for a positive settlement; it is called by `assertStateInvariants` (`invariants.ts:113`). `runTick` validates after each tick (`tick.ts:80-105`). Late notice, blocked claim, insufficient evidence and wrong-phase paths reject before mutation. No 365-day run was executed.

## Evidence matrix

| Claim | Source symbol / citation | Evidence class | Gate result |
|---|---|---|---|
| Claim invariant on every tick | invariants.ts:113; invariants-insurance.ts | source-verified | full |
| Year-boundary policy scoping | insurance-engine.ts:735-743 | source-verified | full |
| Fixed-seed 365-day run | not executed | runtime-probed | not performed |

## Gate assessment

| Gate | Status |
|---|---|
| Exposed | full |
| Reachable | full |
| Executed | full |
| Effective | full |
| Observable | full |
| Settled | full |
| Repeatable | source-only |

## Findings

none recorded for this stage

## Stage verdict

Structural durability is source-verified; terminal-state reachability is not runtime-proven.

Evidence class legend: **source-verified** = read directly from current `src/`;
**source-derived** = arithmetic/control-flow derived from source but not executed;
**committed-artifact** = dated artifact, not proof of today's behavior;
**runtime-probed** = not performed in this audit (no dispatcher probe authorized).

# Stage 6 — Execution

**Verdict: fully functional.** Activation, qualification, machine costs, coverage, efficacy, verification and Night passes all run on the booked order.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `activate_work_order`, `verify_field`, `pause_work_order`, `resume_work_order`, `cancel_work_order`, `manage_sprayer` | source-verified |
| Reachable | pass | queued order with a serviceable machine and qualified operator (sprayer_applicator, wps_handler, spray_hand) | source-verified |
| Executed | pass | `runScheduler` advances; `postWorkOrderCosts` posts fuel/wear; coverage commits per zone | source-verified |
| Effective | pass | `applySprayWorkOrder`, `sprayEfficacyForField`, agronomy efficacy change field state | source-verified |
| Observable | pass | order status, coverage receipts, notices | source-verified |
| Settled/durable | pass | input/wage/fuel ledger postings; field stamps persist | source-verified |

## Trace

- Scheduler: `runScheduler` (`scheduler/index.ts`), `operatorQualifiedForOperation`.
- Costs: `postWorkOrderCosts` (2131).
- Execution: `applySprayWorkOrder` (`crop-operations.ts`), `sprayEfficacyForField` (`agronomy-spray-efficacy.ts`).
- Verification: `evaluateVerificationCheck` (`verification.ts`) with `checkKind=coverage_check`, `spray_card`.
- Sprayer hygiene: `manage_sprayer`, `assertSprayerHygieneState` (`invariants-extra.ts`).
- Night: complaint/inspection passes (`applyCommunityComplaintEvents`, `communityComplaintsNight`).
- Worker skill: `workerSkillFactor` (`workforce.ts`) is used for task/harvest quality; spray execution efficacy is driven by setup (nozzle/pressure/boom/water volume), scouting and resistance, not by a spray-skill caller.
- Symbols: `runScheduler`, `applySprayWorkOrder`, `sprayEfficacyForField`.

## Notes

The claimed operator-skill effect on spray execution is not supported: no `workerSkillFactor` call exists on the spray settlement path. Qualification gates are real, but skill does not change spray quality.

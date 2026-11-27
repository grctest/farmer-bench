# Stage 1 — Identity, hiring and discovery

Verdict: **Not functional**. Hiring is live for four closed specialties; none is a flower-cutting specialty, so no hired or owner cutter can be identified, qualified or discovered as such.

## Seven gates

| Gate | Result | Basis |
|---|---|---|
| Exposed | Fail | No `flower_cutter` worker specialty in `WORKER_SPECIALTIES:29` |
| Reachable | Fail | Hiring tools have no cutting specialty argument value |
| Executed | Fail | No worker created with a flower-cut identity |
| Effective | Fail | No skill effect on a cut rate or grade |
| Observable and recoverable | Fail | No flower-cut crew hint |
| Settled and durable | Fail | No per-cut wage identity |
| Repeatable and economical | Fail | No second cut by the same qualified crew |

## Evidence matrix

| Claim | Source symbol (file:line) | Observed behavior | Class |
|---|---|---|---|
| Specialties are closed | `src/farmbench/engine/workforce.ts#WORKER_SPECIALTIES:29` | `milker`, `stockperson`, `machine_operator`, `spray_hand` only | source-verified |
| Skill factor is live | `src/farmbench/engine/workforce.ts#workerSkillFactor:1114` | Prices assigned skill into harvest settlement; no flower branch | source-verified |
| Hiring is live | `src/farmbench/engine/labour-management.ts#hireMarketCandidate:717`, `#hireWorker:22` | Real `WorkerState` for known roles | source-verified |
| Certification is live | `src/farmbench/engine/workforce.ts#attemptCertification:957` | Exam charges and skill gain; no cutting certificate | source-verified |
| Standing duty is live | `src/farmbench/engine/workforce.ts#setStandingDuty:296` | Duty rotations for known tasks | source-verified |
| Worker state is rich | `src/farmbench/engine/labor.ts#WorkerState` | Wage, hours, fatigue, certifications, PPE seam | source-verified |
| Design intent lists hireable roles | `lat.md/machinery-labor.md:25-29`, `lat.md/tool-catalog.md:35` | Hiring/specialties documented generically | committed-artifact |

## Full trace

1. **Public tool/action + schema.** `hire_worker`/`manage_workforce` are generic; no cutting specialty value.
2. **Registration / availability.** `TOOL_REGISTRY:578`; no flower prerequisite.
3. **Handler.** `hireWorker:22` creates workers for published roles only.
4. **Engine mutation.** No flower-qualified worker state.
5. **Scheduler / Night caller.** `createLaborSystem:719`/`runNightDomainPasses:678` run generically.
6. **Persisted state + invariants.** No flower skill stamp to validate.
7. **Observation / alert.** `buildObservation:2280` cannot hint at a flower cutting crew.
8. **Ledger / NAV settlement.** No per-cut wage posting.
9. **Exact symbols / evidence class.** Source rows **source-verified**, doc rows **committed-artifact**.

## Findings

FCREW-01 (Critical) and FCREW-11 (Low). The live hiring authority is `labour-management.ts` (British spelling); the prompt's `labor-management.ts` citation is retained as documentation drift. See `findings-and-fixes.md`.

# Stage 4 — Crew operability, qualification and per-cut labour

Verdict: **Not functional**. The generic crew and pay machinery is live, but no flower-cut operation exists to bind a qualifier, no stem-rate-derived hours are computed and no per-cut wage bill is posted.

## Seven gates

| Gate | Result | Basis |
|---|---|---|
| Exposed | Fail | No flower specialty in `WORKER_SPECIALTIES`; no flower operation in `SPECIALTY_FOR_OPERATION` |
| Reachable | Fail | No work order operation for a crew to be bound to |
| Executed | Fail | `operatorQualifiedForOperation` cannot qualify a worker for a nonexistent operation |
| Effective | Fail | `dailyLaborCycle`/`updateWorkerDay` receive no flower cut hours |
| Observable and recoverable | Fail | No crew/fatigue/next-tool hint for a flower cut in observation |
| Settled and durable | Fail | No per-cut wage posting exists |
| Repeatable and economical | Fail | No second flower cut can be repeated; guard paths cannot be forced |

## Evidence matrix

| Claim | Source symbol (file:line) | Observed behavior | Class |
|---|---|---|---|
| Closed specialty set has no cutter | `src/farmbench/engine/workforce.ts#WORKER_SPECIALTIES:29` | `milker`, `stockperson`, `machine_operator`, `spray_hand` only | source-verified |
| Skill factor is live but flower-agnostic | `src/farmbench/engine/workforce.ts#workerSkillFactor:1114` | Prices assigned operator skill into settlement; no cut-rate branch | source-verified |
| Operation→specialty map has no cut | `src/farmbench/engine/scheduler/index.ts#SPECIALTY_FOR_OPERATION:234` | 18 mapped operations; no `cut_flowers` | source-verified |
| Qualification gate is live | `src/farmbench/engine/scheduler/index.ts#operatorQualifiedForOperation:270` | Rest/skill/certification/spend checks; no flower operation input | source-verified |
| Daily labour cycle is live | `src/farmbench/engine/labor-system.ts#dailyLaborCycle:134` | Caps hours, applies 8-hour fatigue threshold, overtime premium | source-verified |
| Worker-day mutation is live | `src/farmbench/engine/labor.ts#updateWorkerDay:112` | Advances fatigue and pay; no per-cut stamp | source-verified |
| Per-tick hour unit is published | `src/farmbench/engine/labor.ts#HOURS_PER_ORDER_PHASE_TICK:295` | Fixed hours per order-phase tick; no stem-rate derived hours | source-verified |
| Payroll posting is live | `src/farmbench/engine/labor.ts#settleWorkerPay:169`, `#ownerLaborCostCents:414` | Posts wages/owner labour; no flower cut trigger | source-verified |
| Design intent requires crew hours | `lat.md/machinery-labor.md:23`, `lat.md/scheduler.md:35` | Crew gates and qualification documented generically | committed-artifact |

## Full trace

1. **Public tool/action + schema.** Hiring and assignment tools (`hire_worker`, `manage_workforce`, `assign_task`) are generic; no tool advertises a flower-cut specialty or per-cut hours.
2. **Registration / availability.** `TOOL_REGISTRY:578`; no flower state predicate in `availableToolsForState:714`.
3. **Handler.** Work-order activation would call `operatorQualifiedForOperation:270`; with no flower operation in the map, there is no qualification decision to make.
4. **Engine mutation.** `dailyLaborCycle:134` and `updateWorkerDay:112` mutate real worker state for known work; no cut hours reach them.
5. **Scheduler / Night caller.** `createLaborSystem:719` and `runNightDomainPasses:678` run the daily crew and Night passes regardless of enterprise, but have no cut-hours input.
6. **Persisted state + invariants.** `assertWithholdingReconciled:221` holds for existing payroll; no flower wage row is created.
7. **Observation / alert.** `buildObservation:2280` reports worker readiness generically; no `crewHint` can name a cutting qualification.
8. **Ledger / NAV settlement.** `settleWorkerPay:169` posts once for booked hours; zero flower hours means zero flower wage cash.
9. **Exact symbols / evidence class.** All symbols are **source-verified**; doc rows are **committed-artifact**.

## Findings

FCUT-03 and FCUT-05 (High) apply. A flower cut consuming zero hours is a Critical-class failure by the prompt's rubric once the operation is added; the fix must derive hours from `stemCutRate × acres` and route them through `dailyLaborCycle:134`. See `findings-and-fixes.md`.

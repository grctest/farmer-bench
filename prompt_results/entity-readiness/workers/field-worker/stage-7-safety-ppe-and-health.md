# Stage 7 — Safety, PPE and health

**Stage verdict: Partially functional.** Injury rolls, PPE hazard discounts and availability gating are real. The documented 12-point nightly recovery is missing for ordinary workers and the time-off branch freezes injury recovery, so injured/absent field hands have a degraded recovery path. Findings `FW-02` (Critical), `FW-07` (Medium).

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | `schedule_safety_inspection`, `complete_safety_inspection`, `get_worker_exposure`, `manage_workforce(certify)`, `set_workers_comp` registered once (source-verified) |
| Reachable | PASS | PPE purchase/exam/coverage gated by cash and employment (source-verified) |
| Executed | PASS | `rollInjury` runs at Night on seeded streams; PPE factor from live stock (source-verified) |
| Effective | PARTIAL | Injury removes availability and posts comp claim; fatigue/injury recovery incomplete (source-verified) |
| Observable + recoverable | PARTIAL | Injury notices and comp claim notices emitted; no hired-hand rest tool for fatigue (source-verified) |
| Settled + durable | PASS | Comp claim farm cost priced from coverage and posted once (source-verified) |
| Repeatable + economical | FAIL | Injured worker on leave never clears `daysRemaining` (source-verified) |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| `rollInjury` draws seeded ergonomic + incident hazards | `src/farmbench/engine/labor-system.ts:109-167` | source-verified |
| Fatigue raises serious severity and incident rate | `src/farmbench/engine/labor-system.ts:120-147` | source-verified |
| PPE stock reduces hazard factor | `src/farmbench/engine/labour-compliance.ts:123-182`; `src/farmbench/engine/labor-system.ts:121`, `:145` | source-verified |
| Injury removes availability via `workerAvailable` and chore/delegation checks | `src/farmbench/engine/labor.ts:191-198`; `src/farmbench/tools/registry/labor.ts:789-795`; `src/farmbench/engine/delegation.ts:472-474` | source-verified |
| Injured worker's queued work stays visible and recoverable | `src/farmbench/engine/scheduler/carry-over.ts` (resume conditions); `src/farmbench/engine/delegation.ts:472-474` | source-verified |
| Night decrements injury days for ordinary injured hands | `src/farmbench/engine/labor-system.ts:727-733` | source-verified |
| `timeOffDays` branch returns before injury decrement | `src/farmbench/engine/labor-system.ts:713-726` | source-verified |
| No ordinary nightly −12 recovery | `src/farmbench/engine/labor-system.ts:734-740`, `:723` | source-verified |
| Comp claim posts farm cost from coverage | `src/farmbench/engine/labor-system.ts:800-812`, `:908-1096` | source-verified |
| Design expects nightly −12 for surviving workers | `plan-prompt/workers-04-field-worker.md:3,57` | committed-artifact |

## Full trace

- **Public tool / action + exact schema.** `get_worker_exposure` (`src/farmbench/tools/registry/labor.ts:1550`), `schedule_safety_inspection` (`:1596`), `complete_safety_inspection` (`:1674`), `manage_workforce` with `certify`/`buy_ppe` (`src/farmbench/tools/registry/workforce.ts:34`), `set_workers_comp` (`src/farmbench/tools/registry/labor-payroll.ts:173`).
- **Registration / availability predicate.** All registered once via the labor groups at `src/farmbench/tools/registry.ts:170-173`; `get_worker_exposure` reads live `workerStrainExposure` (`src/farmbench/engine/safety-system.ts#workerStrainExposure`).
- **Handler.** `rollInjury` is engine-internal (not a public action) and invoked only by the Night labor pass; PPE purchase handler `buyPPE` at `src/farmbench/engine/labour-compliance.ts:408-...`.
- **Engine mutation.** Worker `injury` set at `src/farmbench/engine/labor-system.ts:789-812`; comp claim list built at `:800-812`; injury decrement at `:727-733`; `timeOffDays` early return at `:713-726`.
- **Scheduler / Night caller.** `createLaborSystem.run` at `src/farmbench/engine/labor-system.ts:623-1096`, called in canonical tick order (`src/farmbench/engine/tick.ts:26-45`); `runNightDomainPasses` at `:583-614` runs compliance/incident passes.
- **Persisted state + invariants.** `WorkerState.injury`, `WorkerSeamState.workersCompCovered`, `LabourComplianceState.ppe` persist; `assertOwnerWorkState` and seam validators cover related state (committed-artifact `lat.md/invariants.md:13-18`); no injury-bound invariant at hub (source-verified).
- **Observation / alert.** `WORKER_INJURY` and `WORKER_COMP_CLAIM` notices (`src/farmbench/engine/labor-system.ts:792-799`, `:908+`); `ownerDistress` reads same-day injury/quit/comp notices (`:179-209`); `workerPerformanceReport` publishes `resignationRisk` (`src/farmbench/engine/worker-performance.ts:295-331`).
- **Ledger / NAV settlement.** Comp farm cost derived by `workersCompFarmCostCents` (`src/farmbench/engine/labour-management.ts:786-794`) and posted in the Night snapshot (`src/farmbench/engine/labor-system.ts:908-1096`); NAV sees cash once (committed-artifact).
- **Exact source symbols.** `rollInjury`, `ppeStatus`, `usablePPEQuantity`, `workerAvailable`, `createLaborSystem`, `workersCompFarmCostCents`, `updateWorkerDay`, `advanceLabourComplianceNight`.
- **Evidence class.** All **source-verified** except the design line (**committed-artifact**). No runtime probe.

## Consequence

A fatigued, uncertified field worker faces a real, seeded injury hazard that PPE reduces, and an injury genuinely removes availability while the worker's queued work remains resumable. Two recovery gaps stand out: ordinary hands never recover the documented 12 fatigue at night, and an injured hand placed on `timeOffDays` never has `daysRemaining` decremented. See `FW-02`, `FW-07`.

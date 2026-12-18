# Stage 5 — Observable and recoverable

**Gate:** observations, status tools, alerts, deadlines and opportunities disclose state, prerequisites and the next enabling tool; rejection codes are specific and non-destructive; retry and recovery paths work.

## Evidence matrix

| Check | Evidence (exact symbol) | Class |
|---|---|---|
| Crew readiness published | `CrewReadinessObservation` carries skill, fatigue, certifications, specialty, `noShowProb`, `hoursUsedToday`, `injury`, `qualifiedOperations` (`observe.ts:1767-1828`); built in `observe-views.ts:4710-4760`, mounted at `get_observation.readiness.crew` (`observe.ts:4625-4632`) | source-verified |
| Hiring hint for empty farm | `crewHint: crewStrategyHint(state)` (`observe.ts:4379`) | source-verified |
| Specific, non-destructive cut refusals | `postFlowerCutLabour` returns codes `WORKER_NOT_EMPLOYED`/`PPE_REQUIRED`/`OPERATOR_EXHAUSTED`/`PREREQUISITE` with `enablingTool` (`labor.ts:280-318`); completion emits the code as a notice and mints no lot (`crop-completion.ts:1518-1541`) | source-verified |
| Cooler refusal is actionable | `COOLING_REQUIRED` notice with `enablingTool: build_structure|repair_structure` and the order requeued with stand intact (`crop-completion.ts:1459-1491`) | source-verified |
| Compliance/PPE status tools | `get_labour_compliance_status` publishes `ppeHazardFactor` and filing rows (`registry/compliance.ts:991-1008`); `get_safety_status` publishes `heatFactor` (`registry/observe.ts:1475`) | source-verified |
| Misleading qualification readout | `qualifiedOperations` includes `cut_flowers` for a cutter but omits the `harvest` operation the real cut needs (`observe-views.ts:4744-4746`) — FLC-06 | source-verified |
| Flower-cut chore not discoverable | `flower_cut` is not in `TASK_KINDS`, so `assign_task` cannot surface it — FLC-04 | source-verified |

## Complete trace

- **Public tool/action + schema:** `get_observation` (read, phase `*`), `get_labour_compliance_status`, `get_safety_status`, `get_work_orders`, `get_notices`, `manage_workforce action=gaps|status`; enabling hints on `hire_worker`, `buy_ppe`, `build_structure`, `train_worker`, `rest_worker`.
- **Registration and availability predicate:** read tools are phase `*`, so an agent can ground before committing to a bloom window; alerts derive from persisted seams.
- **Handler:** `buildObservation` (`observe.ts`) and `buildCrewReadiness` (`observe-views.ts`); no state mutation.
- **Engine mutation:** none at this stage; refusals return the original state object.
- **Scheduler/Night caller:** notice rows persist across ticks; `advanceFlowerEnterpriseNight` refreshes `FLOWER_EXPIRY_DEADLINE`/`FLOWER_SETTLEMENT` notices.
- **Persisted state and invariants:** notices are deduped by stable ids; `assertNoticeStableIdReemission` is a gated check (`invariants-notice-dedup.ts`).
- **Observation/alert:** the stage's subject.
- **Ledger/NAV settlement:** not at this stage.
- **Exact source symbol / class:** `observe.ts#buildObservation`, `observe-views.ts#buildCrewReadiness`, `labor.ts#postFlowerCutLabour`, `crop-completion.ts#applyFlowerHarvestCompletion` — **source-verified**.

## Assessment

**Pass**, with a Medium caveat: refusals are specific, non-destructive and carry enabling tools, and crew state is observable. The one material friction is that the observation advertises a `cut_flowers` qualification that no live work order can use (FLC-06), and the flower-cut chore is absent from the assignable vocabulary (FLC-04). No runtime probe was performed.

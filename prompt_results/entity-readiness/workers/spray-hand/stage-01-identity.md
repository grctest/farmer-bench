# Spray-hand stage 1 — Identity, role and reachability

**Result: Pass.** Evidence: source-verified.

## Evidence matrix

| Claim | Source | Class |
|---|---|---|
| `WORKER_SPECIALTIES.spray_hand` distinct, minSkill 0.6, label "Crop-protection application" | `engine/workforce.ts#WORKER_SPECIALTIES` :39–45 | source-verified |
| Unique worker `id`, WorkerState with skill/certs/fatigue | `engine/labor.ts#WorkerState` :80–131 | source-verified |
| Specialty on `WorkerSeamState`, not WorkerState (documented design) | `engine/workforce.ts#setWorkerSpecialty` :991–1010; prompt stage 1 explicitly expects the seam | source-verified |
| `workerAvailable` gates hired hands | `engine/labor.ts#workerAvailable` :499–509; `scheduler/index.ts#operatorQualifiedForOperation` :309 | source-verified |
| No alias collapses spray_hand into field worker / equipment operator | `scheduler/index.ts#SPECIALTY_FOR_OPERATION` :248–269 (`spray:'spray_hand'`, `till/plant/harvest:'machine_operator'`) | source-verified |
| `manage_workforce` can hire and assign it | `tools/registry/workforce.ts` `case 'hire'` :53–90 (reuses priced `hire_worker`), `case 'specialty'` :213–233 | source-verified |
| Opening state reachability | `manage_workforce` has no `available` gate; `tools/registry.ts#availableToolsForState` :1054–1088 | source-verified |

## Trace

Tool `manage_workforce` (`labor`, `M/A/E`, order 98.1) → handler `workforce.ts` registry → `hireWorker`/`hireMarketCandidate` (`engine/labour-management.ts:22,711`) + `setWorkerSpecialty` → `state.workerSeams`; observed via `observe.ts#CrewReadinessObservation.specialty`. Invariants: `state/invariants.ts#assertStandingDutiesState`. No cash/quality settlement needed for identity itself. Documentation drift: American-spelling `engine/labor-management.ts` is absent; British `labour-management.ts` is the single live hiring authority (SPRAY-08).

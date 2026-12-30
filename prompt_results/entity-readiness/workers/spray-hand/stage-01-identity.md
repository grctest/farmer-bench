# Stage 1 — Identity, role and reachability

## Scope

`WORKER_SPECIALTIES.spray_hand` exists as a distinct production specialty (`minSkill = 0.6`, label "Crop-protection application"), can be assigned through `manage_workforce`, exposes a `WorkerState` gate and is reachable in the opening state without forged credentials.

## Stage verdict

**Partially functional** — the specialty is distinct, published and reachable; the standing-duty reservation effect is broken (SPRAY-04).

## Evidence matrix

| Layer | Detail | Source symbol | Evidence class |
|---|---|---|---|
| Public tool / schema | `manage_workforce` (`domain: labor`, `phase: M/A/E`, `action: manage_workforce`) actions `hire` (optional `specialty`), `specialty`, `status`, `certify`, `spray_duty`, `gaps`. `hire_worker` is also exposed. Schema from `input-schema-fallbacks` with `additionalProperties:false`. | `tools/registry/workforce.ts#workforceToolEntries`; `tools/registry/labor.ts#laborToolEntries` | source-verified |
| Registration / availability | Registered once in `TOOL_REGISTRY`; no prerequisite domain on `labor` tools. `hire_worker` has `available: externalLaborAllowed`. | `tools/registry.ts#availableToolsForState`; `tools/registry/workforce.ts` | source-verified |
| Identity | `WORKER_SPECIALTIES.spray_hand = { label: 'Crop-protection application', minSkill: 0.6 }`; `isWorkerSpecialtyId` guard; `setWorkerSpecialty` checks `worker.skill >= minSkill` then writes `WorkerSeamState.specialty`. | `engine/workforce.ts#WORKER_SPECIALTIES`, `setWorkerSpecialty` | source-verified |
| Worker seam | `WorkerState` (id, skill, hourlyWageCents, shiftHours, fatigue, payAccruedCents, employed, certifications); `WorkerSeamState.specialty`. | `engine/labor.ts#WorkerState`; `engine/state/foundation-seams.ts#WorkerSeamState` | source-verified |
| Reachability | Opening fleet contains `sprayer_pull_60ft`; hire market via `get_hire_market` gives candidate skill; `manage_workforce action=hire` calls `hire_worker` then `setWorkerSpecialty`, returning the pre-hire state if the skill floor fails. No alias collapses `spray_hand` into another specialty. | `tools/registry/workforce.ts` lines 58–104; `tools/registry/labor.ts` `hire_worker` | source-verified |
| Availability / fatigue gate | `workerAvailable` requires employed, no injury/illness, no time off, fatigue < 90 and hours <= 1.5× shift. | `engine/labor.ts#workerAvailable` | source-verified |
| Persisted state / invariant | `assertStandingDutiesState` validates specialty ids, duty shapes and non-negative counters. | `engine/state/invariants-extra.ts#assertStandingDutiesState` | source-verified |
| Observation | `manage_workforce action=status` returns `specialty`, `minSkill`, `skill`, `certAttempts`; `get_worker_performance` returns the rolling score. | `tools/registry/workforce.ts` `status`; `tools/registry/labor-performance.ts#get_worker_performance` | source-verified |
| Ledger / NAV | `hire_worker` posts the hiring cost; no per-specialty premium. | `engine/labour-management.ts#hiringCostCents`; `engine/ledger.ts#postLedgerEntry` | source-verified |

## Trace summary

An agent reads `get_hire_market` → hires with `manage_workforce action=hire specialty=spray_hand` (or hires then `action=specialty`). `setWorkerSpecialty` enforces the 0.6 skill floor against the persisted `WorkerState`. The alias-free closed specialty table keeps `spray_hand` distinguishable from `machine_operator` in `SPECIALTY_FOR_OPERATION`. The only reachability defect is that a spray duty booked against the hand (`action=spray_duty`) then blocks that hand from spray work orders (SPRAY-04).

## Findings referenced

- SPRAY-04 (spray standing duty blocks its own hand), SPRAY-11 (American-spelling citation drift).

# 02 — Reachable

A correct agent can reach specialty assignment and a parlour milking without
hidden state or caller-forged values.

Evidence class: **source-verified**.

## Evidence matrix

| Gate | Predicate / source | Symbol | Evidence |
|---|---|---|---|
| Assignment availability | `manage_workforce` has no `available` predicate; phase `M/A/E`; admits `action=specialty` | `tools/registry/workforce.ts#workforceToolEntries`; `tools/registry.ts#availableToolsForState` | source-verified |
| Worker must be a live employee | `setWorkerSpecialty` rejects unknown (`UNKNOWN_WORKER`), unemployed (`WORKER_NOT_EMPLOYED`) and sub-floor skill (`SKILL_TOO_LOW`) | `engine/workforce.ts#setWorkerSpecialty` | source-verified |
| Skill floor | `worker.skill < WORKER_SPECIALTIES[specialty].minSkill`; `milker` floor is 0.5 | `engine/workforce.ts#WORKER_SPECIALTIES`, `#setWorkerSpecialty` | source-verified |
| Hire path | `hire_worker` validates role against `['operator','field','livestock','logistics','foreman']`, resolves `ROLE_WAGE_BAND`, rejects out-of-band wage; `manage_workforce action=hire` delegates to it and rolls back the whole hire if the combined specialty fails | `tools/registry/labor.ts#laborToolEntries`; `tools/registry/workforce.ts#workforceToolEntries` | source-verified |
| Parlour prerequisite | `manage_livestock collect` for milk requires a delivered `milking_parlor` machine or a bound `robotic_milker` asset; otherwise `PREREQUISITE` with `enablingTool: 'buy_machine'` | `tools/livestock/registry-livestock.ts#collectLivestock` | source-verified |
| Parlour lease / condition | `parlorLeaseExpired` → `PREREQUISITE`; `outOfService` / `machineLaidUpForYear` / `condition < GROUNDED_CONDITION` → `MACHINE_OUT_OF_SERVICE` with `repair_machine` | `tools/livestock/registry-livestock.ts#collectLivestock` | source-verified |
| Stall capacity | `requestedCows > parlorStalls` → `PARLOR_OVER_CAPACITY` with `enablingTool: 'manage_livestock action:collect'` | `tools/livestock/registry-livestock.ts#collectLivestock` | source-verified |
| Qualified crew | `readyIds` = employed workers with seam specialty `milker`, skill ≥ 0.5, `workerAvailable(worker, milkingSessionHours)`, `workerWithinDailyShiftCap`, `operatorQualifiedForOperation(state, id, 'milking')` | `tools/livestock/registry-livestock.ts#collectLivestock` | source-verified |
| Specialty rejection | a requested non-milker returns `SPECIALTY_REQUIRED` with `requiredSpecialty: 'milker'`, `enablingTool: 'manage_workforce action=specialty'`, and `milkingQueued: true` on the herd | `tools/livestock/registry-livestock.ts#queuedMilkingRejection` | source-verified |
| Injury / exhaustion | `WORKER_UNAVAILABLE` with `enablingTool: rest_worker` (fatigued) or `hire_worker` (daily cap); caller `workerAvailable` flag ignored | `tools/livestock/registry-livestock.ts#collectLivestock` | source-verified |
| Tank/cooler | bound tank must be serviceable (`COOLER_UNAVAILABLE`, `repair_machine`) | `tools/livestock/registry-livestock.ts#collectLivestock` | source-verified |
| Withdrawal | herd or per-cow withdrawal → `WITHDRAWAL_BLOCKED` before inventory | `tools/livestock/registry-livestock.ts#collectLivestock` | source-verified |
| Antibiotic screen / milk hold | persisted `antibioticScreenPositive` / `milkHoldStatus` → `ANTIBIOTIC_SCREEN_POSITIVE` / `MILK_HOLD` | `tools/livestock/registry-livestock.ts#collectLivestock` | source-verified |
| Cadence reachable | `manage_livestock` is phase `M/A/E` and milk accrues once per phase (`productUnitsPerHead` divides the daily yield by 4, added in `engine/livestock.ts#updateLivestock`), so a 2× routine can collect in M and A and a 3× routine in M, A and E | `engine/livestock-tick-helpers.ts#productUnitsPerHead`, `engine/livestock.ts#updateLivestock` | source-verified |

## Reachability blocker found

- **MILK-02 (Medium):** the specialty exists only on the optional
  `workerSeams` array, not on `WorkerState`. Any state assembly that carries
  workers without seams leaves the worker looking unqualified to every gate even
  though `WorkerState.skill` meets the floor.

## Stage verdict

**Reachable** (source-verified), including the 2–3 milkings/day cadence given a
phase tick between sessions.

# Gate 2 — Reachable

**Gate:** `availableToolsForState`, active-domain/opening-state prerequisites, phase locks, capacity, inventory, cash, certifications and enabling tools let a correct agent arrive without hidden state or caller-forged values.

## Evidence matrix

| Check | Evidence (file / symbol) | Class |
|---|---|---|
| Role reachable in opening state | `manage_workforce` has no `available`/`prerequisite` gate (`tools/registry/workforce.ts`); `hire_worker` and `get_hire_market` registered from opening; `availableToolsForState` (`tools/registry.ts:1054`) only gates `hire_contractor` on external labor | source-verified |
| No caller-forged specialty | `setWorkerSpecialty` requires an employed worker and skill ≥ 0.6; `hire_worker` caps skill at the market candidate ceiling and wage at the catalog band (`tools/registry/labor.ts:420–486`) | source-verified |
| No false spray certification for this role | `operatorQualifiedForOperation` (`scheduler/index.ts:367–372`) applies `sprayer_applicator`+`wps_handler` only when `operation === 'spray'`; `certExamPassProbability` uses the machine_operator floor as the neutral fallback only for non-spray/non-stock certs | source-verified |
| Machine condition / fuel / lay-up / service read before binding | `scheduler/index.ts#runScheduler` calls `machineCapabilityVerdict` (`~1044`) for active orders and in `capableMachineIds` (`~1221`); the verdict checks grounded (`MACHINE_OUT_OF_SERVICE`), `MACHINE_LAID_UP`, `FUEL_EMPTY`, `DUE_SERVICE`, `COLD_START_REFUSED` | source-verified |
| Worker state read before binding | `operatorQualifiedForOperation` reads `worker.employed`, `workerAvailable`, `workerWithinDailyShiftCap`, fatigue/injury/illness, skill and seam specialty | source-verified |
| Weather read before binding — trafficability | `runScheduler` checks `field.trafficable` and `trafficOverrideFor` (`~1247`), and `workWindowGateForDispatch` is applied on resume paths (`~1821`, `~1923`) | source-verified |
| Weather read before binding — smoke/lightning | Fresh queued→active dispatch (`scheduler/index.ts:1240–1417`) never calls `workWindowGateForDispatch`; only activation tool and resume paths do (`tools/registry-work-orders.ts:1058`, `scheduler/index.ts:1821/1923`) | source-verified (gap MO-07) |
| Capacity/inventory/cash prerequisites | `capacityResourcesForState` derives slots from hands + serviceable fleet; seed consumption at first bind (`scheduler/index.ts:1441–1497`); hiring requires cash ≥ hiring cost (`tools/registry/labor.ts:612`) | source-verified |

## Complete trace

- **Public tool/action + schema:** `manage_workforce(action=hire, specialty=machine_operator)`, `hire_worker(role=operator, skill≥0.6)`, `get_hire_market`, `create_*_work_order`, `activate_work_order`.
- **Registration / availability:** M/A/E tools; `hire_contractor` hidden when `allowExternalLabor === false`; no opening-state hidden prerequisite for hiring/assigning.
- **Handler:** `workforce.ts#workforceToolEntries.invoke`; `labor.ts#hire_worker`; `registry-work-orders.ts#createOperationWorkOrder`; `registry-work-order-activation.ts#activateOperationWorkOrder`.
- **Engine mutation:** hire posts ledger and creates `WorkerState`; `setWorkerSpecialty` writes the seam; work-order `reserveWorkOrder`/`activateWorkOrder` bind resources.
- **Scheduler/Night caller:** `engine/scheduler/index.ts#runScheduler` re-checks qualification and machine capability every tick; Night duty/seam passes in `engine/labor-system.ts#runNightDomainPasses`.
- **Persisted state/invariants:** `labour.workers`, `workerSeams`, `workOrders`, `machinery.machines`; `assertStateInvariants` after each `runTick` and after each dispatcher commit.
- **Observation/alert:** `get_action_capacity`, `get_hire_market`, `CrewReadinessObservation.qualifiedOperations`, `capacityTruthView` with `governingConstraint`.
- **Ledger/NAV:** hire cost debits `labor`, credits `cash`; a rejected activation returns unchanged state (`registry-work-order-activation.ts:938`) so no seed, fuel or hours move.
- **Exact source symbols:** `availableToolsForState`, `setWorkerSpecialty`, `operatorQualifiedForOperation`, `machineCapabilityVerdict`, `workWindowGateForOrder`, `runScheduler`, `capacityResourcesForState`.

## Assessment

**Partial.** A correct agent can hire, qualify and bind a machine operator from the opening state, and bad machine/worker conditions are refused. The one reachable gate that is not enforced on the automatic queued→active dispatch path is the smoke/lightning work window (MO-07): it is enforced by the activation tool and by resume paths, but a queued order auto-dispatched inside a restricted window proceeds. No runtime probe was performed.

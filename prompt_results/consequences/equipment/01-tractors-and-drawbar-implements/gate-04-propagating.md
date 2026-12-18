# Gate 4 - Propagating

Run identity: seed `1`, `standard`, `full`, `herd`, `baseline`, `standard`,
`pragmatist`, 365 days. No probe authorized.

| Trace field | Evidence |
|---|---|
| Public tool/action and schema | A broken/dry/grounded/frozen unit on an active order via `activate_work_order`, `resume_work_order`; `configure_machine`; `repair_machine`; `hire_contractor`. |
| Registration/availability predicate | `machineCapabilityVerdict` at binding; per-tick re-validation in `runScheduler`. |
| Handler | `machinery-system.ts#createMachinerySystem`; `scheduler/index.ts#runScheduler`, `#resumeWeatherPausedOrders`. |
| Engine mutation | `pauseWorkOrder` on breakdown/fire/dry/grounded/frozen; `boundMachineIds`/`boundAttachmentIds`/`boundOperatorIds`; capacity slot counting; shared crew-hour budget. |
| Scheduler/Night caller | Scheduler every phase; Night pseudo-resume plan (`carry-over.ts#autoResumePlan`). |
| Persisted state | Order status/pausedReason, machine outOfService/readyTick, operator hours, `repairResumeWorkOrderIds`. |
| Observation/alert | Work-order alert tail names the paused reason and (for breakdown/dry) the enabling tool; `MACHINE_GROUNDED`/`FROZEN_GROUND` notices; `REPAIR_COMPLETED`. |
| Recovery action | `repair_machine`, `refuel`, `resume_work_order`, `hire_contractor`. |
| Buyer/disposal gate | Not reached while the order holds the machine (sale refuses `MACHINE_IN_USE`). |
| Ledger/NAV settlement | Downtime does not post by itself; repair/contractor postings do. Shared capacity loss has no ledger line. |
| Exact source symbol | `machinery-system.ts` lines 553-587 (`brokenUnit`/`fireUnit`); `scheduler/index.ts` lines 824-1205. |
| Evidence class | source-verified |

## Required proof

- Either half of a pair can stop the same order: `workingId = workingMachineId(...)`,
  `brokenUnit = broken.has(order.machineId) || broken.has(workingId)`; the same
  test is repeated for fire.
- `outOfService`/`readyTick` prevent rebinding: `machineCapabilityVerdict`
  returns `MACHINE_OUT_OF_SERVICE`; dispatch capacity excludes out-of-service
  machines (`capacityResourcesForState` filters `!machine.outOfService`).
- Shared capacity: bound machine/operator ids are claimed once per pass;
  paused-operator orders keep the machine held, weather pauses release only the
  operator (`orderHoldsMachine`/`orderHoldsOperator`).
- Fuel stock: the yard tank is shared across all machines; a delivery is
  one lot.
- Fire spreads for a pivot: `settlePivotFireExposure` reduces standing crop,
  adjacent `machine_shed`/`fuel_tank` condition, adds operator fatigue, and
  posts one once-keyed liability.
- Contractor pool: `hire_contractor` draws the shared, per-service seeded pool.

## Gap

Auto-dispatch claims a tractor slot but **not** the attachment it resolves
through `workingMachineId`: `claimedMachineIds` starts from
`boundMachineIds(nonActiveOrders)` and grows only by `order.machineId`, while
`boundAttachmentIds` exists only in the activation tool. Two queued orders that
name the same `configuredAttachmentId` can therefore run concurrently on two
tractors (F-01-08).

## Verdict: PASS with a named capacity gap (source-verified)

The audited failure-to-order and failure-to-capacity chains are real callers.
The attachment-sharing gap is recorded as a finding rather than a propagation
success.

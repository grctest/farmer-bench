# Stage 9 — Interaction with the enterprise it serves

This stage covers whether the 300-hp tractor is real capacity for the T3/grain chain, whether `hire_contractor` is a genuine fallback when it is out of service, and whether tractor-dependent jobs fail safe rather than completing for free. Verdict: **partially functional** — capacity, contractor fallback and grounding gates are source-live; the power gate that makes the high-capacity tractor necessary is missing on auto-dispatch (F05).

## Evidence matrix

| Claim | Evidence | Source symbol | Class | Gate | Result |
|---|---|---|---|---|---|
| Tractor counts as real machine capacity when delivered/serviceable | fleet-derived slots, floor of base | `engine/scheduler/capacity.ts:80-110` | source-verified | Reachable | Pass |
| `transport_machine` route available to grain chain | work-order op + CDL/haul handling | `engine/scheduler/work-orders.ts:31`; `engine/scheduler/index.ts:218,293-313`; `registry-work-order-activation.ts:253-297` | source-verified | Executed | Pass |
| `hire_contractor` is a priced, capacity-checked fallback | market quotes, booking/cancel, real harvest/till effects | `tools/registry/machinery.ts:885-1427`; `engine/contractor-capacity.ts:265-320` | source-verified | Reachable | Pass |
| Grounded/undelivered tractor cannot complete work | verdict + activation + scheduler gates | `machine-capability.ts:74-104`; `registry-work-order-activation.ts:113-141`; `scheduler/index.ts:569-586` | source-verified | Effective | Pass |
| work orders bind qualified resources or queue | `machineCapabilityVerdict`, `queueWorkOrder`, resume conditions | `scheduler/index.ts:698-750`; `engine/scheduler/carry-over.ts` | source-verified | Executed | Pass |
| T3 implement only binds to a tractor that can power it | auto-dispatch lacks power comparison | `machine-capability.ts:105-219` | source-verified | Effective | **Fail — F05** |
| `storageCapacityAvailable` sees haul capacity | bin capacity helper is storage-side only; truck slots bound to truck fleet | `engine/storage-logistics.ts:229`; `scheduler/capacity.ts:53-67,94-105` | source-verified | Reachable | Pass (scoped) |

## Full trace

**Public tool/action and exact schema.** `get_action_capacity`/`get_machinery_status` expose machine slots and status; `hire_contractor` (machinery/hire_contractor, `M/A/E`) accepts `service`, `fieldId`, `acres`, `startDay`/`bookOnly`, `rateCentsPerAcre`, `grade`, `boundaryId`, `cancellationPct` (`input-schema-fallbacks.json#hire_contractor`; `registry/machinery.ts:885-1009`). `create_work_order`/`activate_work_order` bind the tractor to field work.

**Registration/availability predicate.** `hire_contractor` is filtered out by `availableToolsForState` when `externalLaborAllowed(state)` is false (`registry.ts:510-512`) and blocked in the dispatcher with `EXTERNAL_LABOR_DISABLED` (`dispatcher.ts:966-979`). This is a genuine state predicate, not a placeholder.

**Handler and engine mutation.** `hire_contractor` derives crew days, quotes the regional market via `contractorWeekQuote`/`bookContractor`, checks cash, applies real field effects for harvest (synthetic harvest completion) and till (synthetic till completion), and posts `contractor_expense`/`cash` plus optional fuel (`registry/machinery.ts:1192-1425`). It also applies wear to a serviceable owned machine but that wear is independent of whether the tractor is actually needed (`:1330-1368`). Book-only path stores a `contractor_booking` scheduled item with a 25% cancellation term (`:1016-1191`; `cancel_contractor_booking` at `:1428+`).

**Scheduler/Night caller.** `capacityResourcesForState` returns `machines: max(base, serviceable.length)` where serviceable excludes grounded/out-of-service/undelivered machines (`capacity.ts:87-105`); `runScheduler` uses that for slots and pauses bound orders when the tractor is unavailable (`scheduler/index.ts:390,460-466,569-586`). The machinery tick pauses bound orders on breakdown/dry tank (`machinery-system.ts:262-290`).

**Persisted state and invariants.** Work orders carry `machineId`, `operatorId`, status, pause reason; contractor bookings are `scheduled` items. Invariants require bound machine/operator and unique bound ids (`state/invariants.ts:443-466,789-844`). A tractor-dependent job cannot vanish into a free completion when grounded — the scheduler pauses it.

**Observation/alert.** `get_contractor_market` publishes eight weeks of capacity/rates and next-available week (`registry/machinery.ts:842-884`); `get_machinery_status` publishes the same quote set per service (`:205-233`). Paused breakdown orders name `repair_machine` then `activate_work_order` (`observe-views.ts:2069-2107`).

**Ledger/NAV settlement.** Contractor cost and fuel post balanced ledger pairs; the owned tractor's wear lowers resale through `withRecomputedResale`. No grain or capacity is minted without a bound, serviceable resource on the scheduler path.

**Exact source symbols.** `engine/scheduler/capacity.ts#capacityResourcesForState#phaseCapacity`; `engine/scheduler/machine-capability.ts#machineCapabilityVerdict`; `engine/scheduler/index.ts#runScheduler`; `tools/registry/machinery.ts#hire_contractor#get_contractor_market`; `engine/contractor-capacity.ts#bookContractor#contractorWeekQuote`; `engine/storage-logistics.ts#storageCapacityAvailable`.

**Evidence class.** All source-verified; no runtime probe.

## Stage verdict

**Partially functional.** The tractor is real capacity, contractor hiring is a priced fallback, and grounded/undelivered/breakdown paths fail safe. The missing auto-dispatch power gate (F05) means T3 work can still complete on an underpowered machine, weakening the tractor's necessity.

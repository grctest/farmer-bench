# Stage 09 — Interaction with the enterprise it serves

## Stage question

Is the utility tractor seen as real capacity by work-order binding and storage, is `hire_contractor` a genuine fallback when it is out of service, and does a tractor-dependent job fail safe rather than complete for free when grounded?

## Gate verdicts

| Gate | Verdict | Evidence class | Note |
|------|---------|----------------|------|
| Exposed | Pass | source-verified | Transport work-order tools and `hire_contractor` registered |
| Reachable | Pass | source-verified | Needs an operator with skill ≥ 0.5 for haul/transport |
| Executed | Pass | source-verified | `machineCapabilityVerdict` checks the bound machine's own capabilities |
| Effective | Partial | source-verified | Binding is real; contractor fallback for hauling/trucking is recorded-only |
| Observable & recoverable | Pass | source-verified | Refusals name `configure_machine`, `repair_machine`, `refuel`, etc. |
| Settled & durable | Pass | source-verified | Bound orders and grain movement persist |
| Repeatable & economical | Partial | source-verified | No free completion; fallback is not equivalent for grain movement |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|-------|--------------------------|----------------|---------|
| `transport_machine` is a capability-gated operation | `src/farmbench/engine/scheduler/machine-capability.ts:1006-1021` | source-verified | Bound machine must carry it |
| Tractor carries it | `src/farmbench/catalog/data/equipment.json:23` | source-verified | Confirmed |
| Haul/transport operator skill floor | `machine-capability.ts:376-384`; `HAUL_MIN_SKILL` (`scheduler/index.ts:189`) | source-verified | Skill ≥ 0.5 plus CDL gate |
| Double-booking refusal | `src/farmbench/engine/scheduler/capacity.ts#truckDoubleBookingRefusal` (`:249-...`) | source-verified | One live haul/transport order per machine |
| Grounded/out-of-service refusal | `machine-capability.ts:122-127, 200-233` | source-verified | No free completion |
| Storage capacity helper | `src/farmbench/engine/storage-logistics.ts#storageCapacityAvailable` (`:754-759`) | source-verified | Pure `capacity - used`; it does not consume tractor capacity |
| Contractor fallback | `src/farmbench/tools/registry/machinery/hire-contractor.ts#hireContractorToolEntry` (`:193`) | source-verified | Real field effect for harvest/spray/till; hauling/trucking recorded-only |
| Contractor availability | `src/farmbench/tools/registry.ts:763-765`; `externalLaborAllowed` | source-verified | Hidden when external labour is disallowed |

## Full trace

- Public tool: `activate_work_order` / scheduler dispatch for transport; `hire_contractor`.
- Schema / registration: machinery domain; contractor tool has an `available` predicate.
- Handler: activation resolves the bound machine and calls `machineCapabilityVerdict`.
- Engine mutation: grain moves on a completed transport order; contractor bookings write crew-days and a locked cost.
- Scheduler / Night: work-order progress and completion.
- Observation: `get_action_capacity`, contractor market quotes in `get_machinery_status`.
- Ledger / NAV: grain inventory and contractor expense; no tractor-specific asset change.
- Invariants: bound orders cannot share one machine.

## Source-verified specifics and gaps

- `storageCapacityAvailable` is a storage-structure arithmetic helper; it does not "see the tractor". The tractor's capacity role is entirely through work-order binding. That part of the prompt is a conceptual overstatement, not a code defect.
- **UT-08 (Medium):** for hauling/trucking the contractor tool explicitly moves no grain; a contractor is therefore not a genuine fallback for the tractor's `transport_machine` role. It is a genuine fallback for spray/till/harvest.
- A grounded or out-of-service tractor fails closed with `MACHINE_OUT_OF_SERVICE`; there is no path that completes the job for free.
- No runtime probe was performed.

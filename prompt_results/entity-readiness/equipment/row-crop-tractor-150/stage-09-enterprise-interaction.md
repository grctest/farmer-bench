# Stage 09 — Interaction with the enterprise it serves

## Stage question

Is the 150 hp tractor real capacity for T2 row-crop work and transport, is `hire_contractor` a genuine fallback, and does a grounded tractor fail safe?

## Gate verdicts

| Gate | Verdict | Evidence class | Note |
|------|---------|----------------|------|
| Exposed | Pass | source-verified | Work-order + contractor tools |
| Reachable | Pass | source-verified | Operator skill/certification |
| Executed | Pass | source-verified | Capability verdict on bound machine |
| Effective | Partial | source-verified | Binding real; haul contractor recorded-only |
| Observable & recoverable | Pass | source-verified | Refusal codes |
| Settled & durable | Pass | source-verified | Orders/grain persist |
| Repeatable & economical | Partial | source-verified | No free completion |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|-------|--------------------------|----------------|---------|
| Bound machine capability | `src/farmbench/engine/scheduler/machine-capability.ts:1006-1021` | source-verified | `transport_machine` gated |
| Haul skill floor | `machine-capability.ts:376-384`; `HAUL_MIN_SKILL` (`scheduler/index.ts:189`) | source-verified | ≥0.5 |
| Double booking | `src/farmbench/engine/scheduler/capacity.ts#truckDoubleBookingRefusal` (`:249`) | source-verified | Refused |
| Out-of-service | `machine-capability.ts:122-127` | source-verified | Fails closed |
| Storage helper | `src/farmbench/engine/storage-logistics.ts#storageCapacityAvailable` (`:754-759`) | source-verified | Structure capacity only |
| Contractor | `src/farmbench/tools/registry/machinery/hire-contractor.ts#hireContractorToolEntry` (`:193`) | source-verified | Hauling/trucking recorded-only |
| Availability | `src/farmbench/tools/registry.ts:763-765` | source-verified | External labour predicate |

## Full trace

- Tool: work-order activation/dispatch; `hire_contractor`.
- Handler: `machineCapabilityVerdict`.
- Engine: grain movement; contractor booking cost.
- Scheduler: progress/completion.
- Observation: capacity and contractor quotes.
- Ledger / NAV: grain inventory; contractor expense.
- Invariants: single binding per hauling machine.

## Source-verified specifics and gaps

- **RC150-09 (Medium):** the contractor is not a genuine substitute for transport/hauling; it moves no grain. It is genuine for spray/till/harvest.
- A grounded 150 hp tractor cannot complete a job for free.
- No runtime probe.

# Stage 09 — Interaction with the enterprise it serves

## Stage question

Is the 300 hp tractor real capacity for T3 work and transport, is `hire_contractor` a genuine fallback, and does a grounded machine fail safe?

## Gate verdicts

| Gate | Verdict | Evidence class | Note |
|------|---------|----------------|------|
| Exposed | Pass | source-verified | Tools |
| Reachable | Pass | source-verified | Operator skill/cert |
| Executed | Pass | source-verified | Capability verdict |
| Effective | Partial | source-verified | Haul contractor recorded-only |
| Observable & recoverable | Pass | source-verified | Codes |
| Settled & durable | Pass | source-verified | Persisted |
| Repeatable & economical | Partial | source-verified | No free completion |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|-------|--------------------------|----------------|---------|
| Bound capability | `src/farmbench/engine/scheduler/machine-capability.ts:1006-1021` | source-verified | Confirmed |
| Haul skill | `machine-capability.ts:376-384`; `scheduler/index.ts:189` | source-verified | ≥0.5 |
| Double booking | `src/farmbench/engine/scheduler/capacity.ts:249` | source-verified | Refused |
| Out-of-service | `machine-capability.ts:122-127` | source-verified | Fails closed |
| Storage helper | `src/farmbench/engine/storage-logistics.ts:754-759` | source-verified | Structure only |
| Contractor | `src/farmbench/tools/registry/machinery/hire-contractor.ts#hireContractorToolEntry` (`:193`) | source-verified | Haul recorded-only |
| Availability | `src/farmbench/tools/registry.ts:763-765` | source-verified | Predicate |

## Full trace

- Tool: work-order activation; contractor.
- Handler: capability verdict.
- Engine: grain movement; contractor cost.
- Scheduler: progress.
- Observation: capacity.
- Ledger / NAV: grain/expense.
- Invariants: single binding.

## Source-verified specifics and gaps

- **RC300-08 (Medium):** contractor hauling is not a genuine substitute for the tractor's transport role.
- A grounded 300 hp tractor fails closed.
- No runtime probe.

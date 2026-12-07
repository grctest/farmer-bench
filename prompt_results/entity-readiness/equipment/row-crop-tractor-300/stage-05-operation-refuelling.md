# Stage 05 — Operation, capacity, buffers and refuelling

## Stage question

Does the 300 hp tractor burn 26 L/h from a 500 L tank, refuel from the yard tank with the published price rules, and gate a dry tank?

## Gate verdicts

| Gate | Verdict | Evidence class | Note |
|------|---------|----------------|------|
| Exposed | Pass | source-verified | `refuel` |
| Reachable | Pass | source-verified | Yard/pump |
| Executed | Pass | source-verified | Handler mutates |
| Effective | Pass | source-verified | State-derived quote |
| Observable & recoverable | Pass | source-verified | Alerts |
| Settled & durable | Pass | source-verified | One post |
| Repeatable & economical | Pass | source-verified | Integers |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|-------|--------------------------|----------------|---------|
| 500 L / 26 L/h | `src/farmbench/catalog/data/equipment.json:77,82` | source-verified | Confirmed |
| Refuel | `src/farmbench/tools/registry/machinery-logistics.ts#refuel` (`:764`) | source-verified | Confirmed |
| Diesel quote | `src/farmbench/engine/machinery.ts#dieselQuoteCentsPerL` (`:1329-1360`) | source-verified | 120¢ fallback |
| Bulk/delivery | `src/farmbench/engine/fuel-pricing.ts:15-55` | source-verified | 2%/5%, +15¢ |
| Elevator premium | `machinery.ts:1295` | source-verified | +20¢ |
| Yard tank | `machinery.ts:1292` | source-verified | 2,000 L |
| Reserve | `machinery.ts:1298` | source-verified | 5 L |
| Dry pause | `machinery-system.ts:514-520, 591-600`; `scheduler/machine-capability.ts:285-299` | source-verified | `FUEL_EMPTY` |

## Full trace

- Tool: `refuel`.
- Handler: quote → capacity → source → post → tank.
- Engine: Night fuel draw.
- Scheduler: empty tank gate.
- Observation: status.
- Ledger / NAV: fuel expense/inventory.
- Invariants: bounded tank.

## Source-verified specifics and gaps

- 500 L at 26 L/h ≈ 19 usable hours; the largest tank and burn in the tractor family.
- No runtime probe.

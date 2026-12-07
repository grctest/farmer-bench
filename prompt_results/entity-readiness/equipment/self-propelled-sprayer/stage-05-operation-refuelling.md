# Stage 05 — Operation, capacity, buffers and refuelling

## Stage question

Does the sprayer burn 12 L/h from a 400 L tank, refuel from the yard tank under the published price rules, and gate a fuel or chemical outage with an actionable path?

## Gate verdicts

| Gate | Verdict | Evidence class | Note |
|------|---------|----------------|------|
| Exposed | Pass | source-verified | `refuel`; spray booking |
| Reachable | Pass | source-verified | Yard/pump; chemical inventory |
| Executed | Pass | source-verified | Handler mutates |
| Effective | Pass | source-verified | State-derived quote; product consumed |
| Observable & recoverable | Pass | source-verified | `FUEL_EMPTY`, booking refusal |
| Settled & durable | Pass | source-verified | One post |
| Repeatable & economical | Pass | source-verified | Integers |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|-------|--------------------------|----------------|---------|
| 400 L / 12 L/h | `src/farmbench/catalog/data/equipment.json:185,189` | source-verified | Confirmed |
| Refuel | `src/farmbench/tools/registry/machinery-logistics.ts#refuel` (`:764`) | source-verified | Confirmed |
| Diesel quote | `src/farmbench/engine/machinery.ts#dieselQuoteCentsPerL` (`:1329-1360`) | source-verified | 120¢ fallback |
| Bulk/delivery | `src/farmbench/engine/fuel-pricing.ts:15-55` | source-verified | 2%/5%, +15¢ |
| Elevator premium | `machinery.ts:1295` | source-verified | +20¢ |
| Yard tank | `machinery.ts:1292` | source-verified | 2,000 L |
| Reserve | `machinery.ts:1298` | source-verified | 5 L |
| Dry pause | `machinery-system.ts:514-520, 591-600`; `scheduler/machine-capability.ts:285-299` | source-verified | `FUEL_EMPTY` |
| Chemical requirement | `src/farmbench/tools/registry/field-work.ts:357` | source-verified (description) | Product in inventory required |

## Full trace

- Tool: `refuel`, `spray_field`.
- Handler: quote → capacity → source → post → tank; spray booking checks product.
- Engine: Night fuel draw; spray settlement consumes chemical.
- Scheduler: empty-tank gate.
- Observation: status.
- Ledger / NAV: fuel expense/inventory; chemical cost.
- Invariants: bounded tank.

## Source-verified specifics and gaps

- 400 L at 12 L/h ≈ 33 usable hours, the longest endurance of the four entities.
- A chemical outage is enforced at booking (product must be in inventory); a mid-pass chemical empty path was not separately traced.
- No runtime probe.

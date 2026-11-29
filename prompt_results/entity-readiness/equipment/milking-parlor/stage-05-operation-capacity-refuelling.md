# Stage 05 — Operation, capacity, buffers and scheduling — Milking parlor

**Stage verdict: Fully functional (source-verified).** Prior "dairy state hidden" finding now fixed.

## Evidence matrix
| Claim | Source symbol | Label |
|---|---|---|
| 6 stalls, 2–3 h/day per 40 cows, 2–3 milkings/day | `catalog/data/equipment.json`; `registry-livestock.ts:1544-1545`, `parlorMilkingHours` | source-verified |
| Work order consumes operator-hours and cow-time | `registry-livestock.ts:1475-1482` | source-verified |
| Bulk-tank buffer blocks milking when full | `registry-livestock.ts` tank check; `dairy-operations.ts#BULK_TANK_CAPACITY_L` | source-verified |
| `dailyMilkKg`/SCC/components written to persisted cow state; `dairyTankTick` receives milk | `dairy-operations.ts`; `registry-livestock.ts:1550-1567` | source-verified |
| Parlor state published by status (prior finding fixed) | `machinery.ts:760-771` | source-verified |

## Complete trace
- **Public tool/action:** milk collect work order, status reads.
- **Registration/availability:** parlor + operator + tank gates.
- **Handler:** `milkedCowIds` default all clean cows; `perCowLb = stockUnits*4 / ids.size` (`:1544-1545`).
- **Engine mutation:** per-cow `milkLbDay`/components/`lastMilked*`; herd `milkingQueued`/`missedMilkings` cleared.
- **Scheduler/Night:** `dairyTankTick` receives milk at tick.
- **Persisted state/invariants:** `parlorSessionCows`/`linerHours`/`bulkTankUsedL` persist.
- **Observation/alert:** status publishes `parlorStalls`/`parlorSessionCows`/`linerHours`/`vacuumKpa`/`milkCapacityL`/`milkUsedL`/`bulkTankUsedL`.
- **Ledger/NAV:** saleable milk from persisted lots.
- **Evidence class:** source-verified; `dairy-obs` resolved.

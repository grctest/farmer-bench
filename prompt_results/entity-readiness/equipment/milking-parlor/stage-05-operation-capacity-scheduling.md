# Stage 5 - Operation, capacity, buffers and scheduling

## Stage question

Is throughput bounded by 6 stalls, hours per 40 cows and 2-3 milkings/day; does the work order consume operator-hours and cow-time; does a full bulk tank block milking; and are `dailyMilkKg`, milkLbDay, SCC and components written to persisted cow state and received by `dairyTankTick`?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Partial (NEW-01 session cap) | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Not verified | no runtime probe |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|-------|--------------------------|----------------|---------|
| Hours scale with head and milkings | `src/farmbench/engine/machinery.ts:390-405` (`parlorMilkingHours`) | source-verified | Confirmed |
| Operator hours debited | `registry-livestock.ts:1820-1860` (`updateWorkerDay`, `recordOperatorHoursWorked`) | source-verified | Confirmed |
| Per-cow milk/SCC/components persisted | `registry-livestock.ts:1860-1900` | source-verified | Confirmed |
| Tank capacity gate | `registry-livestock.ts:1520-1560` (`TANK_FULL`) | source-verified | Confirmed |
| Tank cooler gate | `registry-livestock.ts:1440-1450` (`COOLER_UNAVAILABLE`) | source-verified | Confirmed |
| Tank tick | `src/farmbench/engine/dairy-operations.ts#dairyTankTick` | source-verified | Confirmed |
| Daily milk helper | `dairy-operations.ts#dailyMilkKg` | source-verified | Confirmed |
| Scheduler reserves milking hours | `src/farmbench/tools/registry/scheduler.ts:273-276` (`milkingHoursReserved`) | source-verified | Confirmed |

## Full trace

1. **Public tool** - `manage_livestock action:collect`.
2. **Schema** - herd, product, cow ids, worker.
3. **Handler** - `collectLivestock`.
4. **Engine mutation** - per-cow state, milk lot, worker day, parlor session.
5. **Scheduler/Night** - `dairyTankTick`, livestock tick.
6. **Observation** - capacity/milking hours reserved, tank temp.
7. **Ledger/NAV** - milk lot, wages.
8. **Invariants** - session cows <= stalls; tank occupancy.

## Source-verified specifics and gaps

- A 40+ cow herd does **not** simply consume the published hours: without `animalIds` it is refused `PARLOR_OVER_CAPACITY` (`registry-livestock.ts:1290-1305`), and after 6 cows the day's session is full because `parlorSessionCows` is never released (`:1306-1322,1457-1465`) - NEW-01. A full tank blocks the collect with `TANK_FULL` and `enablingTool: 'sell_product product=milk'`.
- A milking that only changed a counter would be a finding, but the handler writes per-cow `milkLbDay`, `scc`, fat/protein and the tank fields.

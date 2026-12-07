# Stage 9 - Interaction with the dairy enterprise it serves

## Stage question

Trace a timed milking from work order through `dailyMilkKg` and per-cow milkLbDay/SCC/components into `dairyTankTick` and saleable milk; verify mastitis accrues at .004/day at 2 milkings and .008 at 3; that an affected cow's SCC and components change; that withdrawal and `saleBlocked` exclude her milk; and that a parlor at condition 60 produces materially less saleable milk than at 90.

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Not verified | no runtime probe |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|-------|--------------------------|----------------|---------|
| Daily milk from lactation curve | `src/farmbench/engine/dairy-operations.ts#dailyMilkKg` (`:152`) | source-verified | Confirmed |
| Mastitis .004/.008 by frequency | `src/farmbench/engine/livestock-tick.ts:1055-1065` | source-verified | Confirmed |
| Mastitis/SCC cut yield | `livestock-tick-helpers.ts:527-540` (`Math.max(0.4, 1 - 0.2*mastitis)`) | source-verified | Confirmed |
| Components from SCC/mastitis | `dairy-operations.ts#deriveMilkComponents`, `#milkComponentPricing` | source-verified | Confirmed |
| Withdrawal and saleBlocked | `registry-livestock.ts:1570-1620`; `#milkAndBlock` | source-verified | Confirmed |
| Per-cow fields persisted | `registry-livestock.ts:1860-1900` | source-verified | Confirmed |
| Condition reduces milk | `livestock-tick-helpers.ts:536-538` | source-verified | Confirmed |
| Tank tick | `dairy-operations.ts#dairyTankTick` | source-verified | Confirmed |

## Full trace

1. **Public tools** - collect, treat, sell.
2. **Schema** - herd, product, cow ids.
3. **Handler** - `collectLivestock`.
4. **Engine mutation** - cow milk/SCC/components, lot grade, tank.
5. **Scheduler/Night** - mastitis/SCC roll; tank dump.
6. **Observation** - herd SCC, mastitis, withdrawal, tank temp.
7. **Ledger/NAV** - milk lot; sale settles grade/components.
8. **Invariants** - SCC and lot bounds.

## Source-verified specifics and gaps

- The loop is not record-only: milk, SCC, components, mastitis and the tank all change together, and withdrawal/saleBlocked exclude milk from sale.
- A lower-condition parlor yields less because the work-rate factor multiplies the per-cow milk.
- No gap found beyond the observability item MP-M1.

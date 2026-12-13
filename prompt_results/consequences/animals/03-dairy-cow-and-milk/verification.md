# Verification - dairy cow and milk

## Method

Source review only. No runtime probe was authorized, so **no dispatcher calls, seeds or state hashes are recorded**. Each row is an assertion an authorized fixed-seed probe should make, with the symbol that makes it true.

## Source-derived checks

| # | Check | Expected assertion | Authority |
|---|---|---|---|
| 1 | Purchase | `buy_livestock speciesId=dairy_cow head=6` -> new `herd.id`, starter reserves, purchase row; a first-herd caller `lactating`/`lactationDay` is stripped and echoed | `registry-livestock.ts:3459-3469`, `registry-livestock-sales.ts#buyLivestock` |
| 2 | Minimum batch | 5 head -> `BATCH_BELOW_MINIMUM` | `HERD_MIN_CAPACITY_CAPS` |
| 3 | Milking prerequisite | `collect` with no delivered parlor/robot -> `PREREQUISITE` naming `buy_machine` | `registry-livestock.ts:1259-1276` |
| 4 | Parlor capacity | More cows than stalls -> `PARLOR_OVER_CAPACITY`; second session past stalls -> `PARLOR_BUSY` | `registry-livestock.ts:1290-1345` |
| 5 | Tank capacity | Unsold milk plus herd buckets above tank litres -> `TANK_FULL` | `dairy-operations.ts#bulkTankOccupancyLitres`, `registry-livestock.ts:1573-1592` |
| 6 | Missed milking | Skipping sessions raises `missedMilkings` (max 3) and cuts yield by 15%/session; a later double session does not restore it | `dairy-operations.ts#missedMilkingFactor` |
| 7 | Warm tank | Cooler failure or ambient heat raises `tankTempC`; `dumpShare` rises; at 9 C the share is 1 | `dairy-operations.ts#nextTankTempC`, `#tankDumpShare` |
| 8 | Full dump | Night at full dump zeroes herd milk units and posts `losses`/`livestock_sales` | `livestock-tick.ts:632-659,1781` |
| 9 | Sale temperature block | Warm load -> `COOLER_FAILURE`/temperature refusal from `headWeightedTankTempC`; caller `tankTempC` is ignored | `registry-livestock-sales.ts:1269-1279,483-522` |
| 10 | SCC rejection | Herd SCC above 400k -> `SCC_DUMPED` at collect and `SCC_REJECTED` at sale | `dairy-operations.ts#milkAndBlock`, `#milkOutletBlock` |
| 11 | Hold | Dairy HPAI -> `MILK_HOLD`; hold remaining should be 56 ticks (14 days) but currently starts at 14 ticks | `livestock-reportable.ts:159-198` |
| 12 | Screen | `milk_screen result=positive` -> collection and sale refuse `ANTIBIOTIC_SCREEN_POSITIVE` | `registry-livestock.ts:3054-3085` |
| 13 | Withdrawal | Treated herd refused until `startedTick + withdrawalTicks`; caller clear flags ignored | `livestock-health.ts#withdrawalTicksRemaining` |
| 14 | Commingled temperature | One warm herd raises the head-weighted sale temperature above its own tank reading | `dairy-operations.ts#headWeightedTankTempC` |
| 15 | Lot quality frozen | Later SCC movement does not reprice an earlier milk lot | `registry-livestock-sales.ts:1177-1191` |
| 16 | Paid recovery once | Two `treat_mastitis` calls in the same phase: one charge, second `PRECONDITION_FAILED` | `animal-care.ts:2098-2110` |
| 17 | Spill once | `clean_spill` posts one once-keyed charge; a repeat is refused | `animal-care.ts:2200-2240` |
| 18 | Replay determinism | Same seed and action log -> identical state | `core/rng.ts#uniform`, `livestock-cohorts.ts#headDraw` |

## Replay and year-boundary assertions

- Replay: dairy draws are seed/stream/day/phase-addressed; per-head draws sort ids (`headDraw`). Source-verified, not executed.
- Year boundary: `advancePhase` only moves the clock; SCC, mastitis, treatments, `milkHoldUntilTick`, lactation and breeding carry (Gate 5). A calving resets the lactation baseline but not treatments/holds.

## Explicit non-re-probed statements

- No `farmbench run`, dispatcher probe, test, lint, typecheck, `lat check` or provider was executed.
- Yield, SCC multipliers and milk economics are source arithmetic only, not runtime-confirmed.
- The economic verdict is **not verifiable** without an authorized fixed-seed run.

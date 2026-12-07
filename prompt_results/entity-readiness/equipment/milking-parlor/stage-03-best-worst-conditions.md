# Stage 3 - Best and worst conditions

## Stage question

Are the best conditions a clean, dry, level parlour floor, healthy cows and a working cooler, and the worst mud/ice, dirty or injured cows, a broken vacuum and heat/cold stress; does `weatherWearMultiplier` apply mud x2.5, frozen x1.6 and forced x1.5 when milking is forced; and can the agent see herd health, weather and parlour state before committing?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Partial | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Not verified | no runtime probe |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|-------|--------------------------|----------------|---------|
| Weather wear multipliers | `src/farmbench/engine/machinery.ts:193-216` | source-verified | Confirmed |
| Milking weather context (temperature, freezing, force) | `registry-livestock.ts:1470-1490` | source-verified | Confirmed |
| Cold wear factor 4 | `machinery.ts:181`; `registry-livestock.ts:1830-1840` | source-verified | Confirmed |
| Parlor condition slows milk | `src/farmbench/engine/livestock-tick-helpers.ts:536-538` (`machineWorkRateFactor(parlorCondition)`) | source-verified | Confirmed |
| Tank temperature gate | `src/farmbench/engine/dairy-operations.ts#milkAndBlock` (TEMPERATURE) | source-verified | Confirmed |
| Herd health/SCC visible before collect | `tools/registry/animal-care.ts:2299-2320` | source-verified | Confirmed |
| No icy-approach refusal | milking does not gate on frozen ground | source-verified | **MP-M2** |

## Full trace

1. **Public tool** - `manage_livestock action:collect`.
2. **Schema** - `animalIds`, `workerId`, `force`, `tankTempC`.
3. **Handler** - `collectLivestock`.
4. **Engine mutation** - wear with weather, milk/SCC.
5. **Scheduler/Night** - livestock tick.
6. **Observation** - herd status and block reasons.
7. **Ledger/NAV** - milk lot, wages.
8. **Invariants** - condition bounded.

## Source-verified specifics and gaps

- Mud/frozen/forced multipliers do apply to parlor wear, and a cold parlor loses condition faster.
- **MP-M2**: the agent can be blocked by cow withdrawal, SCC or tank temperature, but not by ice at the entrance or frozen water lines. `force` only affects wear.

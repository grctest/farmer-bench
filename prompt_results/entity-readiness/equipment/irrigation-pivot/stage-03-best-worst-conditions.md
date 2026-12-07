# Stage 3 - Best and worst field conditions

## Stage question

Is the best case a field near field capacity with an ET deficit worth closing and the worst a saturated/waterlogged field or frozen conditions; does `applyMachineWear` use the published formula with cold-season wear factor; do `machineGrounded`/`GROUNDED_CONDITION` stop operation; and is pump fuel debited through `machineFuelBurnL`?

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
| Wear = min(5, hours x factor x 0.1 x weather) | `src/farmbench/engine/machinery.ts:276-306` | source-verified | Confirmed |
| Mud x2.5, frozen x1.6, forced x1.5 | `src/farmbench/engine/machinery.ts:193-216` (`MUD_WEAR_MULTIPLIER`, `FROZEN_WEAR_MULTIPLIER`, `FORCED_WORK_WEAR_MULTIPLIER`) | source-verified | Confirmed |
| Cold wear multiplier 4 vs warm 0.5 | `machinery.ts:181` (`COLD_WEAR_MULTIPLIER = 4`); call sites use 0.5 warm | source-verified | Confirmed |
| Grounded below 40 | `machinery.ts:636` (`GROUNDED_CONDITION`), `#machineGrounded` | source-verified | Confirmed |
| Fuel burn uses catalog rate | `machinery.ts#machineFuelBurnL`; pivot rate 12 L/h in `equipment.json` | source-verified | Confirmed |
| Fuel drawn against a 5 L reserve | `machinery.ts:1399-1419` (`fuelBurnAgainstReserve`) | source-verified | Confirmed |
| Saturated soil refused | `src/farmbench/engine/water-rights.ts:690-700` (`SOIL_SATURATED`) | source-verified | Confirmed |
| Frozen/ice conditions | `isFreezingSeason` (`machinery.ts:1426-1431`); weather wear | source-verified | Confirmed |

## Full trace

1. **Public tool** - `irrigate_field` with a bound pivot.
2. **Schema** - `mm`, `fieldId`, `machineId`.
3. **Handler** - order creation plus feasibility.
4. **Engine mutation** - wear and fuel at Night on the operating order (`machinery-system.ts:380-530`).
5. **Scheduler/Night** - operating-order hours drive wear/fuel/breakdown.
6. **Observation** - status shows condition, fuel, in-regime flags.
7. **Ledger/NAV** - diesel posting from `fuelConsumptionPosting`.
8. **Invariants** - condition 0-100, fuel >= 0.

## Source-verified specifics and gaps

- The wear formula matches the prompt except for an additional loader-overload factor that is zero for the pivot.
- `COLD_WEAR_MULTIPLIER` is 4, not 2; the prompt's "cold-season wearFactor 2 versus warm 0.5" reflects an older value. The call sites use the exported constant, so cold wear is heavier than the prompt states.
- Saturated soil is refused before any water or permit accounting.

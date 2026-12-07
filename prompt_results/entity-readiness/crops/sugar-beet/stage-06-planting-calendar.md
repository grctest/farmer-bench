# Stage 06 - Planting calendar: right, too early, too late (sugar beet)

**Stage question:** Does the Mar 25-Apr 30 window, Apr 1-20 optimum, 4 C soil gate, day-130 final planting deadline and 0.7 void factor bind, and does a replant produce a new stand rather than a notice?

**Evidence class:** source-verified. Runtime: not re-probed.

## Seven gate verdicts

| Gate | Verdict | Evidence class | Note |
|---|---|---|---|
| Exposed | Pass | source-verified | `plant_field`. |
| Reachable | Pass | source-verified | Seed + delivery + trafficable field. |
| Executed | Pass | source-verified | Planting completion applies stand. |
| Effective | Pass | source-verified | Date/gate/insurance enter fitness. |
| Observable & recoverable | Pass | source-verified | Cold-seedbed and late warnings; replant trigger. |
| Settled & durable | Pass | source-verified | Fitness persists. |
| Repeatable & economical | Partial | source-verified | No executed season. |

## Evidence matrix

- Window/optimum: `sugar_beet.json:12-34`; calibrated `timing-curves.ts:405-418` (DOY 91-110).
- Slopes: `timing-curves.ts:109-117` early 0.002, late 0.008/day.
- 4 C gate: `timing-curves.ts#soilTemperatureGate`, consumed `crop-zones.ts:362` and `crop-completion.ts` via `minSoilTempC`.
- Date factor: `#plantingDateYieldFactor`, `#calibratedPlantingYieldFactor` (`crop-completion.ts:826-831`).
- Final coverage/void: `#finalPlantingCoverage`, `FINAL_PLANTING_VOID_FACTOR` (`timing-curves.ts:1034`), applied `crop-completion.ts:838-843`.
- Day 130: `timing-curves.ts:964`.
- Replant trigger: `timing-curves.ts:575-583` (23,000 threshold / 35,750 target, day 125).

## End-to-end trace

1. **Tool** - `plant_field`.
2. **Schema** - date/seed/field/machine.
3. **Handler** - `createPlantingWorkOrder`; activation binds.
4. **Engine mutation** - `crop-completion.ts#applyPlantCompletion`.
5. **Scheduler/Night** - agronomy settlement; crust alert.
6. **Observation** - warnings and replant recommendation.
7. **Ledger/NAV** - seed/labour/machine.
8. **Invariants** - stand/seed-lot consumption.

## Source-verified specifics

- Sugar beet's late slope exceeds its early slope, matching the prompt's steeper late loss.
- The day-125 replant deadline is deliberately inside the day-130 final planting deadline so a crust-killed stand can rebound (comment at `timing-curves.ts:575-583`).
- Public planting tools derive coverage from state; the internal override cannot be forged by a caller.

## Gaps

- No probe of the 4 C gate or the day-130 void.
- Insurance prevented-planting path not executed.

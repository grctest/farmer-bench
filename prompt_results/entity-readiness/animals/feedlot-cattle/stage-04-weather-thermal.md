# Stage 4 - Weather and thermal conditions: good and bad

**Verdict: Partially functional** (source-verified; not runtime-probed).

| Gate | Evidence | Class |
|---|---|---|
| Heat intake | `heatIntakeFactor` -> `heatFactorForHerd` -> live in `src/farmbench/engine/livestock-tick.ts` | source-verified |
| Heat -> gain | `#finalizeHerdTick` gain from consumed feed, so lower intake lowers gain and final carcass weight | source-verified |
| Recovery share | `SPECIES_HEAT_RECOVERY_SHARE.feedlot = 0.4` | source-verified |
| Forewarning | `buildObservation`/`observe-alerts.ts` weather readouts | source-verified |
| Mud/cold pen | no dedicated mud/cold-pen penalty authority found; `COLD_WEAR_MULTIPLIER` is machinery-only (`src/farmbench/engine/machinery.ts`) | source-verified absence |

## Findings

### FF-F03 - No mud/cold-pen penalty authority (Medium)

The prompt records this as open and source agrees: the only temperature levers are the heat-intake curve (hot side), shelter relief and machinery cold wear. A wet, cold pen has no livestock-specific maintenance-energy penalty.

- Fix: add a `penCondition`/mud factor to `heatFactorForHerd` or to maintenance needs in `livestock-tick-helpers.ts`, sourced from persisted paddock/pen state (not a caller argument).
- Positive regression: wet pen at 0C -> higher maintenance need/lower gain than a dry pen at equal feed.
- Negative regression: dry moderate pen unchanged.

# Stage 7 - Daily chores: best and worst

**Verdict: Fully functional** (source-verified; not runtime-probed).

| Gate | Evidence | Class |
|---|---|---|
| Bound chores | `manage_bees` feed/water/treat/move/split/requeen/harvest actions in `registry-livestock-bees.ts` and `-actions.ts` | source-verified |
| Capacity | per-phase `choreCount` capped by `APIARY_CHORE_PHASE_CAP = 8` (`src/farmbench/engine/apiary-gates.ts`), with `choreCapacityBound` recorded | source-verified |
| Wage once | direct-charge chore actions charge labour on the call and stamp the phase | source-verified |
| Recovery | a blocked chore returns a code and leaves state (no partial charge) | source-verified |

## Findings

### HB-F01 - Eight chores per phase for up to thirty colonies (Low)

The apiary chore cap (8) is much smaller than the colony cap (30). Watering/feeding per colony in one phase can hit the cap, and the rejection is a capacity bound rather than a queued order. This looks deliberate (labour capacity), but it is not documented as a per-colony scaling rule.

- Fix: document the capacity rule, or scale the cap with hired labour capacity.
- Positive regression: 9th chore in one phase returns `choreCapacityBound` with the cap.
- Negative regression: 8 chores succeed and the 9th succeeds next phase.

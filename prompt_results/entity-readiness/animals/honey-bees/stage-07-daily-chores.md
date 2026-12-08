# Stage 7 - Daily chores: best and worst

**Verdict: Fully functional** (source-verified; not runtime-probed).

| Gate | Evidence | Class |
|---|---|---|
| Bound chores | `manage_bees` feed/water/treat/move/split/requeen/harvest actions in `registry-livestock-bees.ts` and `-actions.ts` | source-verified |
| Capacity | per-colony `choreCount` soft-capped at `APIARY_CHORE_PHASE_CAP = 8` (`src/farmbench/engine/apiary-gates.ts`), with `choreCapacityBound` recorded and once-per-phase overtime charged past the cap | source-verified |
| Wage once | direct-charge chore actions charge labour on the call and stamp the phase; overtime is once-keyed per colony per phase (`apiaryChoreOvertimeOnceKey`) | source-verified |
| Recovery | a blocked chore returns a code and leaves state (no partial charge) | source-verified |

## Findings

### HB-F01 (Low, corrected) - Eight chores per phase per colony

The apiary chore cap (8) is much smaller than the apiary-wide colony cap (30), but the two are different scopes: `choreCount` is stored per colony. It is also a **soft** cap - the 9th chore succeeds, charges a 0.5-hour overtime entry once per colony per phase and posts a `CHORE_CAP_EXCEEDED` notice (`src/farmbench/tools/livestock/registry-livestock-bees.ts:63-166`). It is not a rejection or a queued order. The genuine defects are that the rule is not documented in the guide and that the overtime is charged once per phase regardless of how many chores exceed the cap.

- Fix: document the per-colony capacity rule in the apiary guide, and scale overtime hours with the number of excess chores (or reject with a specific code).
- Positive regression: the 10th chore in one phase posts a second overtime charge or a specific rejection.
- Negative regression: 8 chores in a phase pay no overtime; another colony is unaffected.

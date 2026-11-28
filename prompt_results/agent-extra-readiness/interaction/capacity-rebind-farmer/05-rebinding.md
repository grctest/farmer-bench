# Stage 5 — Rebinding

Does the same fixed-seed phase expand its dispatch slots after a purchase rather than using a session-start snapshot?

## Intent (docs)

`lat.md/scheduler.md#...`: resources and `phaseCapacity` are derived once per tick so capacity snapshot, reserve hold and dispatch agree.

## Source-verified

- `runScheduler` re-derives resources each call (`scheduler/index.ts:620,1854`) and `dispatcher.ts:392,1421` recomputes on observation and dispatch. No session-start frozen capacity remains. **[source-verified]**
- `DEFAULT_CAPACITY_RESOURCES` is passed as `base`, but `machines` now comes from `state.machinery.machines.length > 0 ? serviceable.length : base.machines` (`capacity.ts:231-232`). **[source-verified] [committed-artifact d65e9624]**

## Verdict

**Works for machines/crew/trucks.** Two multipliers still honor caller-supplied base values over live state (F2); see stage 6.

# Stage 8 — Evidence and settlement

Closed `q_day` reaches crop valuation in source; the agent cannot see the close in its tool payload, and the full NAV chain was not runtime-probed. `[SOURCE][RUNTIME]`

## Verified

- Live kernel write, product contract, zero-GDD fallback, clean-up (stages 3–6).
- `qDayRollup` neutral-empty behavior and `gridQualityFactorFor` seam (`grid-tick.ts:189-202`). `[RUNTIME]`
- `bun run farmbench smoke --seed 1` advanced 4 phases; `bun test tests/unit/engine/grid-tick-wiring.test.ts` passed 17/17. `[RUNTIME]`

## Open

- `get_grid_status` has no `lastNightClosed`, `qDayByZone`, or q-day checksum (F1).
- Prompt citation for the tool is stale (F2).
- `qDayForCell` doc framing (F3), full-season NAV probe (F4), indirect scoring link doc (F5).

## Fix order

F1 (tool telemetry) → F2 (prompt citation) → F3 (doc label) → F4 (season probe) → F5 (doc link). See [findings-and-fixes.md](findings-and-fixes.md).

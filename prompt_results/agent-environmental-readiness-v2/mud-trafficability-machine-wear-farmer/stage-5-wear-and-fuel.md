# Stage 5 — Wear and fuel (`applyMachineWear`, `machineFuelBurnL`)

Muddy or frozen work must add real wear and fuel burn.

## Evidence matrix

| Check | Result | Evidence |
|---|---|---|
| Weather wear multiplier | Mud `2.5`, frozen `1.6`, forced extra `1.5` | `src/farmbench/engine/machinery.ts:172-189,193-216` |
| Cold-season factor | `COLD_WEAR_MULTIPLIER = 4` vs `0.5` warm | `src/farmbench/engine/machinery.ts:181`; `src/farmbench/engine/machinery-system.ts:449-451` |
| Terrain fuel uplift | Mud `0.15`, frozen `0.05`, forced `0.10` | `src/farmbench/engine/machinery.ts:182-189,219-238` |
| Fuel burn helper | `machineFuelBurnL(hours, rate, calibration, terrain, quality)` | `src/farmbench/engine/machinery.ts:1458-1489` |
| Wiring | `workWeatherContext` -> weather; terrain uplift added to fuel | `src/farmbench/engine/machinery-system.ts:363-419` |
| Wear call | `applyMachineWear(machine, { hours, wearFactor, weather })` | `src/farmbench/engine/machinery-system.ts:499,521` |
| Persisted mud markers | `mudWorkHours`, `weatherWearDeltaPct` | `src/farmbench/engine/machinery.ts:297-304` |
| Evidence class | source-verified | |

## Per-stage trace

- **Tool/schema:** no direct tool; exposed through machine condition and status.
- **Registration/availability:** machinery system always present.
- **Handler:** pure multipliers.
- **Engine mutation:** condition, engine hours, resale.
- **Scheduler/Night caller:** machinery Night pass.
- **Persisted state/invariants:** condition bounded and capped per pass (`machinery.ts:287-290`).
- **Observation/alert:** mud hours and wear delta in status.
- **Ledger/NAV:** resale recomputation; fuel expense posted by the order path.
- **Source symbol file:line:** `src/farmbench/engine/machinery.ts:193-238,276-306`.
- **Evidence class:** source-verified.

## Verdict

**Functional.** There is a genuine weather-driven wear and fuel term, and it compounds with the cold-season factor. `machineFuelBurnL` itself has no weather parameter; callers must pass the terrain uplift, which the machinery and TMR paths do (F7).

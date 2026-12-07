# Stage 2 — Flood trigger (`CALIBRATED_EXTREMES`, `EVENT_MAGNITUDES`)

Floodwater must actually rise with weather.

## Evidence matrix

| Check | Result | Evidence |
|---|---|---|
| Flood catalog event | `annual_probability 0.08`, `duration_ticks 12`, severity high | `src/farmbench/catalog/data/events/events.json:49-57` |
| Event magnitude band | `flood: { low: 0.65, high: 1.25 }` | `src/farmbench/engine/events-breadth.ts:26` |
| Magnitude resolver | Interpolates by raw severity | `src/farmbench/engine/events-breadth.ts:56-70` |
| `major_flood` extreme | Declared metadata, **no `liveTrigger`** | `src/farmbench/engine/calibrated-weather.ts:332-341` |
| Extreme basis | `liveTriggerKind: 'unmodelled'` when absent | `src/farmbench/engine/calibrated-weather.ts:412-426` |
| Flood helpers | Trafficability days / duration from metadata | `src/farmbench/engine/calibrated-weather.ts:473-482` |
| Evidence class | source-verified | |

## Per-stage trace

- **Tool/schema:** `get_extreme_outlook`, climate observation.
- **Registration/availability:** the flood event is part of the catalog; the extreme is metadata.
- **Handler:** the event system draws catalog events by year.
- **Engine mutation:** active `EventState` for 12 ticks.
- **Scheduler/Night caller:** `createEventSystem` on Night.
- **Persisted state/invariants:** `state.events`.
- **Observation/alert:** `EVENT_FLOOD` notice; climate regime readout.
- **Ledger/NAV:** event expense and downstream damage.
- **Source symbol file:line:** `src/farmbench/engine/events-breadth.ts:26`.
- **Evidence class:** source-verified.

## Verdict

**Functional.** A flood can occur with an 8%/year catalog probability and a real 12-tick duration. The
`major_flood` calibrated extreme is declared-only (`unmodelled`), so the extreme outlook does not by itself drive
flooding; the catalog event does (F4).

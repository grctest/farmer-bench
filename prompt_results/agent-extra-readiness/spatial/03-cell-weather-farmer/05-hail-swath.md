# Stage 5 — Hail swath

## Question

Drive `hailSwathForDay`; is the seeded swath a contiguous band that actually reaches physical quality?

## Intended contract (docs)

`lat.md/weather.md#Field weather` describes hail swaths with drift exposure and per-cell inputs. `src/farmbench/engine/spatial/weather-field.ts:58-88` documents a once-per-field/day seeded hail draw (salt 40) and a seeded cross-field band so neighbouring cells correlate spatially. `src/farmbench/engine/spatial/grid-tick.ts:22-25` says the cell-scoped debit mirrors the legacy `1 - 0.5*hail` factor.

## What works

- `src/farmbench/engine/spatial/weather-field.ts#hailSwathForDay:64-88` produces `centreU`, `halfWidthU`, `peak`, `active` from salts 40–43; probe `s03-cell-symbols.ts` at seed 1, field `F-PROBE`, day 100, probability 1 → `{"centreU":0.41094,"halfWidthU":0.05936,"peak":0.88638,"active":true}`.
- The band is contiguous: on a 1 m grid the nonzero `hailSwath01` columns were `35..46` (`contiguous? true`), with a smooth rise (`0.029, 0.18, 0.331`) to peak `0.839` — not speckled cells.
- `src/farmbench/engine/spatial/grid-tick.ts#updateDirtyChunks:409-414` calls the helper inline and `:429` passes the swath to `cellDelta`, whose hail falloff is at `:113-119`; the resulting `delta.hailSwath01` is applied to physical quality at `:502`. Probe `s03-lod-hail.ts`: an active `hail` event reduced the live physical accumulator from `161800` to `160312.753`; `s03-cell-symbols.ts` mapped peak cell `hailSwath01 0.839` → `physicalQuality 0.581` → `qDay 0.9471`.

## What is broken or missing for an AI agent

- **The seeded hail-day draw is bypassed.** The only production caller passes `input.hailActive ? 1 : 0` as `hailProbability` (`grid-tick.ts:409-414`), with `hailActive` from `isEventActive(state.events, 'hail', ticks)` at `:776`/`:798`. Salt 40's roll never decides activation; the helper's documented per-field/day probability is inert (finding F7).
- **Two independent hail authorities exist.** The field-level path in `src/farmbench/engine/agronomy.ts:892-926` uses `src/farmbench/engine/weather.ts#hailSwathIntensity:1129` and `#hailDamageForField:1170` to debit crop physical quality, while the grid path uses `hailSwathForDay`. The probe confirmed grid physical debit but no crop effect, because Night close is skipped (F1) and `field.qDay` has no consumer (F4).
- An agent cannot read a swath or a hail-debited quality channel from any tool (`s03-season.ts`: no `qDay`/`drift` keys in `get_grid_status`/observation).

## Fix

1. Either derive a real `hailProbability` from event severity/weather and let the seeded roll gate the swath, or make `active` an explicit caller argument and remove salt 40; record which system owns hail occurrence in `lat.md/weather.md#Field weather`.
2. Unify the grid and field hail paths so one seeded swath feeds both crop settlement and grid physical quality.
3. Expose a bounded hail/physical-quality readout through `get_grid_status` (F5).

## Evidence citations

`src/farmbench/engine/spatial/weather-field.ts#hailSwathForDay:64`, `:74-87`; `src/farmbench/engine/spatial/grid-tick.ts:409-414`, `:429`, `:502`, `:776`, `:798`; `src/farmbench/engine/agronomy.ts:892-926`; `src/farmbench/engine/weather.ts#hailSwathIntensity:1129`, `#hailDamageForField:1170`; probes `s03-cell-symbols.ts`, `s03-lod-hail.ts`. Findings F1/F4/F7 in [findings-and-fixes.md](findings-and-fixes.md).

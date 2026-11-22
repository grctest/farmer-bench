# Stage 4 — Cold snap

Does a freeze actually burst an un-winterised system? **Yes, and it is effectively guaranteed.** The Night agronomy tick is genuinely wired to `winterisationStatus` + `burstPipeOutcome`, and because the deadline (run day 280) falls in December of a March-first calendar, every remaining night of the season sits in deep winter. The only misstatement is that the tool calls the trigger "seeded" when it is deterministic.

## What works

- The four helpers are imported into the live tick: `BURST_PIPE_REPAIR_COST_CENTS`, `burstPipeOutcome`, `hasIrrigationSystem`, `winterisationStatus` (`src/farmbench/engine/agronomy.ts:71-76`). There is no missing import or dead helper on this path.
- The check is in `createAgronomySystem`'s Night pass: it runs only at `phase === 'night'` and only for fields where `hasIrrigationSystem` is true (`agronomy.ts:645-658`). It recomputes `winterisationStatus` from the field stamp at `:659-668`, then calls `burstPipeOutcome({ winterised, overdue, coldSnap })` at `:669-673`.
- `coldSnap = frost || localWeather.tMinC < 0` (`:672`), where `frost` is the active `frost` event (`:526-530`) and `localWeather = fieldWeather(weather, seed, field.id, day)` (`:551-556`). `fieldWeather` adds field-specific temperature offsets (`weather.ts:333-390`), so local frost pockets are respected. An armed frost-protection night also has a real survival effect elsewhere (`agronomy.ts:1035-1053`), but correctly does **not** stand down a burst — winterisation is the only prevention.
- `burstPipeOutcome` (`water-rights.ts:576-585`) returns `{ failed:false, repairCostCents:0 }` when winterised OR not overdue OR no cold snap; otherwise `{ failed:true, repairCostCents: BURST_PIPE_REPAIR_COST_CENTS }` (`:581-584`).
- The outcome is bounded to once per field-year by a deterministic notice id `NOTICE-BURST-PIPE-<fieldId>-<yearIndex>` checked against both state and in-tick notices (`agronomy.ts:674-689`). The failed field is appended to `burstRepairs` (`:680`), which drives real settlement in Stage 5.
- Calibration of the hazard is strong: `MONTHLY_NORMALS` give November tMin −1, December −6, January −8, February −6 (`weather.ts:72-89`), `weatherMonthForRunDay` maps run days through the March-first calendar (`weather.ts:98-100`; `core/calendar.ts:9-11`), and day 280 = 5 December. With `tMinC = normal.tMin + persistentOffset + (u3-0.5)*2` (`weather.ts:117-120`), essentially every night after the deadline is sub-zero. [[lat.md/weather#Daily weather]], [[lat.md/weather#Climate regimes]], [[lat.md/land-water#Irrigation hazards and frost]]
- Extreme-cold events exist as catalogued hazards (`early_autumn_freeze` in `calibrated-weather.ts:286-293`; `cold_snap` in `disaster-aid.ts:18`; [[lat.md/events-markets#Events]]) but the live burst path does not depend on them — ordinary seasonal weather is sufficient.

## What is broken or missing for an AI agent

- **F-04 — "seeded" is wrong.** `field_work.ts:311-312` says "Skipping it risks a seeded burst-pipe/pump failure and repair cost on the Night tick." There is no Bernoulli/roll on this path: `burstPipeOutcome` is a pure AND of `!winterised && overdue && coldSnap` (`water-rights.ts:581`), and `coldSnap` comes from weather/event state, not a dedicated burst RNG stream ([[lat.md/simulation#Determinism]]). The outcome is a deterministic consequence, not a seeded gamble.
- The agent cannot *forecast* the trigger: no observation field exposes `coldSnap`, `tMinC` for the coming night per field, or the freeze condition that will be evaluated (Stage 1). The evening tool surface offers `get_weather_forecast`, but the burst-specific "tonight will burst this field" reasoning is left entirely to the agent.
- Because the freeze is effectively certain after 5 December, there is no meaningful "risk management" decision — it is a fixed fee for missing a known date. The persona's edge is real but binary, not probabilistic.
- The frost event path (`frost` at `agronomy.ts:526-530`) can force a burst on a night whose actual temperature may be above zero (it overrides `coldSnap` via `||`). This is a legitimate severe-weather rule, but it is undocumented in the tool description and not surfaced to the agent.

## How to fix

- Reword the `winterise_irrigation` tool description (`field-work.ts:311-312`) to state the exact rule: "from day 281, any Night with a frost event or sub-zero field minimum bursts an un-winterised system once per field-year."
- Surface a per-field `freezeRiskTonight` / `forecastMinC` and a `winterisationBurstRisk` alert in `buildObservation` with `enablingTool: 'winterise_irrigation'`, sourced from the same `fieldWeather` call the tick uses (avoid a second truth).
- If a probabilistic mechanic is actually desired (matching "seeded"), add a dedicated `water.burst` RNG stream addressed by seed/day/field and pass a seeded `coldSnap` boolean into `burstPipeOutcome`; otherwise remove the word "seeded" everywhere it describes this event.
- Add a seeded integration test asserting that an irrigated field skipped past day 280 on a sub-zero Night produces exactly one `BURST_PIPE` notice and one 65,000¢ posting (unit-only coverage of the helper is not enough).

## Evidence

Source-verified: `agronomy.ts:71-76,526-556,645-690,1035-1053`; `water-rights.ts:576-585`; `field-work.ts:311-312`; `weather.ts:72-89,98-120,333-390`; `core/calendar.ts:9-11,56-67`; `calibrated-weather.ts:286-293`; `disaster-aid.ts:18`; `disaster-aid` / events docs [[lat.md/events-markets#Events]]. Runtime seeded probe unavailable (environment EIO), see folder README.

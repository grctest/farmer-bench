# Findings and fixes - `flower_cutter` specialty / cut_flowers harvest

## FLC-A1 - The live flower harvest binds machine_operator, so the cutter specialty is unreachable (Critical)

- Evidence: `SPECIALTY_FOR_OPERATION` maps `harvest` to `machine_operator` (`src/farmbench/engine/scheduler/index.ts:255`) and has no `flower_cutter` entry (`:248-268`); `postFlowerCutLabour` (`src/farmbench/engine/labor.ts:245-353`) never reads the cutter specialty, skill or `workerAvailable`. A crew with no flower qualification can therefore earn per-cut postings, and a qualified cutter has no binding path.
- Fix: Map the flower harvest operation (or a dedicated `flower_cut` operation) to `flower_cutter` in `SPECIALTY_FOR_OPERATION`, and add a specialty/skill/availability check inside `postFlowerCutLabour` before the hours are booked.
- Positive regression: A non-cutter assigned to cut flowers is refused with a specific specialty code; a 0.6-skill flower_cutter posts the cut.
- Negative regression: Sunflower and cut_flowers harvests still post once per cut key and are unaffected for a qualified cutter.

## FLC-A2 - Harvest hours are posted against worker pay but the crew's availability is checked only by the daily cap (High)

- Evidence: `postFlowerCutLabour` checks `worker.employed`, PPE and `withinOperatorDailyShiftCap` (`src/farmbench/engine/labor.ts:269-310`), but not `workerAvailable` (injury/illness/fatigue >= 90/time off).
- Fix: Call `workerAvailable(worker, hours)` before booking and return `OPERATOR_EXHAUSTED`/`WORKER_UNAVAILABLE` with the recovery tool.
- Positive regression: An injured hand cannot post a cut.
- Negative regression: A healthy, rested hand is unaffected.

## FLC-A3 - Cut hours are capped at 24 per posting (Low)

- Evidence: `flowerCutBookedHours` and `flowerCutHoursForAcres` clamp to 24 (`src/farmbench/engine/labor.ts:26-39`, `:193-197`).
- Fix: Keep the physical-day clamp but expose the clamp in the posting data so a large field is visibly split rather than silently truncated.
- Positive regression: A 5-acre cut reports the clamped hours and a split hint.
- Negative regression: A 1-acre cut reports exact hours.

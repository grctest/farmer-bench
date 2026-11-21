# Stage 4 - Rinsate

## Intended behavior

After a load change or cleanout the agent disposes of rinsate through a legal paid path or a cheaper illegal path with a seeded detection roll and a fine. `lat.md/compliance-trade#Sprayer hygiene and changeover` states `disposeRinsate` "offers a legal paid path and a cheaper illegal path with a seeded detection roll."

## What works now (probe/code verified on seed 1)

- `manage_sprayer {action:'rinsate', machineId, legal}` is live and mutates cash and records. Probe P1/P1b: legal disposal on seed 1 day 1 returned `OK, costCents:1500` and cash fell exactly 1500c; illegal disposal returned `OK, costCents:0` with a `detected:false` record on that seed/day.
- The economics constants are real: `RINSATE_DISPOSAL_COST_CENTS = 1500`, `ILLEGAL_RINSATE_FINE_CENTS = 25000`, `RINSATE_DETECTION_PROBABILITY = 0.25` (`src/farmbench/engine/sprayer-hygiene.ts:39-41`). Expected illegal cost (0.25 x 25,000 = 6,250c) exceeds legal cost, so the legal path is economically dominant - the intended punishment.
- Detection is deterministic by seed/day (`bernoulli(0.25, seed, 'spray.hygiene', clock.day, 'rinsate', 0)`, `:337-346`), so replays are identical; an engine-level scan showed different detected days for seeds `1` and `farmbench`.
- Records are bounded (`MAX_RINSATE_RECORDS = 12`, `:31`) and a full ring returns `RECORD_CAP_EXCEEDED` (`:334-336`); an unregistered machine returns `NOT_FOUND` (`:331-333`). Cost+fine is checked against cash (`:349-351`) and posted through the shared `pay` helper to `crop_protection`/cash (`:363-368`, `:141-165`).
- `manage_sprayer status` exposes `rinsateRecords` count (`src/farmbench/tools/registry/sprayer-hygiene.ts:145`).

## What is broken or missing now

- No independent detection/notice path outside the tool: the fine is posted at disposal time, but a later compliance inspection does not re-evaluate undetected illegal rinsate (there is no rinse inspection audit). The 75% of illegal disposals that escape detection on a given seed/day are permanently clean in the ledger; the risk is a one-shot roll, not accumulating evidence.
- Detection is keyed by `clock.day` only, not by disposal event, so every illegal disposal on the same day shares the same roll. On a detected day the whole day's illegal load is fined; on a clean day none is. This is acceptable seeded determinism but weak as a deterrent and not documented to the agent.
- F-08: `rinsate` before any `register` returns `NOT_FOUND` with no enabling hint (stage 2).

## Exact fixes

1. Give each rinsate disposal a unique roll index (the record count) instead of the constant `0` in `bernoulli(...)` (`src/farmbench/engine/sprayer-hygiene.ts:337-346`) so repeated illegal disposals draw independent detection outcomes and expected cost scales with volume.
2. Record undetected illegal disposals as `inspected:false` compliance violations via `recordViolation` so the Night inspection lottery (`src/farmbench/engine/finance/compliance-night.ts`) can later surface a delayed fine; this makes detection risk persistent rather than one-shot.
3. Include the legal/illegal cost and the detection probability in the `rinsate` tool response and in `get_observation` alerts so the agent can price the choice before committing (currently only the realized `costCents` is returned).

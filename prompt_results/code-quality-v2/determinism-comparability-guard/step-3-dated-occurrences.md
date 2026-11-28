# Step 3 — Dated occurrences

Two runs with seed `'1'` produced identical dated state hashes across every sampled row (0 mismatches). The comparison table below is the runtime evidence.

## Dated-occurrence comparison table (runtime-probed)

Both runs were driven with `--seed 1` (equivalent fixed seed) and advanced through the first 12 phases; each row is `stateHash` at the labelled clock coordinate.

| Clock coordinate | Run A `stateHash` (first 12 chars) | Run B (first 12 chars) | Match |
|---|---|---|---|
| initial | `09ca647bb41f` | `09ca647bb41f` | SAME |
| 0-1-afternoon | `b136acec276b` | `b136acec276b` | SAME |
| 0-1-evening | `15f4ddb4f702` | `15f4ddb4f702` | SAME |
| 0-1-night | `29b95be010b7` | `29b95be010b7` | SAME |
| 0-2-morning | `76e98f0c7d94` | `76e98f0c7d94` | SAME |
| 0-2-afternoon | `cffc9685caf9` | `cffc9685caf9` | SAME |
| 0-2-evening | `559106778e72` | `559106778e72` | SAME |
| 0-2-night | `21dfe09d8356` | `21dfe09d8356` | SAME |
| 0-3-morning | `abcb6adcd7b0` | `abcb6adcd7b0` | SAME |
| 0-3-afternoon | `1478a3032839` | `1478a3032839` | SAME |
| 0-3-evening | `cc841e669a18` | `cc841e669a18` | SAME |
| 0-3-night | `cf5afafe8d4d` | `cf5afafe8d4d` | SAME |
| 0-4-morning | `231c07c941a9` | `231c07c941a9` | SAME |

`DATED_OCCURRENCE_ROWS 13 MISMATCHES 0`. Weather, market participants/bids, events, pest pressure and yield noise all feed these per-phase canonical hashes; identical hashes mean identical dated values.

## Note on event sampling

A prior probe sampled only six sparse dates at `pYear = 0.999` and observed no events; that was a probe-design limitation, not a code defect (per-tick probability is ~0.0047). It is **resolved as a non-finding**: for a future explicit event-series comparison, sample all 1,460 ticks and compare the `(day, eventId)` series. Do not change a calibrated probability to make events fire.

## Proposed work

None for replay itself. Whole-run artifacts are red for separate reasons (steps 5–6).

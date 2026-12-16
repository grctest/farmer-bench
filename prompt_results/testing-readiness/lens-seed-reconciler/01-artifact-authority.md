# Artifact authority

## What was read

`docs/reference/scripted-year-baseline.json` (committed artifact), summarized here:

| Property | Value |
|---|---|
| Top-level keys | `kind, schemaVersion, driver, ruleset, days, allFields, years, seeds, attempts, scenarioSeed, mechanicScenarios, mechanicBands, lensCounterfactuals` |
| `seeds` | `["1","2","3"]` |
| Attempts (`seed`, `profitable`, `profitCents`, `navCents`) | `1`: false, -23,045,970, 12,064,668; `2`: false, -27,508,202, 7,602,436; `3`: false, -16,597,981, 18,512,657 |
| `lensCounterfactuals` | 120 entries |
| Entry keys | `lens, seed, metric, deltaCents, carefulHash, controlHash, pass` (plus `proxy` on 7) |
| Seeds used by lenses | seed `3` for all 120 |
| `metric` | nav 73, cash 47 |
| `deltaCents` | min 4,946; max 4,000,000; none <= 0 |
| `pass` | true for all 120 |
| Hash pairs | all 120 careful/control hashes differ; 62 unique pairs |
| Per-lens `profitable` flag | **does not exist** - profitability is recorded per reference attempt, not per lens |

## What this settles

- The artifact grades every lens on seed 3 even though seed 3 is not profitable.
- Every lens delta is positive, so `pass` is consistent with `deltaCents > 0`.
- The prompt's premise "each lens's recorded `profitable` flag" does not match the artifact shape; there is no such field to replay.

## Verdict

The artifact is the authority. Any prose saying a seed was profitable, or that lenses are graded only on profitable seeds, is contradicted by the `attempts` rows above.

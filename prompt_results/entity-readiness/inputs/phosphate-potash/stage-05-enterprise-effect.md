# Stage 5 — Interaction with the enterprise — `fertilizer-p2o5 / fertilizer-k2o`

P/K effects reach yield and grade from persisted soil sufficiency and burn factors; dependent reads consume field truth rather than caller labels.

## Evidence matrix

| Claim | Evidence class | Status | Source |
|---|---|---|---|
| `nutrientSufficiency` 0..1 from uptake/demand | source-verified | PASS | src/farmbench/engine/soil.ts#nutrientSufficiency:748 |
| P/K sufficiency and burn multiply crop quality | source-verified | PASS | src/farmbench/engine/crop-nutrients.ts:305-319 |
| Agronomy folds quality into cumulative quality | source-verified | PASS | src/farmbench/engine/agronomy.ts:1164, 1403 |
| Harvest settlement consumes persisted soil/uptake | source-verified | PASS | src/farmbench/engine/crop-completion.ts:1390-1425 |
| Removal capped by available pool | source-verified | PASS | src/farmbench/engine/crop-nutrients.ts:357-380 |

## Full trace

- **Public tool/action + exact schema.** No separate enterprise tool; effect reaches `get_field_status`/harvest.
- **Registration/availability.** As prior stages.
- **Handler.** Completion persists soil; no caller "applied P/K" label is trusted.
- **Engine mutation.** `crop-nutrients.ts#applyCropNutrientUptake` and `#settleCropNutrientsAtHarvest`; `agronomy.ts` quality factor.
- **Scheduler/Night caller.** `runTick:80`, `systems.ts:144`.
- **Persisted state/invariants.** `field.soil`, `stand.cumulativeQuality`, inventory lots.
- **Observation/alert.** `get_field_status` soil readouts.
- **Ledger/NAV.** Graded lots priced via `market-sale-paths.ts#settledLotPriceCents`.
- **Exact source symbols.** `soil.ts:748`; `crop-nutrients.ts:305-319`; `agronomy.ts:1164`; `crop-completion.ts:1392`.
- **Evidence class.** Source-verified.

## Gate notes

Exposed n/a. Reachable PASS. Executed PASS. Effective PASS. Observable PARTIAL. Settled/durable PASS. Repeatable PASS.

## Stage verdict

**Partially functional** — effect chain source-complete; no runtime yield delta.

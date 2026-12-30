# Stage 7 — Harvest and grade

## Scope

Verify `harvestBlock` applies the grade thresholds ≥0.85 US No. 1 / ≥0.7
US No. 2 / else sample with factors 1 / 0.85 / 0.65, mints a
`FRUIT-<fieldId>-<year>` lot, respects the age gate and does not double-harvest
a year. Check the score and `advisory` flag stored by `recordBlockYield` are
bounded to `MAX_BLOCK_YIELD_HISTORY = 4`.

**Verdict: pass (in a multi-year horizon).** Every rule is implemented and the
once-per-year guards survive block removal. In a 365-day run the age gate blocks
the path (stage 5).

## Evidence matrix

| Gate | Result | Evidence class | Evidence |
|---|---|---|---|
| Grade thresholds 0.85 / 0.7 / else sample | pass | source-verified | `perennial-blocks.ts:1016-1022` |
| Grade factors 1 / 0.85 / 0.65 | pass | source-verified | `:1022-1023` |
| Quantity uses acres, profile yield, quality factor and training factor | pass | source-verified | `:1007-1015` — `max(1, round(acres × 15_000 × qualityFactor × yieldFactor))` |
| Lot id `FRUIT-<fieldId>-<yearIndex>` and unit lb | pass | source-verified | `:999` `lotId = FRUIT-${fieldId}-${clock.yearIndex}`; `:1063-1073` lot fields (`productId`, `quantity`, `unit: 'lb'`, `valueCents`, `grade`, `fruitSaleBasis`) |
| Duplicate lot collision guard | pass | source-verified | `:1000-1002` → `DUPLICATE_LOT`; the handler maps it to `PRECONDITION_FAILED` with `reason: 'DUPLICATE_LOT'` (`registry/perennial-blocks.ts:438-445`) |
| Age gate respected | pass | source-verified | `:979-986` (stage 5) |
| Once-per-year harvest guard (survives block removal) | pass | source-verified | `:976-978` `field.lastPerennialHarvestYearIndex === clock.yearIndex` → `ALREADY_HARVESTED`; the field-level stamp is written at `:1080-1088` |
| Recorded-harvest guard | pass | source-verified | `:989-998` — a non-advisory, non-skipped entry for this year → `ALREADY_HARVESTED` |
| `MAX_BLOCK_YIELD_HISTORY = 4` | pass | source-verified | constant at `:260`; `recordBlockYield` `:679` truncates with `.slice(-MAX_BLOCK_YIELD_HISTORY)`; the bounded insertion helper also drops skipped markers first (`:891-913`) |
| Score bounded and finite | pass | source-verified | `recordBlockYield` `:652-660` — rejects non-finite/negative, then `Math.min(1, Math.round(yieldScore * 100) / 100)` |
| `advisory` flag only on advisory writes | pass | source-verified | `recordBlockYield(..., advisory = false)` `:647`; the tool `record_block_yield` always passes `true` (`registry/perennial-blocks.ts:498-503`); `harvestBlock` passes the default `false` |
| Advisory observations excluded from biennial mean | pass | source-verified | `perennialBlockFactor` filter at `:1496-1498`; duplicate-kind guard in `recordBlockYield` `:654-659` |
| Skipped-year backfill | pass | source-verified | `backfillSkippedYears` `:919-949` marks bearing years with no real record as `skipped` |
| Frost gate at harvest (engine-owned) | pass | source-verified | `registry/perennial-blocks.ts:374-399` derives forecast via `dailyWeather(seed, day)` and calls `frostHarvestGateForField(blockField, forecastMinC)` (`water-operations.ts:863`, which falls back to `field.perennialBlock.cropId`); refusal is `FROST_BEFORE_COMPLETION` with `ignoredArgs: ['override','frost_override']` |

## End-to-end trace

| Trace element | Value |
|---|---|
| Public tool / action | `harvest_perennial_block` (order 150.5) |
| Schema | Closed hand-written schema requiring `fieldId|field_id`, plus `dry_run` |
| Availability predicate | phase `M`/`A`/`E`; `perennialCapacityGate(state, 'harvest')` (3 owner hours); frost gate |
| Handler | `registry/perennial-blocks.ts:363-450` |
| Engine mutation | `harvestBlock` (`perennial-blocks.ts:961-1123`) — appends the lot, sets `lastPerennialHarvestYearIndex`, records the yield score, inserts the lot into `inventory` |
| Scheduler / Night caller | none (synchronous) |
| Persisted state | `inventory[]` lot, `fields[].lastPerennialHarvestYearIndex`, `perennialBlock.yieldHistory` (≤4), optional `backfillSkippedYears` entries |
| Observation / alert | harvest returns `lotId`, `quantityLb`, `valueCents`, `grade`, `qualityFactor`, `trainingSystemYieldFactor`, `saleRedirect: ['sell_perennial_fruit']`; `perennial:harvest` alert clears once a real entry exists for the year |
| Ledger / NAV settlement | no cash at harvest; the lot's `valueCents` becomes inventory NAV; sale cash is posted in stage 8 |
| Key symbols | `harvestBlock`, `recordBlockYield`, `MAX_BLOCK_YIELD_HISTORY`, `frostHarvestGateForField` |

## Notes

- The grade is a pure function of the persisted `qualityFactor`; no caller grade
  or moisture key exists on the schema.
- A `sample` lot is still minted (with 0.65× value) and is then rejected at every
  sale outlet (stage 8), leaving paid disposal as the exit.

## Evidence classes

- source-verified: every row above.
- runtime-probed: none.
- committed-artifact: `tests/unit/engine/perennial-blocks.test.ts`; not re-run.

# Stage 6 - Breeding and lifecycle timing (too early, too late)

**Verdict: Partially functional** (source-verified; not runtime-probed).

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Incubation | `src/farmbench/engine/poultry.ts#setIncubatorEggs`; `#advanceHatcheryNight` hatches only after 21 days; `#placeChicks` requires `rearing` + hatched | source-verified |
| Grow-out transition | `#advanceLayerProgramNight` flips broiler batches from `rearing` to `finish` at `BROILER_GROWOUT_DAYS` (63) | source-verified |
| Growth curve | `SPECIES_GROWTH_CURVES.broiler`: 0.04 -> 3.5 kg by `daysToMarket` 63, FCR 1.8, lifespan 63 (`src/farmbench/engine/livestock-growth.ts#weightAtAgeKg` reaches market weight exactly at 63 by construction) | source-verified |
| Calibrated baseline | `SPECIES_LIFECYCLE_BASELINES.broiler`: 63 d, FCR 1.8, mortality 0.0007, manure 0.03 (`src/farmbench/engine/calibrated-livestock.ts`) | source-verified |
| Age clock on placement | `#placeChicks` resets `daysSinceBirth`/`avgWeightKg` for broilers (explicit comment) | source-verified |
| Batch reuse | `#setIncubatorEggs` allows up to `MAX_POULTRY_BATCHES` (12) x 500 eggs per incubator; a second batch is possible after the first is placed | source-verified |
| Horizon | 21 + 63 = 84 days per batch; up to four batches fit a 365-day horizon | source-verified arithmetic |

## Findings

### BR-F04 - `finish` batches keep living birds and feed costs (Medium)

`#advanceLayerProgramNight` moves a broiler batch to `finish` at 63 days but leaves `birdCount` and herd head untouched: nothing auto-sells or stops feed/water need. `cullClassForHerd` marks the herd `ready` at >= 85% market weight, but an agent that ignores the alert keeps paying maintenance for finished birds with no further gain (weight caps at market weight). That matches "too-late sale wastes feed", so it is arguably intended - but there is no explicit rejection or costing note when a `finish` batch is still housed, and the batch is not marked sale-ready in the batch state.

- Fix: mark `PoultryBatchState.phase = 'finish'` with a `readyToSell` flag and surface it in `poultryNextActions`; optionally add a holding-cost notice. Keep the manual sale.
- Positive regression: after 63 days the next-actions list contains a sell/process hint with the enabling tool.
- Negative regression: a rearing batch does not advertise a sale.

### BR-F05 - Batch bird counts not reconciled with herd head (Medium, shared with LH-F10)

Mortality reduces `herd.head` but not `poultryCycle.batches[*].birdCount`, and no poultry invariant exists in `src/farmbench/engine/state/invariants-livestock.ts`.

**Enhancement pass correction:** a poultry batch invariant does exist (`invariants-livestock.ts:261-295`), and sale/depopulation paths reapportion counts via `withUpdatedBatchCounts` inside `removeHeadAndValue` (`livestock-value.ts:91-134`). The gap is the mortality path plus the missing `sum(batch.birdCount) <= herd.head` cross-check.

- Fix: decrement batch counts in the tick and add a `sum(birdCount) <= head` invariant.
- Positive regression: 5% mortality -> batch count follows.
- Negative regression: placement increments both once.

### NEW-01 - Multi-batch age conflation (Medium, enhancement pass)

`poultry.ts:687-717` sets the herd `daysSinceBirth` to the oldest placed broiler batch, so a younger concurrent batch inherits the older batch's ration phase (`livestock-husbandry.ts:329-343`) and growth reads (`livestock-tick.ts:549-553`). See `findings-and-fixes.md#NEW-01`. Fix: keep per-batch age for phase/ration checks or one herd per batch.

# Gate 1 — Triggerable and reachable

**Verdict: PARTIAL.** Every peach tool is registered and dispatchable, but the block itself cannot
be established on the canonical opening, and several consequence triggers have no live caller.

## Trace tuple

| Field | Detail |
|---|---|
| Public tool/action and schema | `establish_perennial_block` (hand-written schema: `fieldId`/`field_id`, `cropId`/`crop`/`crop_id`, `trainingSystem`/`training_system`, `dry_run`); `prune_perennial_block`, `thin_perennial_fruit` (`fieldId`, `cropLoadPct`), `harvest_perennial_block`, `record_block_yield` (`fieldId`, `yieldScore`), `remove_perennial_block` (hand-written field-id schemas); `sell_perennial_fruit` (`lotId`, generated fallback schema); read-only `get_perennial_profiles`, `get_perennial_status`. |
| Registration / availability predicate | `perennialBlockToolEntries` is spread into `TOOL_REGISTRY` (`src/farmbench/tools/registry.ts`). No entry declares an `available(state)` predicate or a prerequisite domain; phase is `M/A/E` (reads `*`). `field_work` is a `DRY_RUN_DOMAINS` member, so mutations accept `dry_run`. Required alternatives are pinned in `REQUIRED_TOOL_ARGS` (establish field/crop/training; thin field + `cropLoadPct`; prune/harvest/record/remove field). |
| Handler | `src/farmbench/tools/registry/perennial-blocks.ts#perennialBlockToolEntries` handlers. |
| Engine mutation | `establishBlock`, `pruneBlock`, `thinFruit`, `harvestBlock`, `sellPerennialFruitLot`, `recordBlockYield`, `removeBlock` in `src/farmbench/engine/perennial-blocks.ts`; `disposePerennialFruitLot` behind donation/processing/forced-sale handlers. |
| Scheduler / Night caller | No perennial-specific scheduler or Night task. The only Night writers touching a block are `src/farmbench/engine/agronomy.ts` → `winterInjuryStampedField` (frost stamp) and `src/farmbench/engine/finance/structure-wear-night.ts#structuresWearNight` (structure wear via `createFinanceSystem`). Care, harvest, sale and removal are agent-invoked only. |
| Persisted state | `FieldState.perennialBlock` (cropId, trainingSystem, establishedYearIndex/Day, cropLoadPct, yieldHistory ≤ 4, optional lastPruneYearIndex/Day, lastPruneSeasonStartYear, lastThinYearIndex/Day, frostInjuryPct, lastFrostInjuryYearIndex, diseasePressurePct, lastDiseaseYearIndex), `FieldState.lastPerennialHarvestYearIndex` / `lastPerennialRemovalYearIndex`, `structures[]` `PERENNIAL-<fieldId>`, `inventory[]` `FRUIT-<fieldId>-<year>`, ledger postings. |
| Observation / alert | `perennialBlockAlerts` merged into observations (`src/farmbench/engine/observe-views.ts`), `perennialPaybackAlerts` (`observe-alerts.ts`), block view inside field observation (`observe-alerts.ts` → `perennialBlockView`), `get_perennial_status` block rows + alert count, `get_field_status` block view + `perennialQualityFactor`. |
| Recovery action | `prune_perennial_block` (clears frost injury, restores ×0.85), `thin_perennial_fruit` (resets load), `harvest_perennial_block`, `sell_perennial_fruit`, `remove_perennial_block`. |
| Buyer / disposal gate | `sellPerennialFruitLot` (grade refusal, lien guard, instant-sale basis); `disposePerennialFruitLot` 2,500¢ behind donation, processing and forced-sale handlers. |
| Ledger / NAV settlement | `postLedgerEntry` for establishment (`equipment`/`cash`), care (`labor`/`cash`), harvest charge and salvage (`cash`/`equipment`), sale (`cash`/`crop_sales`), disposal (`losses`/`cash`). NAV reads the structure in the `structures` bucket of `computeNav`; the fruit lot is inventory NAV. |
| Exact source symbols | `PERENNIAL_PROFILES.peach`, `establishBlock`, `pruneBlock`, `thinFruit`, `harvestBlock`, `sellPerennialFruitLot`, `disposePerennialFruitLot`, `removeBlock`, `perennialBlockFactor`, `perennialBlockView`, `perennialBlockAlerts`, `frostHarvestGateForField`, `recordBlockDiseasePressure`, `recordBlockSkippedYear`. |
| Evidence class | source-verified (committed-artifact for the documented tool map). |

## Reachability analysis

1. **Establishment is capital-blocked on the canonical opening.** `establishBlock` requires
   `state.finance.cashCents >= costCents`. For `F-001` (40 acres) with `peach` and
   `open_center`, `perennialBlockValueCents` is `40 × 1,500,000 × 1 = 60,000,000¢`. The opening
   carries 10,000,000¢ cash (`STARTING_CASH_CENTS`) and a 5,000,000¢ operating line
   (`OPERATING_LINE_CENTS`), so the public call rejects with `INSUFFICIENT_FUNDS` before any state
   change. No other opening field exists (`buildStartingState` creates only `F-001`), and
   `establish_perennial_block` takes no acreage argument, so there is no smaller block to buy.
2. **Bearing is horizon-edge only.** `harvestBlock` computes `age = yearIndex - establishedYearIndex + 1`
   and rejects `NOT_BEARING` below `bearingAgeYears = 3`. A 365-day run ends at yearIndex 1 (age 2).
   A 730-day run ends at absolute day 730 = yearIndex 2 day 1 (age 3) on its final playable day, so a
   harvest is possible only there, with no following care cycle.
3. **The trigger set is incomplete.** `frostHarvestGateForField` (block-aware frost verdict for a
   pure block) has zero callers, so frost exposure at harvest is not a trigger. `recordBlockDiseasePressure`
   has zero callers, so disease pressure is never written. `recordBlockSkippedYear` has zero callers,
   so a skipped harvest is not itself a trigger.
4. **Reachable triggers (live callers):** winter cold → `winterInjuryStampedField` (agronomy Night
   slice), monthly structure wear → `structuresWearNight`, and the agent-invoked
   establish/prune/thin/harvest/sell/record/remove tools once a block exists.
5. **Helper-only, not consequences:** `FROST_INJURY_PCT_PER_DEGREE_C` is live through
   `blockWinterInjuryPctForCold`; `perennialQualityFactorForField` is a live read wrapper;
   `frostHarvestGateForField` and the disease/skip writers are helpers with no public caller.

## Gate-specific findings

- **P1 (High)** establishment unaffordable at opening.
- **P3 (High)** frost-harvest gate has no caller.
- **P4 (High)** disease-pressure writer has no caller.
- **P8 (Medium)** skipped-harvest marker has no caller.
- **P5 (High)** the sole bearing day is not disclosed (observation reachability).

# Verification — grape vineyard block

Re-derived on 2026-12-28 from the current `src/` and `lat.md/` tree. **No runtime probe was executed.** No tests, lint, typecheck, `lat check`, full checks or live providers were run.

## Sources read in this pass

- `lat.md/` — the non-test top-level Markdown tree (57 files), grep-routed to every `perennial|vineyard|grape|orchard` section (`crops.md`, `crop-operations.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, `tools.md`, `scoring.md`, `invariants.md`, `design-decisions.md`, `environmental-systems.md`, `land-water.md`, `flowers.md`, `livestock-systems.md`, `spatial-realism.md`, `web-client.md`), plus `lat.md/lat.md`.
- Root `README.md` and `CHANGELOG.md`.
- Source (full read): `src/farmbench/engine/perennial-blocks.ts` (2,009 lines), `src/farmbench/tools/registry/perennial-blocks.ts` (734 lines), `src/farmbench/catalog/schemas.ts` (CROP_IDS), `src/farmbench/engine/water-rights.ts` (frost tables), `src/farmbench/engine/water-operations.ts` (`frostHarvestGateForField`), `src/farmbench/engine/weather.ts` (`FROST_CROP_HARDINESS_C`, `frostHardinessForRunDay`, `frostHarvestGate`), `src/farmbench/engine/crop-quality.ts` (`ROTATION_PATHOGEN_HOST_GROUPS`, `rotationPathogenPressure`, `perennialBlockHealthFactor`), `src/farmbench/engine/scoring.ts` (structure NAV + refused-lot haircut), `src/farmbench/engine/food-safety.ts` (`UNSOUND_LOT_GRADES`, `lotGradeHoldQuarantineBlock`), `src/farmbench/engine/finance/structure-wear-night.ts`, `src/farmbench/engine/machinery.ts` (`applyStructureConditionWrite`), `src/farmbench/engine/agronomy.ts` (winter-injury caller), `src/farmbench/engine/state/invariants-extra.ts` (perennial-block invariant), `src/farmbench/engine/labor.ts` (owner-hour band), `src/farmbench/engine/labor-system.ts` (worked-hour reset), `src/farmbench/engine/lender.ts` (`lienSaleGuard`), `src/farmbench/engine/observe-alerts.ts` / `observe-views.ts` / `observe.ts`, and the registry callers in `structures.ts`, `field-work.ts`, `market-channels.ts`, `community.ts`, `value-added-processing.ts`, `market-sale-redirect.ts`, `machinery-repair.ts`.
- Committed tests inspected (not run): `tests/unit/final-assets-perennial.test.ts`, `tests/unit/engine/enh-slice-14.test.ts`, `tests/perennial-provisional.test.ts`.

## Anchor verification (45 prompt anchors)

All 45 `src/...#symbol` anchors cited by the prompt resolve to an existing file and symbol in the current tree; none missing.

| Group | Anchors | Result |
|---|---|---|
| Profile / identity | `PERENNIAL_PROFILES`, `PerennialCropId`, `isPerennialCropId`, `isTrainingSystem`, `TRAINING_SYSTEMS`, `TRAINING_SYSTEM_FACTORS`, `MAX_BLOCK_YIELD_HISTORY`, `CROP_IDS` | all present; `grape` absent from `CROP_IDS` |
| Establishment / NAV | `establishBlock`, `perennialBlockValueCents`, `blockStructureId`, `postLedgerEntry`, `computeNav`, `forcedLiquidationNav` | all present |
| Care | `pruneBlock`, `thinFruit`, `applyBlockWork`, `inWindow`, `perennialBlockToolEntries`, `perennialCapacityGate`, `chargePerennialHours`, `careWindowData`, `PERENNIAL_OWNER_HOURS` | all present |
| Yield / biennial | `perennialBlockFactor`, `perennialQualityFactorForField`, `recordBlockYield`, `recordBlockSkippedYear`, `harvestBlock`, `rngPhaseCoordinate`, `uniform` | all present; `recordBlockSkippedYear` has **no caller** |
| Sale / removal | `sellPerennialFruitLot`, `FRUIT_REFUSED_GRADES`, `disposePerennialFruitLot`, `FRUIT_DISPOSAL_COST_CENTS`, `removeBlock`, `lienSaleGuard`, `consumeInventoryQuantity` | all present |
| Observation / seams | `perennialBlockView`, `perennialBlockAlerts`, `buildObservation`, `FROST_CROP_HARDINESS_C`, `FROST_HARDINESS_PROVISIONAL_CROP_IDS`, `frostHarvestGateForField`, `rotationPathogenPressure`, `ROTATION_PATHOGEN_HOST_GROUPS` | all present |

## Zero-caller / partial-caller symbols (source-verified)

| Symbol | Callers in `src/` (excluding tests) | Consequence |
|---|---|---|
| `recordBlockSkippedYear` | none (definition only) | skipped-year marker is written only by `backfillSkippedYears` inside a later `harvestBlock` |
| `recordBlockDiseasePressure` | none (definition only) | block disease can only come from `establishBlock`'s successor path |
| `frostHarvestGateForField` | `harvest_perennial_block` handler (resolved since prior audit) | harvest gate is live |
| `perennialQualityFactorForField` | `observability.ts:615` (with `context?.seed`) | seed threaded (resolved since prior audit) |
| `blockStandHealth01` | internal to `perennial-blocks.ts` (factor + view) | live |
| `winterInjuryStampedField` | `agronomy.ts:1402` (Night) | live |

## Source-derived arithmetic checks

| Check | Result |
|---|---|
| `CROP_IDS` has 17 ids and no `grape` | yes (`schemas.ts:44-62`) |
| `establishBlock` cost for `grape` on `F-001` 40 ac | 88,000,000¢ (`open_center`), 80,960,000 (`spur_pruned`), 92,400,000, 103,840,000; opening cash 10,000,000 + line 5,000,000 → `INSUFFICIENT_FUNDS` |
| Prune / thin cost 40 ac | 1,120,000¢ / 1,040,000¢ |
| `perennialBlockFactor` age 3 (pruned, load 70, no noise) | `0.25 + 3/4.5 = 0.916666…` → rounded 0.917 |
| ×0.85 missed prune | 0.779 |
| × overload at 100 (max reachable 0.15) | 0.662 |
| × frost 50% → clamp | 0.331 → 0.600 |
| Payback years from the profile | `ceil(2,200,000 / 640,000) = 4` bearing years |
| structure wear | 0.5 condition per 30 days → 12/year → condition 94 (year 1), 82 (year 3); resale = condition% of basis |
| harvest quantity / value, 10 ac, factor 0.917, open_center | 73,360 lb → US No.1 → 5,868,800¢ |
| bearing year for a year-0 establish | `age = yearIndex - 0 + 1`; age 3 at `yearIndex 2` (day ≥ 731) → 1,095-day horizon, not 730 |

## Year-boundary assertions (source-derived, not runtime-probed)

- **No reset on rollover:** no path rewrites `perennialBlock`, `field.lastPerennialHarvestYearIndex`, `field.lastPerennialRemovalYearIndex`, `state.structures`, or the inventory lots at the 365-day boundary. The only reset is `extendedSystems.wellbeing.workedHoursToday = 0` in the wellbeing night pass (`labor-system.ts:452`).
- **Prune season wrap:** `careSeasonStartYear` maps days ≥345 to the current year and days <345 to `yearIndex − 1`; a prune on day 350 of year N and on day 50 of year N+1 both satisfy the same season id, and a harvest on day 200 of year N+1 checks that season.
- **Thin year guard:** `lastThinYearIndex === clock.yearIndex`; the window (110–170) does not wrap, so the guard expires exactly at the year boundary.
- **Yield history:** appends are capped at 4 by `.slice(-4)`; `backfillSkippedYears` uses the sort-and-trim `boundedYieldHistory` and keeps the current harvest.
- **Structure:** the 0.5/30-day wear continues across the year boundary; `fullResaleValueCents` is stamped on the first write and is not reset.
- **Block age:** recomputed from `clock.yearIndex - establishedYearIndex + 1`; never stored.

## Replay / duplicate-call assertions (source-derived, not runtime-probed)

- **Establish twice:** second call `PRECONDITION_FAILED` (`field.perennialBlock !== undefined`), no ledger line.
- **Prune twice in a season:** `PRECONDITION_FAILED` (`lastPruneSeasonStartYear` guard), no second `labor` posting.
- **Thin twice in a year:** `PRECONDITION_FAILED` (`lastThinYearIndex` guard).
- **Harvest twice:** `ALREADY_HARVESTED` (field mark and real yield-history row) or `DUPLICATE_LOT` if the inventory id exists.
- **Sell twice:** second call `NO_SUCH_LOT` (lot consumed); one `cash`/`crop_sales` posting.
- **Dispose twice:** second call `NO_SUCH_LOT`; one 2,500¢ posting.
- **Remove twice:** second call `NO_PERENNIAL_BLOCK`; one structure removal and one salvage posting.
- **Snapshot replay:** all stamps are plain JSON on `field`/`structures`/`inventory`/`ledger`; the guards read the persisted stamps, so a replay cannot double-post. Not runtime-probed.

## Explicit non-re-probed statements

- No fixed-seed public-dispatcher probe was authorised or performed. No `seed 2`/`seed 3` repetitions, no 730-day or 1,095-day replay, and no harness-fault measurement were run.
- No test file, build, typecheck, lint, or `lat check` was executed.
- Every claim in this report is **source-verified** (or explicitly marked committed-artifact / historical / divergence-from-prompt). No **runtime-probed** claim is made.
- The "Not verifiable" alternative for the runtime dimension is retained: technical and economic verdicts are source-derived conclusions, not measured outcomes.


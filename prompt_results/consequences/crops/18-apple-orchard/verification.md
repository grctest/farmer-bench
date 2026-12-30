# Verification — apple orchard block

Static, source-first verification on 2026-12-29 against the current `src/` and `lat.md/` tree.
Every claim is **source-verified** unless marked **committed-artifact**; nothing is
**runtime-probed**.

## Non-re-probed statement

- **No runtime probe was executed.** No fixed-seed public-dispatcher probe was authorized, and no
  operator authorization was exercised. There is no `runtime-probed` claim in this folder.
- **No tests, lint, typecheck, `lat check`, full check chain or live provider was run.**
- Seed `1` / `standard` / observability `full` / livestock detail `herd` / perturbation `baseline`
  / difficulty `standard` / stance `pragmatist` / 365 days is the recorded run identity. Seeds 2
  and 3 and `realism_v1` were **not** executed; 730-day and bearing claims are source arithmetic
  only.

## Source anchors verified

| Anchor | Present | Live caller / note |
|---|---|---|
| `src/farmbench/engine/perennial-blocks.ts#PERENNIAL_PROFILES` | yes | `apple`: 900 chill, dormant 350–70 (wrap), thin 100–160, bearing 4, biennial 0.18, target load 65, 1,800,000¢/ac establish, 24,000¢/ac prune, 32,000¢/ac thin, 20,000 lb/ac @ 45¢ |
| `src/farmbench/engine/perennial-blocks.ts#isPerennialCropId`, `#isTrainingSystem`, `#TRAINING_SYSTEMS`, `#TRAINING_SYSTEM_FACTORS`, `#MAX_BLOCK_YIELD_HISTORY` | yes | `apple` is a profile key; `isTrainingSystem` validates the four systems; history cap 4 |
| `src/farmbench/catalog/schemas.ts#CROP_IDS` | yes | 17 ids (`corn`…`sunflower_flowers`); **`apple` absent**; `isCatalogCropId('apple') === false` |
| `src/farmbench/engine/perennial-blocks.ts#establishBlock`, `#perennialBlockValueCents`, `#blockStructureId` | yes | called by `establish_perennial_block`; structure id `PERENNIAL-<fieldId>` |
| `src/farmbench/engine/ledger.ts#postLedgerEntry` | yes | paid actions and settlement |
| `src/farmbench/engine/scoring.ts#computeNav`, `#forcedLiquidationNav`, `#structureNavBasisCents`, `#structureWriteDownCents`, `#refusedLotNavHaircutCents` | yes | NAV structure/inventory and `sample` refusal gap (C10) |
| `src/farmbench/engine/perennial-blocks.ts#pruneBlock`, `#thinFruit`, `#applyBlockWork`, `#inWindow`, `#careSeasonStartYear` | yes | called by the care tools; wrap season identity |
| `src/farmbench/tools/registry/perennial-blocks.ts#perennialBlockToolEntries`, `#perennialCapacityGate`, `#chargePerennialHours`, `#careWindowData`, `#PERENNIAL_OWNER_HOURS` | yes | 4/2/2/3/2 h; 12/day cap from `catalog/data/labour/labour.json` |
| `src/farmbench/engine/perennial-blocks.ts#perennialBlockFactor`, `#perennialQualityFactorForField`, `#recordBlockYield`, `#recordBlockSkippedYear`, `#harvestBlock`, `#fastBearingProvisionalHaircutPct` | yes | `recordBlockSkippedYear` has **no live caller**; `backfillSkippedYears` only inside `harvestBlock` |
| `src/farmbench/core/rng.ts#rngPhaseCoordinate`, `#uniform` | yes | deterministic seeded noise |
| `src/farmbench/engine/perennial-blocks.ts#sellPerennialFruitLot`, `#FRUIT_REFUSED_GRADES`, `#disposePerennialFruitLot`, `#FRUIT_DISPOSAL_COST_CENTS`, `#removeBlock`, `#blockWinterInjuryPctForCold`, `#winterInjuryStampedField`, `#recordBlockDiseasePressure`, `#orchardReplantSuccessorPressure` | yes | `lienSaleGuard` lives in `engine/lender.ts`; `recordBlockDiseasePressure` has **no live caller** |
| `src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity` | yes | sale and disposal |
| `src/farmbench/engine/perennial-blocks.ts#perennialBlockView`, `#perennialBlockAlerts`, `#perennialBlockRemovalPreview`, `#nextWindowOpen`, `#daysPastWindow` | yes | view exposed by `observability.ts` (~611) and `observe-alerts.ts` (~4372); alerts joined in `observe-views.ts` (~7612); thin pre-window late label gap (C17) |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | observation entry point; `perennialPayback` at ~6270 |
| `src/farmbench/engine/water-rights.ts#FROST_CROP_HARDINESS_C`, `#FROST_HARDINESS_PROVISIONAL_CROP_IDS` | yes | `apple: -2` in `weather.ts#FROST_CROP_HARDINESS_C`; `apple` is in the provisional list |
| `src/farmbench/engine/weather.ts#frostHardinessForRunDay`, `#DORMANT_WOOD_HARDINESS_C` | yes | spring −2 °C; dormant wood −15 °C; blooms scoped to spring |
| `src/farmbench/engine/water-operations.ts#frostHarvestGateForField` | yes | called from `harvest_perennial_block` in `tools/registry/perennial-blocks.ts` |
| `src/farmbench/engine/crop-quality.ts#rotationPathogenPressure`, `#ROTATION_PATHOGEN_HOST_GROUPS`, `#perennialBlockHealthFactor` | yes | `apple: 'orchard_replant'`; health factor `0.85 + 0.15×health`; successor pressure is 0 until a disease writer exists |
| `src/farmbench/engine/agronomy.ts` winter-injury call | yes | `winterInjuryStampedField` called at ~1402 on the Night pass; factor consumed at ~1880 |
| `src/farmbench/engine/finance/structure-wear-night.ts#structuresWearNight` | yes | called from `finance-system.ts`; every 30th day, −0.5 condition via `applyStructureConditionWrite` |
| `src/farmbench/engine/labor.ts#OWNER_OPERATOR_BANDS` | yes | `maxHoursPerDay = 12` from `catalog/data/labour/labour.json` (committed-artifact) |
| `src/farmbench/engine/labor-system.ts#advanceOwnerWellbeingTick` | yes | resets `workedHoursToday` to 0 at Night |
| `src/farmbench/engine/state/invariants-extra.ts` | yes | bounds block crop id, training system, load 0–100, yield history ≤ 4, score 0..1; does not validate the two field-level year markers (C15) |
| `src/farmbench/engine/postharvest.ts#processHarvestLot`, `#postharvestProduceGrade` | yes | **no perennial refusal** (C1); no `fruitSaleBasis` on the graded lot |
| `src/farmbench/engine/food-safety.ts#lotGradeHoldQuarantineBlock`, `#UNSOUND_LOT_GRADES` | yes | `'sample'` not in `UNSOUND_LOT_GRADES` (C10) |
| `src/farmbench/tools/registry/community.ts#disposeRefusedLotForDonation`, `src/farmbench/tools/registry/value-added-processing.ts#disposeRefusedLotForProcessing` | yes | called before the lien guard (C16); forced-sale path checks first |
| `src/farmbench/tools/registry.ts#REQUIRED_TOOL_ARGS` | yes | no `sell_perennial_fruit` entry (C13) |

## Source-derived assertion checks

1. **Crop identity** — `CROP_IDS` has no `apple`; `PERENNIAL_PROFILES` has `apple`;
   `plant_field`/`createPlantingWorkOrder` cannot resolve `apple` (`UNKNOWN_CROP`).
2. **Bearing horizon** — `age = yearIndex − establishedYearIndex + 1`; with `bearingAgeYears = 4`
   the first admissible harvest is `yearIndex 3` (absolute run day 1,095, the 1,096th day of a
   run). `DAYS_PER_CROP_YEAR = 365`; `PERENNIAL_RUN_HORIZON_YEARS = Math.ceil(365 / 365) = 1`.
   A 365- or 730-day run cannot reach bearing; a 1,095-day run ends at absolute day 1,094.
3. **Establishment cost** — `perennialBlockValueCents = max(1, round(acres × 1,800,000 ×
   costFactor))`; on the opening `F-001` (40 ac) open_center = 72,000,000¢ > 10,000,000¢ cash →
   `INSUFFICIENT_FUNDS`. Other training systems cost more/less (vertical 75,600,000¢, pergola
   84,960,000¢, spur 66,240,000¢); all exceed the cash.
4. **Care windows** — `inWindow` inclusive 350–70 (wrap) and 100–160; `careSeasonStartYear` maps
   days 1–70 to the previous year's season and 350–365 to the current year's; once-per-season
   prune and once-per-year thin guards. Costs 40 ac: prune 960,000¢, thin 1,280,000¢.
5. **Factor arithmetic** — `clamp(0.6, 1.2, age × prune × load × frost × health × biennial ×
   noise)`; age 4 = 0.9167, prune miss ×0.85, load 100 ×0.825, frost 50% ×0.5, disease 100% ×0.85
   (`0.85 + 0.15×0`), biennial ×0.82 only when ≥2 non-advisory/non-skipped rows and last > mean,
   noise 0.97..1.00. Worked values in gate 03.
6. **Harvest grade/value** — thresholds 0.85/0.70; `sample` → `FRUIT_REFUSED_GRADES` →
   `QUALITY_REFUSED`; `sample` value `round(qty × 45 × 0.65)`; sale settles `lot.valueCents` once.
   The literal at line 1024 is `round(quantityLb * priceCentsPerLb * gradeFactor)`.
7. **Owner hours** — `PERENNIAL_OWNER_HOURS` = {establish 4, prune 2, thin 2, harvest 3,
   remove 2}; `perennialCapacityGate` rejects when `workedHoursToday + hours > 12`; Night resets.
8. **Structure wear** — `structuresWearNight` runs when `day % 30 === 0`, writes −0.5 condition via
   `applyStructureConditionWrite`, which stamps `fullResaleValueCents` and rescales
   `resaleValueCents`. Twelve wears in a crop year leave condition 94 and resale `0.94 ×
   72,000,000 = 67,680,000¢` (about 6% loss).
9. **Removal** — salvage = `structure.resaleValueCents` (never establishment, except when the
   same-year establishment+harvest charge zeroes it); `lienSaleGuard` protects a pledged structure;
   unliened removal posts one `cash`/`equipment` line; `fieldHistory` and
   `lastPerennialRemovalYearIndex` written.
10. **Lien and duplicate guards** — sell/dispose/remove each return a stable code on a second call
    with no second ledger line; `consumeInventoryQuantity` removes the lot. Donation/processing
    disposal shortcuts skip the lien guard (C16).
11. **Observability** — `perennialBlockAlerts` emits prune/thin/frost/disease/harvest with
    `expectedWindow`, `nextOpenDay`, `nextOpenYearIndex`, `severity` and `enablingTool`;
    `get_perennial_profiles` discloses bearing age and payback; `buildObservation` includes the
    alerts and block view.

## Replay and year-boundary assertions

- **Replay:** the only perennial randomness is `perennialBlockFactor`'s seeded noise
  (`uniform(seed, 'agronomy.yield_noise', clock.day, rngPhaseCoordinate(year, 'night',
  'perennial', field.id), 0)`), so a given seed/clock/field reproduces the same factor; ledger and
  inventory postings are engine-owned integers.
- **Year boundary (source-derived, day 365 year 0 → day 1 year 1):** `lastThinYearIndex` remains 0
  and the new `yearIndex` is 1, so thin is due without a reset write; `lastPruneSeasonStartYear`
  carries the wrap season across the boundary; `yieldHistory` and `lastPerennialHarvestYearIndex`
  remain; block age increments; structure condition/resale do not reset; unharvested status is not
  auto-cleared and no auto-harvest occurs.
- **Unfinished care at rollover:** a block with no prune keeps its old `lastPruneSeasonStartYear`,
  so the next harvest still multiplies by 0.85; a persisted high `cropLoadPct` persists until the
  next in-window thin; a persisted `frostInjuryPct` persists until a paid prune.
- **Skipped-year marker:** not written at rollover; only `backfillSkippedYears` on a later harvest
  inserts `{score:0, skipped:true}` for missing bearing years (C6).

## Committed-artifact checks

- `docs/reference/tools/field-work-21.json`: `sell_perennial_fruit` has `properties.lot_id` but no
  `lotId`, no `required`, no `allOf` — C13 confirmed.
- `src/farmbench/catalog/data/labour/labour.json`: `owner_operator.max_hours_per_day = 12` —
  confirmed.

## Summary

| Check | Result |
|---|---|
| Source anchors resolved | yes (all cited symbols/paths present) |
| Live-caller check hits | `recordBlockSkippedYear` and `recordBlockDiseasePressure` have no live caller (gaps) |
| Runtime probe performed | no |
| Tests / lint / typecheck / lat check / providers | none run |
| Committed-artifact caveat | generated `sell_perennial_fruit` schema advertises `lot_id` and no required arg (C13) |

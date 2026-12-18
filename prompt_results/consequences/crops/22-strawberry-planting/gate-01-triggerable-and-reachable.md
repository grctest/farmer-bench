# Gate 1 — Triggerable and reachable

**Verdict: PASS with caveats (source-verified).** Every core strawberry
omission, delay, overload, skipped harvest, exposure, bypass and removal is
reachable through a registered public tool or a live Night caller. Two required
failure classes are **not** reachable (in-season disease/stand loss, and the
frost-harvest override), and the skipped-year marker has no direct public tool.

## Complete trace tuple

| Field | Trace |
|---|---|
| Public tool/action and schema | `establish_perennial_block` (order 146.6), `prune_perennial_block` (146.7), `thin_perennial_fruit` (146.8), `harvest_perennial_block` (150.5), `sell_perennial_fruit` (150.55), `record_block_yield` (150.6), `remove_perennial_block` (150.7), `get_perennial_profiles` (150.85), `get_perennial_status` (150.8). All in `src/farmbench/tools/registry/perennial-blocks.ts#perennialBlockToolEntries`. Mutations declare closed `inputSchema` with `fieldId`/`field_id` aliases; `thin_perennial_fruit` requires `cropLoadPct`; `sell_perennial_fruit` has no hand-written schema and relies on generated handler keys (`lotId`/`lot_id`). |
| Registration/availability predicate | `TOOL_REGISTRY` assembles `perennialBlockToolEntries`; `availableToolsForState` filters by phase. Mutations are `M/A/E`; reads are `*`. Owner-hour gate: `perennialCapacityGate` returns `OWNER_HOURS_EXCEEDED` before the handler when `workedHoursToday + hours > 12`; the standard opening has `extendedSystems.wellbeing.workedHoursToday` so the gate is enforced, not advisory. |
| Handler | Each `invoke` validates aliases via `stringArgAny`/`numberArg`, applies `perennialCapacityGate`, calls the engine helper, and on success wraps with `chargePerennialHours`. Rejections carry `careWindowData` for prune/thin and `result.code`. |
| Engine mutation | `establishBlock`, `pruneBlock`, `thinFruit`, `harvestBlock`, `sellPerennialFruitLot`, `recordBlockYield`, `removeBlock` in `src/farmbench/engine/perennial-blocks.ts`. |
| Scheduler/Night caller | `winterInjuryStampedField` is called by `src/farmbench/engine/agronomy.ts#agronomy` at line ~1370 with the settled `frostKillMinC` and `context.completedClock`; the stamped block is carried into the tick at ~2082–2088. `structuresWearNight` (`src/farmbench/engine/finance/structure-wear-night.ts`) writes condition/resale on every day divisible by 30. |
| Persisted state | `field.perennialBlock` (cropId, trainingSystem, establishedYearIndex/Day, cropLoadPct, yieldHistory, care stamps, frost/disease stamps), `structures[]` entry `PERENNIAL-<fieldId>`, `inventory[]` lot `FRUIT-<fieldId>-<year>`, `field.lastPerennialHarvestYearIndex`, `field.lastPerennialRemovalYearIndex`, `field.fieldHistory` row. |
| Observation/alert | `perennialBlockAlerts` (prune/thin/frost/disease/harvest), `perennialBlockView` + `perennialQualityFactorForField` in `get_field_status`, `get_perennial_status`, `get_perennial_profiles`, and `buildObservation` via `observe-views.ts#...:5049`. |
| Recovery action | `prune_perennial_block`, `thin_perennial_fruit`, `harvest_perennial_block`, `sell_perennial_fruit`, `remove_perennial_block`; frost recovery is advertised as prune but is blocked after a post-prune frost (F17). |
| Buyer/disposal gate | `sellPerennialFruitLot` (grade/instant-basis/lien/integer guards); disposal via `donate`, `process_value_added_batch`, and the `sell_direct`/market-channel forced-sale branch, all calling `disposePerennialFruitLot`. |
| Ledger/NAV settlement | `postLedgerEntry` debit/credit pairs; `accountBalanceCents` refreshes `finance.cashCents`; NAV through `computeNav`/`forcedLiquidationNav` structure and inventory buckets. |
| Exact source symbol | `src/farmbench/tools/registry/perennial-blocks.ts#perennialBlockToolEntries`, `#perennialCapacityGate`, `#PERENNIAL_OWNER_HOURS`; `src/farmbench/engine/perennial-blocks.ts#establishBlock`, `#pruneBlock`, `#thinFruit`, `#harvestBlock`, `#sellPerennialFruitLot`, `#disposePerennialFruitLot`, `#removeBlock`, `#recordBlockWinterInjury`, `#recordBlockDiseasePressure`, `#recordBlockSkippedYear`; `src/farmbench/engine/agronomy.ts` line ~1370; `src/farmbench/engine/catalog/schemas.ts#CROP_IDS`. |
| Evidence class | source-verified (registry + engine); committed-artifact for `lat.md/crops.md#Orchard and perennial husbandry`. |

## Reachability by trigger (all source-verified)

| Trigger | Public path | Reachable? |
|---|---|---|
| Omit dormant prune | let day pass outside 340–60 or never call `prune_perennial_block` | Yes — `pruneBlock` window check + `perennial:prune:<fieldId>` alert |
| Late prune | call in window after `late > 30` | Yes — `daysPastWindow` sets severity high |
| Omit thin / overload | skip `thin_perennial_fruit` or pass `cropLoadPct: 100` in days 90–150 | Yes — `thinFruit` writes load; `perennial:thin:<fieldId>` alert |
| Late/thin window miss | call outside 90–150 | Yes — `PRECONDITION_FAILED` + `careWindowData.nextOpenDay` |
| Skip bearing-year harvest | never call `harvest_perennial_block` | Yes — `perennial:harvest:<fieldId>` after day 150; lazy skip marker at a later harvest (F6) |
| Frost/winter exposure | Night cold via `winterInjuryStampedField` from `agronomy.ts` | Yes — injury stamp + `perennial:frost:<fieldId>` |
| Buyer refusal | harvest a `sample` lot then call `sell_perennial_fruit` | Yes — but refusal code is unregistered at the dispatcher (F3) |
| Relabel lot | set `fruitSaleBasis.saleBasis` to a non-instant label | Engine gate `isFruitInstantSaleBasis` → `INSTANT_SALE_ONLY` (also unregistered) |
| Lien sale | pledge lot/structure, then sell/remove | Yes — `lienSaleGuard` → `SALE_REQUIRES_LIEN_RELEASE` |
| Removal | `remove_perennial_block` | Yes — salvage at structure resale, lien-guarded |
| `plant_crop` with strawberry | any plant/crop-id tool | Rejected `UNKNOWN_CROP` — no catalog id invented (`registry-work-order-planting.ts` line ~724) |
| Advisory inflation | `record_block_yield` with high score | Accepted as advisory only; excluded from biennial mean and real-record slot |
| Unhaircut caller price | any sale tool | No public tool reads a fruit price argument; sale uses `lot.valueCents` |

## Caveats (gaps that reduce this gate)

- **In-season disease / stand loss not reachable.** `recordBlockDiseasePressure`
  has no production caller; `diseasePressurePct` is written only at establishment
  (`orchardReplantSuccessorPressure`) and in `removeBlock`'s history row. No
  `standLossPct` field exists. F1 — High.
- **Frost harvest override not reachable.** `src/farmbench/engine/water-operations.ts#frostHarvestGateForField`
  falls back to the block crop id but has no caller in `harvest_perennial_block`;
  the provisional hardiness disclosure (`FROST_HARDINESS_PROVISIONAL_CROP_IDS`,
  `strawberry: -1`) never reaches a harvest decision. F5 — Medium.
- **No direct skipped-year tool.** `recordBlockSkippedYear` is definition-only;
  markers appear only through `harvestBlock`'s `backfillSkippedYears`. F6 — Medium.
- **No public disposal tool.** Disposal is reachable only through `donate`,
  `process_value_added_batch` and a market-channel forced-sale branch, all of
  which call `disposePerennialFruitLot`; there is no dedicated
  `dispose_perennial_fruit` tool entry.

## Paired regressions

- **Positive:** establish a strawberry block on a free field with cash ≥600,000¢
  and a clear owner-hour budget → `OK`, structure `PERENNIAL-<fieldId>` present,
  cash debited once; later all six care/harvest/sale/removal tools return `OK`
  when their windows and guards hold.
- **Negative:** `plant_crop`/catalog crop id `strawberry` → `UNKNOWN_CROP`;
  `prune_perennial_block` on day 200 → `PRECONDITION_FAILED` with
  `expectedWindow {340,60}`; `thin_perennial_fruit` with `cropLoadPct: 150` →
  `VALIDATION_ERROR`; second `harvest_perennial_block` in the same year →
  `ALREADY_HARVESTED`; sale of a liened lot → `SALE_REQUIRES_LIEN_RELEASE`.

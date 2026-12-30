# Gate 1 — Triggerable and reachable

Verdict: **PASS (source-verified; runtime not re-probed)**. The public perennial surface reaches establishment, both care actions, harvest, sale, paid disposal, removal and observation. Two helper-only consequence paths (`recordBlockSkippedYear`, `recordBlockDiseasePressure`) are registered in no public tool and have no live caller — reported as findings F1 and F3.

## Trace tuple

| Element | Source-verified value |
|---|---|
| Public tools / actions and schema | `establish_perennial_block` (requires `fieldId`/`field_id`, `cropId`/`crop`/`crop_id`, `trainingSystem`/`training_system`; closed `additionalProperties:false`), `prune_perennial_block`, `thin_perennial_fruit` (`cropLoadPct` number, 0–100 in engine), `harvest_perennial_block`, `sell_perennial_fruit` (`lotId`/`lot_id`; generated schema), `record_block_yield`, `remove_perennial_block`, `get_perennial_profiles`, `get_perennial_status` (`src/farmbench/tools/registry/perennial-blocks.ts:144,244,301,363,452,471,535,582,639`). |
| Registration / availability predicate | All nine are in `perennialBlockToolEntries`, spread into `TOOL_REGISTRY` (`src/farmbench/tools/registry.ts:160`). None has `available`/`prerequisite`/`placeholder`; `isAgentAdmitted` is true for all. Care/harvest/sell/remove/record run in phases `'M/A/E'`; the two reads run in `'*'`. `sell_perennial_fruit` is not phase-gated to `'E'` alone (unlike `sell_spot`). |
| Handler | `establish_perennial_block` → `establishBlock`; `prune_perennial_block` → `pruneBlock`; `thin_perennial_fruit` → `thinFruit`; `harvest_perennial_block` → `frostHarvestGateForField` then `harvestBlock`; `sell_perennial_fruit` → `sellPerennialFruitLot`; `record_block_yield` → `recordBlockYield(..., advisory=true)`; `remove_perennial_block` → `removeBlock` (`src/farmbench/tools/registry/perennial-blocks.ts:210,279,341,414,461,522,556`). |
| Engine mutation | `establishBlock` writes `field.perennialBlock`, appends `PERENNIAL-<fieldId>` to `state.structures`, posts equipment/cash ledger; `pruneBlock`/`thinFruit` write care stamps via `applyBlockWork` (labor/cash ledger); `harvestBlock` appends the fruit lot and a yield record; `sellPerennialFruitLot`/`disposePerennialFruitLot` consume the lot and post cash/crop_sales or losses/cash; `removeBlock` removes block + structure, appends field history, posts cash/equipment salvage. |
| Scheduler / Night caller | No work order: all perennial tools are synchronous handlers. Live night/agronomy callers are `winterInjuryStampedField` from `createAgronomySystem` (`src/farmbench/engine/agronomy.ts:1402`), `structuresWearNight` from the finance Night composer (`src/farmbench/engine/finance/structure-wear-night.ts:15,21`), and alert fan-in `perennialBlockAlerts` + `perennialPaybackAlerts` from `buildObservationTail` (`src/farmbench/engine/observe-views.ts:7612`). |
| Persisted state | `PerennialBlockState` fields in `src/farmbench/engine/state/field-state.ts:302`: `cropId`, `trainingSystem`, `establishedYearIndex`, `establishedDay`, `lastPruneYearIndex`, `lastPruneDay`, `lastPruneSeasonStartYear`, `lastThinYearIndex`, `lastThinDay`, `cropLoadPct`, `yieldHistory` (≤4), plus module-augmented `frostInjuryPct`/`lastFrostInjuryYearIndex`, `diseasePressurePct`/`lastDiseaseYearIndex`; field-level `lastPerennialHarvestYearIndex` and `lastPerennialRemovalYearIndex`. |
| Observation / alert | `perennial:prune:<fieldId>`, `perennial:thin:<fieldId>`, `perennial:frost:<fieldId>`, `perennial:disease:<fieldId>`, `perennial:harvest:<fieldId>` (`perennialBlockAlerts`), `perennial:<fieldId>:payback` (`perennialPaybackAlerts`), `perennialBlockView` in `get_field_status`, `get_perennial_status`/`get_perennial_profiles`. |
| Recovery action | `prune_perennial_block` (clears frost injury inside the dormant window), `thin_perennial_fruit` (inside the thin window, once/year), `harvest_perennial_block` (bearing years only), `sell_perennial_fruit`, `remove_perennial_block`; refused sample-grade lots only via paid disposal through the outlet tools. |
| Buyer / disposal gate | `sellPerennialFruitLot` checks `FRUIT_REFUSED_GRADES` (`sample`), `isFruitInstantSaleBasis`, `lienSaleGuard(lot.id)`, positive integer price/value; disposal costs `FRUIT_DISPOSAL_COST_CENTS = 2_500` and posts `losses/cash`. |
| Ledger / NAV settlement | `postLedgerEntry` balanced double entry (`src/farmbench/engine/ledger.ts:150`); NAV reads the structure via `structureNavBasisCents` and forced liquidation applies `FORCED_LIQUIDATION_HAIRCUTS.structures = 0.5` (`src/farmbench/engine/scoring.ts:458,1163,1358`). |
| Exact source symbols | `PERENNIAL_PROFILES`, `isPerennialCropId`, `establishBlock`, `pruneBlock`, `thinFruit`, `applyBlockWork`, `harvestBlock`, `sellPerennialFruitLot`, `disposePerennialFruitLot`, `removeBlock`, `perennialBlockAlerts`, `perennialBlockView`, `perennialQualityFactorForField`, `perennialBlockToolEntries`, `PERENNIAL_OWNER_HOURS`, `perennialCapacityGate`, `chargePerennialHours`. |
| Evidence class | source-verified (file + symbol read at commit `412ab859d…`). |

## Reachability notes

- The profile `cherry` is in `PERENNIAL_PROFILES` (`src/farmbench/engine/perennial-blocks.ts:161`) as `Cherry orchard`, and is **absent** from `CROP_IDS` (`src/farmbench/catalog/schemas.ts:44`); `plant_field` rejects it as `UNKNOWN_CROP` (`src/farmbench/tools/registry-work-order-planting.ts:731`).
- A field with a live `perennialBlock` refuses annual planting with `PRECONDITION_FAILED` / `BLOCK_FIELD_OCCUPIED` (`src/farmbench/tools/registry/field-work.ts:277`).
- The `thin_perennial_fruit` handler enforces `0 ≤ cropLoadPct ≤ 100` (`thinFruit`, `src/farmbench/engine/perennial-blocks.ts:578`) and the thinning window `105–165`.
- `perennialCapacityGate` caps synchronous care at `OWNER_OPERATOR_BANDS.maxHoursPerDay = 12` when `extendedSystems.wellbeing` exists (the default opening state seeds it); absent seam is disclosed as `ownerHourGate: 'advisory'` (`src/farmbench/tools/registry/perennial-blocks.ts:44-110`, `src/farmbench/catalog/data/labour/labour.json:25`).
- Helper-only paths: `recordBlockSkippedYear` (`src/farmbench/engine/perennial-blocks.ts:853`) and `recordBlockDiseasePressure` (`:789`) have no callers outside the module (repository-wide search); `recordBlockWinterInjury` is live only through `winterInjuryStampedField` (`:759`, `agronomy.ts:1402`).

## Failed-reach / refusal semantics (source-verified)

| Attempt | Code | State change |
|---|---|---|
| `establish_perennial_block` on field with block | `PRECONDITION_FAILED` | none |
| `establish_perennial_block` with `cropId: 'cherry'` and invalid training system | `UNKNOWN_PRODUCT` | none |
| `establish_perennial_block` without cash for 2,000,000¢/acre | `INSUFFICIENT_FUNDS` | none (cost check precedes posting) |
| `plant_field` with `cherry` | `UNKNOWN_CROP` | none |
| `harvest_perennial_block` on juvenile block | `NOT_BEARING` | none; no fruit lot |
| `harvest_perennial_block` second time in year | `ALREADY_HARVESTED` | none |
| `prune_perennial_block` outside 355–65 or repeat in the same dormant season | `PRECONDITION_FAILED` | none |
| `thin_perennial_fruit` outside 105–165 or second time in year | `PRECONDITION_FAILED` | none |
| `sell_perennial_fruit` on sample lot | `QUALITY_REFUSED` | none |
| `sell_perennial_fruit` on liened lot | `SALE_REQUIRES_LIEN_RELEASE` | none |
| `sell_perennial_fruit` second call | `NO_SUCH_LOT` | none (lot consumed once) |
| `remove_perennial_block` on liened structure | `SALE_REQUIRES_LIEN_RELEASE` | none |

## Gate verdict

All public consequences are triggerable. Two documented consequences are not reachable from a public tool (skipped-year marker; disease pressure write) and are recorded as findings. **Pass with gaps.**

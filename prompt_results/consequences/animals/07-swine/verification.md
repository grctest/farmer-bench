# Verification

Static re-verification on 2026-12-29 against the current `src/`, `catalog/` and `lat.md` tree.
**No runtime probe was run.** No tests, lint, typecheck, `lat check`, full check chain or providers
were executed.

## Evidence contract

- Evidence class for every claim in this report: **source-verified** (or **committed-artifact** for
  catalog constants). No `runtime-probed` claim is made.
- Prior `prompt_results/` content for this asset was re-read only as a historical lead and then
  overwritten; it was never used as proof.

## Source anchor verification (existence + live caller)

| Anchor | Exists | Exported | Live caller (non-test) |
|---|---|---|---|
| `catalog/data/animals/animals.json` (`swine`) | yes | n/a | `parseAnimalCatalog` |
| `src/farmbench/catalog/schemas.ts#ANIMAL_IDS` | yes | yes | `buy_livestock` schema, catalog loader |
| `src/farmbench/catalog/schemas.ts#ClosedAnimalIdSchema` | yes | yes | animal/manure schema |
| `src/farmbench/catalog/schemas.ts#AnimalDefinitionSchema` | yes | yes | catalog loader |
| `src/farmbench/catalog/schemas.ts#ManureFacilityDefinitionSchema` | yes | yes | catalog loader |
| `src/farmbench/engine/state/herd-state.ts#HerdState` | yes | yes | every herd path |
| `src/farmbench/engine/state/herd-state.ts#SpeciesDetailState` | yes | yes | species husbandry |
| `src/farmbench/engine/livestock-constants.ts#HERD_HOUSING_CAPS` | yes | yes | tick, welfare, buy |
| `src/farmbench/engine/livestock-constants.ts#MAX_SOW_HEAD` | yes | yes | buy + invariant |
| `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` | yes | yes | `livestock.ts` tick loop |
| `src/farmbench/engine/livestock-tick-helpers.ts#settleMortality` | yes | yes | `advanceHerdForTick` |
| `src/farmbench/engine/care.ts#careStatus` | yes | yes | `get_herd_status`, tick penalty splice, welfare |
| `src/farmbench/engine/care.ts#daysSinceFed` / `#daysSinceWater` | yes | yes | `careStatus` |
| `src/farmbench/engine/care.ts#PEN_CLEANING_INTERVAL_DAYS` (7) / `#penCleaningDueDays` / `#herdIsNeglected` | yes | yes | `careStatus` |
| `src/farmbench/engine/livestock-ration.ts#SPECIES_RATIONS` (swine 4 components) | yes | yes | `evaluateRation`, husbandry |
| `src/farmbench/engine/livestock-ration.ts#evaluateRation` | yes | yes | feed handler, husbandry, `herdRationStatus` |
| `src/farmbench/engine/livestock-ration.ts#herdRationStatus` | yes | yes | `get_herd_status` (foundation.ts) |
| `src/farmbench/engine/livestock-ration.ts#BUNK_CM_PER_HEAD` (swine 30) / `#assessBunkSpace` | yes | yes | feed handler, husbandry, observation |
| `src/farmbench/engine/livestock-ration.ts#sizeWater` | yes | yes | tick helpers, water action, husbandry |
| `src/farmbench/engine/livestock-ration.ts#rationSwitchPenalty` | yes | yes | `herdDiscipline`, observation |
| `src/farmbench/engine/livestock-ration.ts#FEED_HAZARD_CODES` / `#assessFeedHazard` | yes | yes | feed handler, consultation |
| `src/farmbench/engine/livestock-ration.ts#heatIntakeFactor` / `#heatFactorForHerd` | yes | yes | tick, `herdDiscipline` |
| `src/farmbench/engine/livestock-ration.ts#assessColdWetNewborn` | yes | yes | `herdDiscipline`, observation |
| `src/farmbench/engine/livestock-ration.ts#assessCreepZone` | yes | yes | `herdDiscipline` (farrowing / ≤21 d) |
| `src/farmbench/engine/livestock-ration.ts#cullPriceCurve` | yes | yes | sell, `get_cull_quote`, followups, observation |
| `src/farmbench/engine/livestock-breeding.ts#advanceHerdGestation` | yes | yes | `advanceHerdForTick` (Night) |
| `src/farmbench/engine/livestock-breeding.ts#BREEDING_WINDOWS` (sow 114 d) | yes | yes | breed handler, gestation, observation |
| `src/farmbench/engine/livestock-breeding.ts#cullValueCents` | yes | yes | `defaultCullPriceCentsPerHead` |
| `src/farmbench/engine/livestock-breeding.ts#DEFAULT_CULL_WEIGHT_KG` | yes | yes | cull/process outlets |
| `src/farmbench/engine/livestock-growth.ts#advanceReproduction` | yes | yes | **none (advisory only, documented)** |
| `src/farmbench/engine/livestock-disease.ts#pathogensForHerd` | yes | yes | `advanceHerdDisease` |
| `src/farmbench/engine/livestock-disease.ts#advanceHerdDisease` | yes | yes | `advanceHerdForTick` (Night) |
| `src/farmbench/engine/livestock-disease.ts#herdQuarantined` | yes | yes | sale gate |
| `src/farmbench/engine/livestock-disease.ts#vaccinateHerd` | yes | yes | health programme, animal-care |
| `src/farmbench/engine/livestock-disease.ts#herdSharesWaterWith` | yes | yes | `advanceHerdForTick` |
| `src/farmbench/engine/livestock-disease.ts#neighbourIntroductionMultiplier` | yes | yes | `advanceHerdForTick` |
| `src/farmbench/engine/grazing.ts#penManureKgPerDay` | yes | yes | `penManureZoneSpread`, `manureHandlingEconomics` |
| `src/farmbench/engine/grazing.ts#penManureZoneSpread` | yes | yes | `crop-zone-commit.ts` only (**no public producer**) |
| `src/farmbench/engine/grazing.ts#MANURE_CAPTURE_SHARE` / `#DAILY_MANURE_KG_PER_HEAD` | yes | yes | `penManureKgPerDay` |
| `src/farmbench/engine/compliance.ts#sweepMmpDeadlines` | yes | yes | `lending-night.ts` (Night) |
| `src/farmbench/engine/compliance.ts#recordViolation` | yes | yes | manure/water/work-order paths |
| `src/farmbench/engine/compliance.ts#INSPECTION_FINE_CENTS` | yes | yes | compliance sweep |
| `src/farmbench/engine/crop-zone-commit.ts#applyPenManureZoneSpread` | yes | yes | `crop-zone-commit` `manure_soil` effect only |
| `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` | yes | yes | 6 live tool call sites + `liveHeadSaleGateBlock` |
| `src/farmbench/engine/livestock-sale-gate.ts#LIVESTOCK_SALE_GATE_CODES` | yes | yes | gate result codes |
| `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleEnablingTool` | yes | yes | gate refusals |
| `src/farmbench/engine/livestock-processing.ts#processorDeliveryAcceptance` | yes | yes | `send_to_processing`, `processor_delivery` |
| `src/farmbench/engine/livestock-processing.ts#processorCapacityGate` | yes | yes | `registry-livestock-depth` |
| `src/farmbench/engine/livestock-processing.ts#swineCarcassGrade` | yes | yes | `swineCarcassGradeForHerd` |
| `src/farmbench/engine/livestock-processing.ts#swineCarcassGradeForHerd` | yes | yes | animal-care, markets, livestock-depth |
| `src/farmbench/engine/livestock-processing.ts#cullSettlementCents` | yes | yes | `auctionSale` |
| `src/farmbench/engine/livestock-processing.ts#auctionSale` | yes | yes | `manage_livestock action:auction` |
| `src/farmbench/engine/livestock-processing.ts#DELIVERY_WELFARE_FLOOR` (50) | yes | yes | `processorDeliveryAcceptance` |
| `src/farmbench/engine/livestock-processing.ts#PROCESSOR_CAPACITY_OVERFLOW` | yes | yes | slot gate |
| `src/farmbench/engine/market-sale-paths.ts#gradeMultiplier` | yes | yes | `livestockProductLotAmounts`, hubs |
| `src/farmbench/engine/ledger.ts#postLedgerEntry` | yes | yes | all money posts |
| `src/farmbench/engine/scoring.ts#computeNav` / `#forcedLiquidationNav` / `#scoreFarmRun` | yes | yes | scoring |

## `lat.md` references read

`lat.md/livestock.md`, `lat.md/livestock-systems.md`, `lat.md/tool-catalog.md`,
`lat.md/tool-plumbing.md`, `lat.md/tools.md`, `lat.md/nutrient-herd-detail.md`, plus `README.md`
and `CHANGELOG.md` (root).

## Caller-chain checks (non-test `src/` grep this pass)

- `swineCarcassGradeForHerd` → 3 live call sites (animal-care `process_livestock`, markets
  `send_to_processing`, livestock-depth `processor_delivery`).
- `livestockSaleGate` → 6 live tool call sites + `liveHeadSaleGateBlock`.
- `advanceHerdGestation`, `advanceHerdDisease`, `settleMortality` → all inside the Night
  `advanceHerdForTick` path.
- `penManureZoneSpread` → only `crop-zone-commit.ts` `manure_soil` effect; **no tool emits
  `effectData.kind === 'manure_soil'`** (F-01). The only other `manure_soil` string in `src` is the
  observe label `manure_soil_pool`.
- `advanceReproduction` → declaration only (advisory; documented in `lat.md`).
- `livestockRoleForHerd` / `resolveLivestockRoleForHerd` / `housingCapForLivestockRole` → **no
  non-test caller** (F-07 latent only).
- `manureKg` in the tick → `animal.daily_manure_kg_per_head / 4` (no capture share — F-05; no cap —
  F-08).
- `assessBunkSpace` → 4 callers: `registry-livestock.ts`, `foundation.ts` (defaults `?? 0` — F-02),
  `livestock-husbandry.ts` (guarded on recorded seam), observation.

## Year-boundary / replay assertions (source-derived, not runtime)

- **Persistence across year rollover:** `HerdState.healthPct`, `conditionScore`, `care.*`,
  `feedLot.*`, `disease`, `quarantineUntilDay`, `treatments` (withdrawal ticks), `manureKg`,
  `tickMortalityDebt`, `tickConditionOffset`, `conditionScoreHistory`, `daysSinceBirth` are live
  `HerdState` fields written on each tick and never reset by the day/year boundary; the live tick
  reads them back on the next tick.
- **Withdrawal/disease cannot be laundered by a new herd:** `buyLivestock` →
  `migrateRetiredHerdStamps` re-keys active treatment courses, quarantine, disease and
  material-vector markers onto the replacement herd id; alias relabel does not change `speciesId`
  (`canonicalSpeciesId`).
- **Once-only settlement:** manure handling, feed and sale posts carry once-keys / idempotent
  handlers; `careTaskClaimedThisTick` / `careTaskClaimedThisDay` cap chore recovery.
- **Carcass grade history:** the minted `pork` lot stores `grade` and `processingQuality` from
  `swineCarcassGradeForHerd`; `sell_product` reads the lot grade (no caller upgrade) and
  `gradeMultiplier` (A/B/C/processing = 1.0/0.9/0.72/0.4) applies.

## Explicit non-re-probe statement

- Runtime behaviour was **not** re-probed in this pass. All economic amounts, NAV deltas, gate
  outcomes and timing are source-derived reasoning, not observed run outputs. A minimal fixed-seed
  public-dispatcher probe would be required (with explicit operator authorization) to convert
  these to `runtime-probed`.

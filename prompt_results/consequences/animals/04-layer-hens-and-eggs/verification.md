# Verification

Static re-verification on 2026-12-29 against the current `src/` and `lat.md/` tree. **No runtime probe was run** (prompt §1.5: no fixed-seed dispatcher probe authorised; no tests, lint, typecheck, `lat check`, full checks or providers were executed).

## Anchor resolution

The anchors named in prompt §3 were checked in the current tree (file presence and symbol presence).

| Anchor | Resolves | Notes |
|---|---|---|
| `catalog/data/animals/animals.json` (`layer` row) | yes | `starter_head 60`, `daily_feed_kg_per_head 0.11`, `daily_water_l_per_head 0.25`, `daily_product_units_per_head 0.85`, `products [eggs, spent-hens, manure]`; facility `facility_layer_cagefree_barn` is `is_cfo true`, `design_head_capacity 60000` |
| `engine/scenario.ts#LIVESTOCK`, `#STRUCTURES`, `#buildStartingState` | yes | `H-001` layer 60 head, 0 feed/water reserve, 126 d; `LIVESTOCK`/`STRUCTURES` are module-private (consumed by `buildStartingState`) |
| `engine/state/herd-state.ts#HerdState`, `#PoultryBatchState` | yes | `shellQualityPct` at line 433 |
| `engine/livestock-constants.ts#HERD_HOUSING_CAPS` | yes | `layer: 1500` |
| `engine/livestock-reserves.ts#allocateSequentialShares` | yes | **alias** of `allocateProportionalShares` (line 575, `@deprecated`); live allocator is proportional |
| `engine/livestock-reserves.ts#hungerTierForShare`, `#thirstTierForShare`, `#conditionDrift` | yes | tiers `ok/hungry/starving`, `ok/thirsty/parched`; `conditionDrift` reads persisted sufficiency |
| `engine/livestock-ration.ts#SPECIES_RATIONS`, `#evaluateRation`, `#sizeWater` | yes | |
| `engine/species-husbandry.ts#SPECIES_CHORES`, `#registerSpeciesDetail`, `#performSpeciesChore`, `#advanceSpeciesChoresNight`, `#speciesChoreAlerts`, `#eggChoreGrade`, `#EGG_SAFE_STORAGE_TEMP_C` | yes | `eggChoreGrade` is module-private (line 99); `EGG_SAFE_STORAGE_TEMP_C = 7` (line 70) |
| `engine/care.ts#careStatus`, `#herdIsNeglected`, `#penCleaningDueDays`, `#daysSinceBedding` | yes | |
| `engine/poultry.ts#registerPoultryCycle`, `#advanceLayerProgramNight`, `#layerProductionFactor`, `#layerLayMultiplier`, `#startForcedMolt`, `#MOLT_COST_CENTS`, `#LAY_LIGHT_HOURS_MIN`, `#poultryAlerts`, `#poultryNextActions` | yes | `MOLT_COST_CENTS 2500`, `LAY_LIGHT_HOURS_MIN 8`, `STIMULATORY_LIGHT_HOURS 14` |
| `tools/livestock/registry-livestock-sales.ts#eggShellQualityMultiplier`, `#eggHousingPremiumMultiplier`, `#eggLotShellMultiplier` | yes | `eggLotShellMultiplier` is module-private (line 258): B 0.6, C 0.5 |
| `engine/housing.ts#eggPremiumMultiplierFor`, `#checkHousingCapacity`, `#HOUSING_FULL`, `#FENCE_DOWN` | yes | |
| `engine/animal-enterprises.ts#livestockProductLotAmounts` | yes | |
| `engine/livestock-disease.ts#HERD_PATHOGENS`, `#POULTRY_HPAI_ANNUAL_RISK`, `#POULTRY_HPAI_SPECIES`, `#advanceHerdDisease`, `#vaccinateHerd`, `#herdQuarantined` | yes | HPAI annual risk 0.001 |
| `engine/livestock-reportable.ts#REPORTABLE_STANDSTILL_DAYS`, `#insideControlZone`, `#orderStandstill`, `#depopulationPlan`, `#DEPOPULATION_INDEMNITY_RATE` | yes | 30 days, 0.5 indemnity |
| `engine/livestock-movements.ts#issueMovementCertificate`, `#movementEvasionFromHerd` | yes | T7 `unreported` HPAI path |
| `engine/livestock-health.ts#checkLivestockSaleAllowed`, `#withdrawalTicksRemaining` | yes | |
| `engine/livestock-sale-gate.ts#livestockSaleGate`, `#LIVESTOCK_SALE_GATE_CODES`, `#UNREPORTED_MOVEMENT_EVASION_FINE_CENTS` | yes | fine 25 000 c |
| `engine/food-safety.ts#lotConsumptionBlock`, `#UNSOUND_LOT_GRADES` | yes | `contaminated` is in the unsound set |
| `engine/observe-alerts.ts#domainObservationAlerts`, `engine/observe.ts#buildObservation` | yes | |
| `tools/registry/poultry.ts#poultryToolEntries`, `tools/registry/species-husbandry.ts#speciesHusbandryToolEntries` | yes | |
| `engine/livestock-value.ts#removeHeadAndValue`, `engine/ledger.ts#postLedgerEntry`, `engine/scoring.ts#computeNav`, `#forcedLiquidationNav`, `#scoreFarmRun` | yes | |

- Missing anchors: **0**. `lat.md/livestock.md`, `lat.md/livestock-systems.md` exist and cover the layer/egg design; `tool-catalog.md`, `tool-plumbing.md`, `tools.md` used as the implementation map. `lat.md/tests/**` and `.cache/**` excluded; `plans/` and prior audits were not used as current truth.

## Source-derived checks (all `source-verified`)

| Check | Evidence | Result |
|---|---|---|
| Opening flock | `scenario.ts#LIVESTOCK`, catalog `animals.json` | `H-001` layer 60 head, 0 feed/water reserve, 126 d, no `speciesDetail`/`poultryCycle`, confinement default |
| Daily ration / output | `animals.json`; `updateLivestock` | 0.11 kg / 0.25 L / 0.85 egg units per head/day → 6.6 kg, 15 L, 51 units (4.25 dozen)/day at 60 head |
| Reserve sufficiency reads persisted state | `updateLivestock` (`feedSufficiency` from `usableFeedReserveKg`), `herdTickContext` in `livestock-tick-helpers.ts` | yes — not caller labels |
| Starvation effect | `updateLivestock`: `starved` ⇒ `healthPct - 2.5` per tick; `shortfallMortalityRate = (1-feed)*0.02 + (1-water)*0.035` | 0/0 reserve at 60 head is severe: −10 health/day and `ceil(60*0.055)=4` head/tick mortality absent other terms |
| Per-head tiers | `hungerTierForShare`/`thirstTierForShare` ← `tierHeadsNutrition` ← rollup helpers; individual detail forces per-head tables | wired; observation alert side uses generic defaults (F-05) |
| Litter decay and health debit | `advanceSpeciesChoresNight`: `LITTER_DECAY_PER_NIGHT=2`, `< LOW_LITTER_PCT=40` → `LOW_LITTER_HEALTH_PENALTY=2` | verified |
| Brooder band | `advanceSpeciesChoresNight`: `<24` or `>35` → −1; brooder temp expires after 7 d; `herdDiscipline` also applies `assessBrooder` for `daysSinceBirth <= 21` | verified |
| Chore intervals and costs | `SPECIES_CHORES`: brooder 7 d / 900 c, litter 14 d / 1 400 c, collect 1 d / 700 c, mortality_pickup 7 d / 1 200 c | verified |
| `collect_eggs` books only nightly accrual | `performSpeciesChore` draws `productUnits`, caps dozens at `floor(layingHead*0.08)`, writes one `EGG-CHORE-…` lot | verified — no unit minting; the lot has no matching ledger entry (F-02) |
| Overcrowding denominator | `HERD_HOUSING_CAPS.layer = 1500`; `herdWelfare` space score 0 above density 1 and `overstocked` issue above 0.85; `buy_livestock` enforces `HERD_CAPACITY_CAPS.layer = 1500` + `checkHousingCapacity` | cap cannot be raised via tool args |
| Egg grade at collection | `eggChoreGrade` / `eggLotGrade`: shell <80 → B, range → `free-range A`, else A | verified |
| Sale multipliers | `eggShellQualityMultiplier`, `eggHousingPremiumMultiplier` (range 1.12), `eggLotShellMultiplier` (B 0.6, C 0.5) folded once into `settlementStageMultiplier` | verified |
| Cold chain | `advanceSpeciesChoresNight`: warm branch gated on `stored.holdingTempC > EGG_SAFE_STORAGE_TEMP_C`; cold stale at `EGG_STALE_DAYS = 21` | warm branch unreachable through egg writers (F-03) |
| Floor-egg degradation | `floorEggDegradationFor`: grace `FLOOR_EGG_GRACE_DAYS=2`, max age 21, broken ≤60%, contamination ≤50%, union loss; `broodinessSuppressionFor` floor 0.5 | verified |
| Contamination handling | `eggLotContaminationShare`, `lotGradeHoldQuarantineBlock`, `disposeContaminatedEggs` | automation stamps `eggContaminationPct`; manual writers do not (F-01) |
| Disease spread | `advanceHerdDisease` annual hazard → nightly; prevalence seeded `100/head`; `WITHIN_HERD_CONTACT_CAP=2`, quarantine ×0.5, treatment ×0.5; HPAI 0.001/yr always enabled | verified |
| Sale gate uniformity | `livestockSaleGate` used by live sales, `send_to_processing`, `cull_livestock`, `sellLivestockProduct`; `lotFoodSafetyBlock` + `lotSettlementGuard` on product sale; `sharedOutletLotBlock` on alternate outlets | verified — see F-09/F-10 |
| Depopulation indemnity | `depopulationPlan`: 0.5 of removed value, only under an active reportable standstill; `manage_livestock action=depopulate` requires head or `all: true` | verified |
| Duplicate settlement guards | `lastEggCollectYearIndex/Day`, same-tick chore guard, product-unit draw, once-keyed disposal ledgers, once-keyed residue fine, once-keyed evasion fine, inventory quantity checks | verified |
| Egg sale enabling tool | `poultryNextActions` emits `enablingTool: 'manage_livestock action=sell'` for stored eggs | wrong tool: live-head `sellLivestock`; the egg outlet is `sell_product` (F-13) |

## Replay / year-boundary assertions (structural)

1. Night passes compare dates via `yearIndex * 365 + day`; `advanceSpeciesChoresNight` and `advanceLayerProgramNight` therefore continue ageing across day 365 without a reset.
2. No reset exists for `speciesDetail`, `poultryCycle`, `floorEgg*`, `productUnits`, `disease`, `molt*`, `photoperiodHours` or inventory lot `grade`/`storageQuality` in `src/farmbench/engine/`. Storage ageing only writes monotone downgrades (`A→B→C`).
3. `postOnceKeyedLedgerEntry` (disposal) and `hasLedgerOnceKey` (residue fine, evasion fine) make retry/replay idempotent.
4. `depopulationPlan` and `orderStandstill` only read/write persisted `disease`; `advanceDiseaseControlZonesNight` ages the farm-level zone so a depopulated flock cannot lift it.

## Observations / doc-vs-source notes (no change made)

- `lat.md/livestock-systems.md` says `collect_eggs` "books the accrual the nightly layer tick already produced". The code matches on unit minting (it draws existing `productUnits`) and additionally creates an `EGG-CHORE` saleable lot; the tool description in `registry/species-husbandry.ts` still says "counting only, no saleable lot" (F-08).
- The same doc says `collect_eggs` "is itself blocked by an active withdrawal"; that is true for the chore path only — `manage_livestock action=collect` skips the withdrawal check for eggs (F-06).
- The doc says warm-stored eggs step at 7 d / 14 d; the branch exists but is unreachable for eggs because no egg writer stamps `holdingTempC` (F-03).
- `resolveRunConfig` hard-codes `rulesetId: 'realism_v1'` and `livestock: { detail: 'individual' }`; `advanceHerdForTick` passes `poultryHpaiDrawEnabled: true` unconditionally.
- Read-only finding: `tests/unit/w4-poultry.test.ts:92` expects `productUnits` unchanged after `collect_eggs` while the implementation deducts the draw (F-12). Tests were not executed.

## Explicit non-re-probed statement

No runtime probe, fixed-seed dispatcher call, tests, lint, typecheck, `lat check`, full check or live provider was executed in this pass. Every runtime-behaviour claim is derived from the source tree and labelled `source-verified`; the economic result is reported as **not re-probed**.

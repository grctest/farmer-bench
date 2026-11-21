# Stage 3 — Colony management

Feed, water, Varroa treatment, requeening, splitting and repositioning must all be reachable through the single `manage_bees` tool and must change real state.

## Intended behavior (lat.md)

- `lat.md/tool-domains.md#Bee and apiary actions` names `manageBeesWater`, `manageBeesFeed`, `manageBeesTreat`, `manageBeesRequeue`, `manageBeesSplit`, `manageBeesReposition` as the care actions (`src/farmbench/tools/livestock/registry-livestock-bees-actions.ts`).
- `lat.md/livestock.md#Apiary` promises a calibrated winter-loss curve and Varroa economics in `CALIBRATED_APIARY`; unplanned moves cost health through `hiveMoveStress` (`src/farmbench/engine/bees.ts`).
- `lat.md/enterprise-economics.md#Apiary quality` prices extraction labour; care actions themselves are catalog-costed.

## What works now

- **All six actions are routed** by `manageBees` (`registry-livestock-bees.ts:44-51`); aliases `honey_grade`, `extraction_plan`, `dry_storage`, `forage_report`, `buyer_standing` are handled at `:53-66`. No duplicate registration.
- **Feed is a real state + ledger mutation.** `manageBeesFeed` (`registry-livestock-bees-actions.ts:212-346`) consumes a `sugar-syrup` lot, updates `syrupReserveKg`/`syrupReserveValueCents`/`valueCents`, posts an `apiary`/`inventory` ledger entry and returns a live `feedEtaTicks`. Seed-1 probe (after next-morning delivery): `feed B-001 … quantityKg:10` → `OK`, `syrupReserveKg:10`, `feedEtaTicks:122`.
- **Treatment is real and consequential.** `manageBeesTreat` (`:382-624`) consumes a `mite-treatment` dose, starts `miteTreatment`, sets `honeyWithdrawalUntilTick`, supports a `force` path that condemns supers, and docks standing. Probe: `treat B-003` → `OK`, `treatmentCostCents:800`, `treatmentDays:42`, `withdrawalDays:56`, no residue violation when supers are empty. The daily system applies knockdown and cumulative efficacy from catalog values (`bees.ts:627-660`).
- **Requeen and split mutate state and inventory.** `manageBeesRequeue` (`:626-757`) consumes a `requeening` queen and sets `recovering`; `manageBeesSplit` (`:759-991`) halves population/honey and creates a daughter. Probe calls were correctly rejected with reasons (`queenright` cannot requeen; `queenless` cannot split), confirming the guards are live.
- **Reposition is a priced mutation.** Probe: `reposition B-004 → near_bloom` returned `OK`, `placementFactor:1.15`, `costCents:900`, `colonyStressHealthLoss:3`.
- **Move stress and siting hazard are live.** `hiveMoveStress` (`bees.ts:258-281`) charges 3 health for an unplanned move, 1 for a daylight night-move, 0 for a briefed night move; `withHiveMoveStressNotice` (`registry-apiary-upkeep.ts:235-253`) emits a unique notice. A `stock_route`/`water_point` seam triggers `HIVE_STOCK_HAZARD` (`bees.ts:580-603`) with a unique notice id.
- **Watering crash is FIXED (v1 F5).** `manageBeesWater` now copies state (`registry-livestock-bees-actions.ts:369-376`: `const apiary = [...state.apiary]; apiary[colonyIndex] = {...colony, colony:{...colony.colony, waterL:newWater}}`) rather than mutating in place. Seed-1 probe: `water B-002, quantityL:20` → `OK, newWaterL:20`; the following `end_day` completed with no invariant crash.

## What is broken or missing now

1. **Watering is still functionally inert (HF-7).** `waterL` is written only by this handler (`registry-livestock-bees-actions.ts:369-373`); a repository-wide search finds it declared at `src/farmbench/engine/bees.ts:29` but **never read** by any engine system. It has no effect on health, honey, survival or nectar flow. The invariant crash is fixed; the no-op is not.
2. **Calibrated Varroa/winter numbers are still dead (HF-4).** `apiaryWinterSurvivors`, `surplusHoneyRevenueCentsPerHive`, `APIARY_BLOOM_CALENDAR` and `CALIBRATED_APIARY` are only **re-exported** by `bees.ts:3-8` (there is no import/use in the module). Live values come from `src/farmbench/catalog/data/apiary/apiary.json`: `mite_immediate_efficacy:0.83`, `mite_cumulative_efficacy:0.92`, `annual_queen_failure_probability:0.175`. The calibrated winter-loss curve (`calibrated-livestock.ts:280`) and pollination fee band (`:282`, 6,500–9,000¢) are unused.
3. **Winter deficit is assessed on day 60, not at year end (HF-4).** `bees.ts:691-711` applies the deficit when `day === rules.nectar_season_start_day` at night; a colony entering winter after day 240 is penalised on day 60 of the *next* year, after a 365-day run closes. The queenless weekly loss path (`bees.ts:486-487`) does produce visible collapse, but the calibrated winter-loss event does not.
4. **Care state is invisible to orientation (HF-5/HF-11).** No alert reports high mites, due treatment, low feed ETA or a queenless colony; `get_apiary_quality` omits those fields (`foundation.ts:238-246`). The agent must poll `inspect` daily.
5. **`get_bee_treatment_guard` is a pure rule readout.** It returns `{condemns}` from `forcedTreatmentCondemnsLot` (`bees.ts/src/farmbench/tools/livestock/bees.ts:16-20`); acceptable as a guard, but the only bee-specific guard tool.

## Exact fixes

- Consume `colony.waterL` in `createApiarySystem` (`bees.ts:410+`), e.g. a water-shortfall health/nectar factor, or remove `water` from the advertised `manage_bees` description and mark the action read-only in `apiary.ts:38-39`.
- Wire the calibrated band values into `createApiarySystem`: use `apiaryWinterSurvivors` at the spring transition, `CALIBRATED_APIARY` Varroa efficacy/withdrawal and `pollinationContractCentsPerHive` in reporting/settlement, or delete the "calibrated values are live" claim from `lat.md/livestock.md#Apiary`.
- Move the winter-deficit assessment to the actual winter→spring transition (first morning after `nectar_season_end_day` rollover) so a single 365-day run realises losses.
- Add apiary alerts (HF-5 fix) and colony condition fields to `apiaryQuality()` (`foundation.ts:214-248`) so care work is discoverable without per-round `inspect` polling.

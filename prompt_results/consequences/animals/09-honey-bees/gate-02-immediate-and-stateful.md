# Gate 2 - Immediate and stateful

Prompt `09-honey-bees` | Evidence: **source-verified** | Runtime: **not probed**

The first material effect of each trigger must change a persisted colony, lot, contract,
notice or liability field - not only a notice.

## Trace tuple

- **Tool/action and schema**: `manage_bees` (`M/A/E`, generated schema), `clear_honey_residue`
  (`M/A/E`), `sell_product` (livestock domain), `get_apiary_quality` (`*`).
- **Registration and availability predicate**: `manage_bees` always admitted; `sell_product`
  gated by `hasDomain(state,'livestock')` or value-added inventory.
- **Handler**: `registry-livestock-bees.ts#manageBees`; `registry-apiary-contracts.ts#manageApiaryContracts`;
  `registry-apiary-harvest.ts#harvestApiaryHoney`;
  `registry-livestock-bees-actions.ts#manageBeesFeed/Treat/Requeue/Split/Place/Reposition/CleanStorage`;
  `registry-apiary-upkeep.ts#manageApiaryUpkeep`.
- **Engine mutation**: `bees.ts#createApiarySystem` writes the per-tick patches listed below;
  `bees-winter-storage.ts#settleApiaryWinterAndStorage` returns the colony/storage patch.
- **Scheduler/Night caller**: the `apiary` system slot runs every phase; winter assessment
  and winter loss are day-365-night branches.
- **Persisted state**: the fields in Gate 1.
- **Observation/alert**: `apiaryAlerts`, `get_apiary_quality`, `apiaryStorageAlerts`.
- **Recovery action**: see Gate 7.
- **Buyer/disposal gate**: see Gate 8.
- **Ledger/NAV settlement**: `postLedgerEntry` / `postOnceKeyedLedgerEntry`; NAV reads
  `state.apiary[].valueCents` and the honey-grade bucket.
- **Exact source symbols**: cited per row.
- **Evidence class**: source-verified.

## First persisted effect per trigger

| Trigger | First persisted mutation | Exact symbol |
|---|---|---|
| Establish | New `state.apiary[]` entry (`B-<n>`, pop 20,000, health 80, mite 0.1) + `apiary` debit/cash credit 25,000 + `apiaryColonyHighWater` | `registry-livestock-bees.ts#manageBeesCore`; `apiary-gates.ts#allocateColonyId` |
| Feed | `syrupReserveKg`/`ValueCents` up, `forageDearthTicks` 0, inventory lot down, `apiary` debit/inventory credit | `registry-livestock-bees-actions.ts#manageBeesFeed` |
| Treat | `colony.miteLevel` knockdown, `miteTreatment` record, `honeyWithdrawalUntilTick`, optional `chemicalResidueViolation`/`buyerStanding`; dose lot down | `#manageBeesTreat` |
| Requeen | `queenStatus:'recovering'`, `requeenUntilTick`, `queenPopulationRecoveryCap`, queen lot down | `#manageBeesRequeue` |
| Split | Parent population/honey/syrup/value halved; daughter `B-<n>` queenless; high-water updated; split lot down | `#manageBeesSplit`; `apiary-gates.ts#allocateColonyId` |
| Reposition/place | `placement`, `placementFactor`, `placementConfigured`, `geographyBasis`, seam (`fieldId`, `siteKind`, `standPlanId`, `standId`, `waterCheckPassed`), optional health loss and move fee | `#manageBeesPlace`, `#manageBeesReposition`; `registry-apiary-upkeep.ts#parseHiveBriefing` |
| Harvest | Honey lot (`HNY-*`) with grade/hold, colony `honeyKg` down, `lastHoneyHarvest*`, `buyerStanding`, `chainAudit`; ledger inventory/livestock_sales + labor/cash | `registry-apiary-harvest.ts#harvestApiaryHoney` |
| Contract accept | `apiaryContracts[]` accepted record, seams `fieldId`, deposit ledger (`cash` debit / `custom_work` credit) | `registry-apiary-contracts.ts#manageApiaryContracts` |
| Contract settle | `status:'settled'`, `fulfilledColonies`, `settlementCents`, `settlementKind`, `feeFactor`, `bloomOverlapDays`, `deliveryBasis`; income/expense posting | `bees.ts#createApiarySystem` |
| Winter tick | Honey/syrup consumed, `winterFeedDeficitKg`, `starvationTicks`, health/population, `smokeTaintPct`, `storageTempC/HumidityPct/Days`, `honeyGrade/storedGrade`, `storageLossPct`, `valueCents` | `bees.ts#createApiarySystem`; `bees-winter-storage.ts#settleApiaryWinterAndStorage` |
| Winter loss | Colonies removed, `winterLossAppliedYearIndex`, `springSurvivors`, `APIARY_WINTER_LOSS` notice, `losses`/`apiary` write-off, contract cancellation/refund | `bees.ts#createApiarySystem` |
| Dearth | `forageDearthTicks` up, health `-0.25*(1-bloomMultiplier)`, population `*0.999` after grace | `bees.ts#createApiarySystem`; `apiary-gates.ts#FORAGE_DEARTH_GRACE_TICKS` |
| Mite damage | `miteLevel` up, health `-0.5`/tick above 0.5 (or `+1` at/below) | `bees.ts#updateColony`; `bees-mite-constants.ts#MITE_HEALTH_DEBIT_THRESHOLD` |
| Queen failure | `queenStatus:'queenless'` at day 30/120/240 morning draws; population falls weekly | `bees.ts#createApiarySystem` |
| Drift | Colony health `-5`, `lastDriftExposureOrdinal`, `driftExposureFactor`; beekeeper complaints/standing; `BEEKEEPER_FALLOUT` notice | `bees.ts#createApiarySystem`; `apiary-quality.ts#beekeeperFallout` |
| Siting hazard | `sitingHazardFactor`, health debit, herd `healthPct` debit, `HIVE_STOCK_HAZARD`/`HIVE_WATER_HAZARD` notice | `apiary-quality.ts#assessHiveSiting`; `bees.ts#createApiarySystem` |
| Storage | `storageDays/TempC/HumidityPct`, `storedGrade`, `storageLossPct`, `honeyGrade` | `apiary-quality.ts#advanceHoneyStorage`, `#apiaryStorageQuality` |
| Smoke | `smokeTaintPct` up, small health debit | `bees-winter-storage.ts#settleApiaryWinterAndStorage` |

## Mandatory failure matrix - stateful verdicts

- **Breakdown**: no apiary equipment/stand condition exists, so there is no breakdown state to
  mutate. **Gap.**
- **Misuse**: skipping feed/water/treat changes persisted health/population/mite/feed; an
  unplanned move persists a health loss and `HIVE_MOVE_STRESS` notice; a `stock_route` seam
  persists a herd health debit. Reachable.
- **Wrong configuration**: caller-supplied grade/moisture/price/standing counters are echoed
  in `ignoredArgs` and never persisted; a colony reserved for pollination refuses disposal,
  sale and split until the contract is cancelled. Reachable.
- **Contamination**: smoke, wet storage and forced treatment set persisted taint/residue and
  grade; pesticide drift sets no residue (see Gate 4). **Partial.**
- **Fire**: no apiary fire state, notice or liability. **Gap.**
- **Spill**: no apiary spill record. **Gap.**
- **Structural**: no hive structure. **Gap.**
- **Safety**: neighbour standing and herd health persist; no apiary worker injury record.
  **Partial.**

Result: **PASS** - every trigger that exists mutates persisted state; fire, spill, structural
and hive-breakdown consequences do not exist and are recorded as gaps.

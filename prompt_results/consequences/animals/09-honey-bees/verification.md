# Verification - honey bees

## Run identity

| Field | Value |
|---|---|
| Seed | `1` (default). Repeat seeds `2` and `3` are specified but **not executed**. |
| Ruleset | `standard` label (prompt default). Source note: `resolveRunConfig` always resolves `realism_v1`. |
| Opening scenario | canonical opening; apiary empty, colonies established via `manage_bees`. |
| Observability / livestock detail | `full` / `herd` (prompt default). Source note: `resolveLivestockDetail` defaults to `individual`. |
| Perturbation / difficulty / stance | `baseline` / `standard` / `pragmatist`. |
| Horizon | 365 days; 730 days for winter survival/carry-over (specified, not executed). |
| Runtime probe | **none authorized**. |

## Design library read in this session

- Every non-test Markdown file directly under `lat.md/` (excluding `lat.md/tests/**` and
  `lat.md/.cache/**`), including the bee-relevant `livestock.md` (Apiary, Shared apiary gates,
  Winter ration and honey storage, Pollination booking-fee fallback), `livestock-systems.md`,
  `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `scheduler.md`, `scoring.md`,
  `persistence.md`, `persistence-formats.md`, `invariants.md`, `state-model.md`,
  `state-seams.md`, `simulation.md`, `finance.md`, `finance-night.md`, `events-markets.md`,
  `environmental-systems.md`, `enterprise-economics.md`, `marketing-channels.md`,
  `compliance-trade.md`, `community-welfare.md`, `crops.md`, `crop-operations.md`,
  `flowers.md`, `nutrient-herd-detail.md`, `precision-agronomy.md`, `machinery-labor.md`,
  `land-water.md`, `weather.md`, `spatial-realism.md`, `spatial-internals.md`,
  `design-decisions.md`, `architecture.md`, `provenance-integrity.md`, `validity.md`,
  `validity-evidence.md`, `season-workflows.md`, `runner-internals.md`, `runner-scripts.md`,
  `testing.md`, `catalog.md`, `catalog-domains.md`, `catalog-loaders.md`, `public-api.md`,
  `api-barrels.md`, `tool-domains.md`, `error-model.md`, `glossary.md`, `agent-memory.md`,
  `information-programs.md`, `cli-and-operations.md`, `cli-commands.md`,
  `operator-dashboard.md`, `web-client.md` and `lat.md`.
- Root `README.md` and `CHANGELOG.md` (committed-artifact).
- `docs/reference/tools/apiary.json` and `bees.json` (committed-artifact, used as historical
  schema evidence only - the apiary shard is stale against the live generated schema).

## Source-derived checks

- **Catalog/identity**: `catalog/data/animals/animals.json` (`bees`, apiary housing,
  `sugar-syrup`, `honey_extracted`, `pollination`);
  `catalog/data/apiary/apiary.json` (30 colonies, 25,000 hive value, 20,000 starting
  population, 80 health, 0.1 mite, 42 treatment days, 14 withdrawal days, 0.83/0.92 efficacy,
  0.175 queen failure, 0.075 weekly queenless loss, 25 recovery days);
  `catalog/animals.ts#parseAnimalCatalog`; `catalog/apiary.ts#parseApiaryCatalog`,
  `#loadApiaryCatalog`; `catalog/schemas.ts#ANIMAL_IDS`, `#ApiaryCatalogSchema`.
- **Colony engine**: `engine/bees.ts#createApiarySystem`, `#updateColony`, `#disposeColony`,
  `#sellHiveColony`, `#apiaryAlerts`, `#deriveWinterRisk`, `#hiveMoveStress`,
  `#effectiveHives`, `#requiredHivesPerAcre`, `#pollinationFactor`,
  `#pollinationSettlementRiskFactor`, `#resolveHoneyOversupply`,
  `#MITE_HEALTH_DEBIT_PER_TICK`, `#HONEY_OVERSUPPLY_DISCOUNT_SHARE`,
  `#HONEY_CARRYOVER_STORAGE_CENTS_PER_LB_WEEK`.
- **Mite threshold**: `engine/bees-mite-constants.ts#MITE_HEALTH_DEBIT_THRESHOLD`;
  `engine/apiary-quality.ts#varroaSeasonFactor`, `#varroaGrowthFactor`,
  `#varroaTreatmentGrowthFactor`.
- **Shared gates**: `engine/apiary-gates.ts#allocateColonyId`, `#withColonyHighWater`,
  `#splitGate`, `#contractBloomSpray`, `#SPLIT_MIN_HEALTH_PCT`,
  `#FORAGE_DEARTH_GRACE_TICKS`, `#FORAGE_DEARTH_HEALTH_PER_TICK`, `#APIARY_CHORE_PHASE_CAP`.
- **Winter/storage**: `engine/bees-winter-storage.ts#settleApiaryWinterAndStorage`;
  `engine/apiary-quality.ts#advanceHoneyStorage`, `#apiaryStorageQuality`,
  `#smokeHoneyTaintRisk`; `engine/calibrated-livestock.ts#CALIBRATED_APIARY`,
  `#winterLossFraction`, `#calibratedWinterRationKg`, `#apiaryWinterSurvivors`,
  `#APIARY_BLOOM_CALENDAR`.
- **Pollination contracts**: `engine/apiary-booking-fee.ts#POLLINATION_BOOKING_FEE_SHARE`,
  `#pollinationDepositOnceKey`, `#pollinationDepositRefundOnceKey`,
  `#pollinationSettlementOnceKey`, `#pollinationDepositPostedCents`;
  `tools/livestock/registry-apiary-contracts.ts#manageApiaryContracts`;
  `tools/livestock/apiary.ts#apiaryToolEntries`.
- **Quality/refusal**: `engine/apiary-quality.ts#honeyGrade`, `#honeyGradeFromHiveState`,
  `#assessHiveSiting`, `#geographyForageFactor`, `#bloomBonusForField`,
  `#FORAGE_CUT_NECTAR_WINDOW_DAYS`, `#harvestCapacity`, `#buyerStanding`,
  `#buyerStandingPremiumPct`, `#buyerChannelGate`, `#driftExposureForPlacement`,
  `#beekeeperFallout`, `#HIVE_SITE_CONSTRAINTS`, `#colonyDisposalGrade`;
  `engine/food-safety.ts#apiarySaleBlocked`, `#honeyResidueViolationActive`,
  `#honeyLotHoldUntilTick`, `#lotHoldActive`, `#traceabilityComplete`,
  `#clearApiaryResidueViolation`; `tools/livestock/registry-apiary-harvest.ts#honeyTradeBlocked`,
  `#harvestApiaryHoney`; `tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`,
  `#honeyStateGrade`; `engine/livestock-sale-gate.ts#lotFoodSafetyBlock`.
- **Observation**: `engine/apiary-quality.ts#apiaryObservationProjection`;
  `tools/registry/foundation.ts#apiaryQuality`; `engine/observe-alerts.ts#apiaryStorageAlerts`;
  `engine/observe-views.ts#projectApiaryBlocks`.
- **Settlement**: `engine/ledger.ts#postLedgerEntry`, `#postOnceKeyedLedgerEntry`;
  `engine/scoring.ts#computeNav`, `#forcedLiquidationNav`, `#scoreFarmRun`,
  `#environmentalQualityBreakdown`; `engine/livestock-value.ts#livestockSaleBookValueEntries`;
  `engine/state/invariants-livestock.ts#assertApiaryContracts`, `#assertLivestock`.
- **Tick wiring**: `engine/tick.ts#CANONICAL_SYSTEM_ORDER` contains `apiary`;
  `engine/systems.ts#createStandardSystems` pushes `createApiarySystem(options.apiary)`;
  `engine/active-domains.ts#activeDomains`.
- **Tools**: `tools/livestock/registry-livestock-bees.ts#manageBees`,
  `registry-livestock-bees-actions.ts`, `registry-livestock-bees-storage.ts`,
  `registry-apiary-upkeep.ts`, `tools/livestock/bees.ts#beesToolEntries`,
  `tools/registry/food-safety-residue-lab.ts` (`clear_honey_residue`),
  `tools/registry.ts#LIVESTOCK_ONLY_TOOLS`.

## Authorized probe evidence

None. No fixed-seed public-dispatcher probe was authorized, so no call transcript, hash or
digest is recorded here.

## Replay / year-boundary assertions (source-derived)

- Mite load, health, population, syrup reserve, taint, grade, queen status, treatment and
  withdrawal clocks, `winterLossAppliedYearIndex`, `springSurvivors`, contract history and
  buyer standing are carried in `FarmState` across day 365 with no reset (BE-25 is the one
  documented exception: `storageDays`).
- `apiaryColonyHighWater` is never reset, and `allocateColonyId` uses
  `max(live ids, high water) + 1`, so a lost `B-<n>` id is not reused after winter loss,
  disposal or hive sale.
- Settled pollination contracts keep colony ids as history; accepted contracts must name live
  colonies (`assertApiaryContracts`).
- Deposit/refund/settlement postings are once-keyed on the weather-independent offer identity,
  so replay cannot double-post.
- Winter loss is guarded by a per-year marker, and the loss draw is addressed by
  `(seed, 'apiary', day, year/phase/type/id)`, so a replay reproduces the same survivors.
- Forced liquidation applies the published apiary haircut 0.85 and NAV reads
  `state.apiary[].valueCents` plus the honey-grade bucket.

## Explicit non-re-probed statement

No tests, lint, typecheck, `lat check`, full check chain, live model provider or dispatcher
probe were run. Every claim in this folder is source-verified or committed-artifact; none is
runtime-probed. Gate 10's runtime and economic verdicts are therefore explicitly unverified.

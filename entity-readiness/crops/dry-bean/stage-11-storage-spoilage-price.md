# Stage 11 — Storage: ideal conditions, rot by condition, spoilage-to-price

Dry, cool, clean, aerated storage and Night rot are live for bushel grain lots; the dry-bean `storage_sensitive` flag and 35 °C drying-air ceiling — the two crop-specific hazards the prompt foregrounds — are not live branches.

## Evidence matrix

| Claim | Evidence class | Status | Source |
|---|---|---|---|
| 15% safe, 0.015 gal/bu/point propane, 60 lb/bu profile | committed-artifact | PASS | `grain-handling.json:160-179` |
| `safeStorageMoisture`, `estimateDrying`, `planDryerBatch`, `aerationEquilibriumMoisturePct` live | source-verified | PASS | `drying.ts:68-75,79-128,470-514,515-530`; `storage.ts:416-422,597-636,871-1009` |
| `advanceStoredCropQuality`, `grainGradeAfterStorageDays` live | source-verified | PASS | `crop-quality.ts:465-511,900-919`; `agronomy.ts:1365` |
| `grainNightShrinkLoss`, `binSpoilageLossBu`, `binMixingSpoilageShare`, `siloHeatingRisk`, `advanceWetHoldingClocks` run at Night and feed price | source-verified | PASS | `drying.ts:236-304`; `storage-logistics.ts:547-655`; `market-system.ts:231-373` |
| Bin prep 180 days, 0.6/0.45/1.0 multipliers, 2-point mixing limit | source-verified | PASS | `storage-logistics.ts:148-211,547`; `storage.ts:225-294` |
| Mycotoxin index → sample grade at sale | source-verified | PASS | `drying.ts:560-585`; `sell-spot:381-432`; `logistics.ts:1163` |
| Drying is dry-matter conserving | source-verified | PASS | `drying.ts#estimateDrying:96-98`; `dryGrainLot:335-376` |
| Heat damage only above stated 35 °C ceiling | source-verified | **FAIL (DB-02)** | `drying.ts#heatDamageShare:767-779` threshold 60 °C; `storage.ts:439` caller-controlled; `Math.min(35,…)` at `drying.ts:529` is an EMC clamp |
| `storage_sensitive` flag drives spoilage/grading | source-verified | **FAIL (DB-01)** | `dry_bean.json:72`; only schema literal at `schemas.ts:223`; Night shrink keys on `unit === 'bu'` (`market-system.ts:294`) |
| Wet-holding clock counts down at harvest | source-verified | **FAIL (DB-09)** | `drying.ts#wetHoldingClockAtHarvest:606-639` called only from `storage.ts:1288` (`store_grain` bin entry), not `crop-completion.ts` |

## Full trace

- **Public tool/action + exact schema.** `manage_storage` (domain `storage`, phase `M/A/E`) dispatches `prep_bin`, `enter_bin`, `dry_batch`/`dry`, `aerate`, `move`, `estimate` (`storage.ts:1018-1045`); `store_grain` (phase `M/A/E`) assigns lots to bushel structures and stamps wet-holding clock (`storage.ts:1047-1314`); `get_storage_status` (phase `*`, read-only) publishes per-lot risk (`observability.ts:123-177`). `dryingTempC`, `exposureHours`, `airflowHours` admitted via fallback keys (`input-schema-fallbacks.ts:123,687`).
- **Registration/availability predicate.** Single registrations; `store_grain` requires a real lot and bushel structure, rejects root products with redirect (`storage.ts:874-882`); no hidden prerequisite.
- **Handler.** `dryBatch` calls `planDryerBatch` first, dries accepted bushels with `dryGrainLot`, applies caller `dryingTempC`-derived `heatDamageShare`, posts a storage→cash ledger entry for the drying fee, and records `ignoredArgs` for capacity/rate overrides (`storage.ts:400-506`). `aerateStorage` uses seeded air and `aerateGrainLot` (`storage.ts:597-636`). `storeGrain` stamps `wetHoldingHours/wetHoldingLimitHours` from the grain profile.
- **Engine mutation.** Lot `quantity`, `valueCents`, `moisturePct`, `grade`, `dryingFeePaidCents`, `heatDamageShare`, `storageStructureId`, wet-holding clock, `storageQuality`; structure `lastBinPrepYearIndex`, `binBaited`.
- **Scheduler/Night caller.** `createMarketSystem` advances wet-holding clocks each phase and, at Night, applies `grainNightShrinkLoss`, silo-heating notices and grade aging (`market-system.ts:231-373`); `createAgronomySystem` calls `advanceStoredCropQuality` (`agronomy.ts:1365`).
- **Persisted state + invariants.** Lot and structure fields survive ticks/year boundary; `assertStateInvariants` enforces wet-clock completeness, structure unit match and capacity (`invariants.ts:370-420`).
- **Observation/alert.** `get_storage_status` publishes `mycotoxinRiskIndex`, `siloHeatingRisk`, `nextDaySpoilagePct`, `sampleGradeSuspected`, `equilibriumMoisturePct`; Night notices `WET_HOLDING_LIMIT` and `SILO_HEATING` (`market-system.ts:237-250,342-349`).
- **Ledger/NAV settlement.** Drying fee posts `storage`/`cash`; shrink reduces lot `valueCents`, and `settledLotPriceCents` pays the persisted grade at sale (`sell-spot:397-432`); inventory NAV uses lot value (`scoring.ts:452-454`).
- **Exact source symbols.** `engine/drying.ts#safeStorageMoisture#estimateDrying#grainNightShrinkLoss#dryGrainLot#planDryerBatch#aerationEquilibriumMoisturePct#mycotoxinRiskIndex#wetHoldingClockAtHarvest#heatDamageShare#grainStorageRiskReadout`, `engine/storage-logistics.ts#binPrepSpoilageMultiplier#advanceWetHoldingClocks#siloHeatingRisk#binMixingSpoilageShare#binSpoilageLossBu`, `engine/crop-quality.ts#advanceStoredCropQuality#grainGradeAfterStorageDays`, `engine/market-system.ts#runMarketSystem`.
- **Evidence class.** Engine wiring: source-verified. Profile values: committed-artifact. The 35 °C text is a catalog note, not an executable threshold. Runtime not re-probed.

## Gate notes

Exposed/Reachable/Executed/Observable/Settled/Repeatable PASS; Effective **PARTIAL** (DB-01, DB-02, DB-09).

## Stage verdict

**Partially functional.** Storage rot reaches NAV and price through real Night physics, but the two explicitly dry-bean-specific fragility controls are advisory or absent.

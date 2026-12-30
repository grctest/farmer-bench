# Stage 5 — Wet-grain risk

Goal: follow `advanceWetHoldingClocks`, `mycotoxinRiskIndex`, `siloHeatingRisk`, bin preparation/mixing and Night shrink through `createMarketSystem`; verify warm/wet warnings precede loss, stored and staged lots are handled differently, quantity/value shrink posts once, and a dried lot is not billed elevator drying again.

Evidence basis: `source-verified`. seed: not run; rulesetId: `realism_v1`; opening: default `buildStartingState`; horizon: 365 days.

## Public surface

| Surface | Registration | Phase |
|---|---|---|
| `get_storage_status` (risk view) | `observabilityToolEntries` 1.4 | `*` |
| `manage_storage action=prep_bin` / `bait` / `bin_prep_status` | `storageToolEntries` 25 | `M/A/E` |
| `settle_elevator` / `sell_spot` (consumers of the risk/grade) | `logisticsToolEntries` 54; `sellSpotToolEntries` 22 | `M/A/E` / `E` |
| Night pass | `createMarketSystem` | night tick |

## Gate evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass — risk is exposed through reads and notices; the Night system is engine-internal | `getStorageStatus`; `createMarketSystem` |
| Executed — wet clock | Pass — every phase advances `wetHoldingHours` by the phase window (`elapsedHours`); crossing the limit emits `WET_HOLDING_LIMIT`; only lots holding a clock are touched | `storage-logistics.ts#advanceWetHoldingClocks`; `createMarketSystem` |
| Executed — warm/wet predicate | Pass — `siloHeatingRisk(moisture, grainTemperatureC, wetHoldingHours, oilseed)` thresholds: grain 20% / 20 °C / 24 h, oilseed 15% / 15 °C / 12 h | `storage-logistics.ts#siloHeatingRisk`; `#SILO_HEATING_GRAIN_THRESHOLDS`; `#SILO_HEATING_OILSEED_THRESHOLDS` |
| Executed — mycotoxin | Pass — `mycotoxinRiskIndex(moisture, temp, hours, context)`; catalog-profile coefficient; aeration equilibrium can only lower the effective moisture; field DON composes via `donAdjustedMycotoxinRisk` | `drying.ts#mycotoxinRiskIndex`; `#mycotoxinCoefficientForProfile`; `#mycotoxinRiskContextForLot` |
| Executed — sample grade | Pass — at `SAMPLE_GRADE_MYCOTOXIN_THRESHOLD = 50`, `effectiveGradeForLot` returns `sample` at every outlet | `drying.ts#effectiveGradeForLot` |
| Executed — warnings precede loss | Pass — heating notice and `wetHoldingLimitsReached` notice are emitted before the shrink ledger post in the same Night pass; the status readout also flags `wet_holding`/`wet_limit_exceeded`/`heating` before Night | `createMarketSystem`; `drying.ts#grainStorageRiskReadout` |
| Executed — stored vs staged | Pass — `stagedOutdoor` = not stored, unknown structure, or unit mismatch; `grainNightShrinkLoss` uses `wetBinSpoilageBu` for wet-bin lots, `openAirExposureLossBu` for staged, `grainQualityDecayBu` for unprepped bins, `binSpoilageLossBu` otherwise; co-stored spread adds `binMixingSpoilageShare` | `drying.ts#grainNightShrinkLossBase`; `#grainNightShrinkLoss`; `storage-logistics.ts#binMixingSpoilageShare` |
| Executed — bin prep | Pass — `binPrepSpoilageMultiplier` (prepped 0.6 / baited 0.45 / unprepped 1.0); `prep_bin`, `bait`, `bin_prep_status` mutate/read the record | `storage-logistics.ts#binPrepSpoilageMultiplier`; `storage.ts` `prepBin`/`bait`/`binPrepStatus` |
| Executed — co-storage risk | Pass — `applyCoStoredRiskIndexesNight` stamps sorted, clamped mate indexes on bin-linked lots; `coStoredMycotoxinRisk` uplifts; `transferGrainLot` / `clearCoStorageStamps` clear stale stamps; isolation is the paid recovery | `drying.ts#applyCoStoredRiskIndexesNight`; `#coStoredContagionUplift`; `storage-logistics.ts#clearCoStorageStamps` |
| Shrink posts once | Pass — one Night pass per day; `postMarketRealizedLoss` posts `storage` and `heating` once per tick with the matched inventory credit | `market-system.ts#createMarketSystem`; `postMarketRealizedLoss` |
| Dried lot not re-billed | Pass — `dryingFeePaidCents` accumulates in `dryGrainLot`; `wetLotSettlementAdjustment` credits it once and caps at the gross fee; a lot dried to/below the drying gate has `points = 0` so the elevator charges nothing | `drying.ts#dryGrainLot`; `market-sale-paths.ts#wetLotSettlementAdjustment`; `logistics.ts#settle_elevator` |
| Quantity/value consistency | Pass — `quantity = max(0, quantity − wetLoss − heatingLoss)`, `valueCents = round(quantity × unitValue)`, grade aged by storage loss and mixing | `createMarketSystem` Night map |
| Observation | Pass — `SILO_HEATING` notice carries `realizedLossCents` and `enablingTool: manage_storage`; `WET_HOLDING_LIMIT` names the lot and limit; storage alert names aeration | `createMarketSystem`; `observe-alerts.ts#storageAerationAlerts` |
| Invariants | Pass — `assertStateInvariants` includes the drying-batch queue; storage quantities stay safe integers | `src/farmbench/engine/state/invariants.ts` |
| **Status band drift** | **GAP (Low, DD-04)** — `grainStorageRiskReadout.status` uses a hard-coded `moisturePct > 15` rather than the crop's catalog safe ceiling (soybean 13%) | `drying.ts#grainStorageRiskReadout` |

## Complete trace

1. Harvest stamps the wet clock (`withWetHoldingClockAtHarvest`) only when the lot is above the catalog safe ceiling and a short-term holding window exists.
2. Each phase: `advanceWetHoldingClocks(next.inventory, elapsedHours)` adds the phase window to `wetHoldingHours`; crossing the limit records `limitsReached`.
3. Night tick (`createMarketSystem`, `clock.phase === 'night'`):
   - `advanceWetHoldingClocks` → `expireAerationEquilibria` → `WET_HOLDING_LIMIT` notices.
   - Per-lot: `binPrepSpoilageMultiplier`, `binMixingSpreadPct`, `stagedOutdoor`, `siloHeatingRisk`, `grainNightShrinkLoss`, `siloHeatingLossBu`.
   - `quantity` shrunk; `valueCents` re-derived; `grainGradeAfterAging` + `settlementGradeAfterStorage`; `storageQuality.storageLossPct` persisted for non-storability lots.
   - `ageStoredGrainGradesNight`, `applyCoStoredRiskIndexesNight`.
   - `postMarketRealizedLoss(storage)` and `postMarketRealizedLoss(heating)` — one ledger pair each per night.
4. Sale: `settledLotPriceCents`/`effectiveGradeForLot`/`wetLotSettlementAdjustment` read the same persisted truth (moisture, wet hours, bin temp, DON, co-storage mates, aeration equilibrium).

## Stage verdict

**Fully functional** (source-verified) for the risk/shrink loop: clocks, mycotoxin, heating, mixing, prep, staged vs stored, single-night shrink and the "don't double-bill drying" seam all trace to live callers. The Low status-band drift (DD-04) is cosmetic to the observation.

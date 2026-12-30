# Stage 11 — Storage: ideal conditions, rot by condition, spoilage-to-price

## Scope

Safe storage 12–13%; prep/bait bin multipliers (fresh 180 d; prepped 0.6,
baited 0.45, unprepped 1.0); moisture spread mixing limit; aeration to
equilibrium; wet holding clock; `grainNightShrinkLoss`, `binSpoilageLossBu`,
`siloHeatingRisk` (>~20% and 20 °C), `binMixingSpoilageShare`,
`mycotoxinRiskIndex`/DON; `safeStorageMoisture`, `estimateDrying`,
`planDryerBatch`, `aerationEquilibriumMoisturePct`, `advanceStoredCropQuality`,
`grainGradeAfterStorageDays`, `advanceWetHoldingClocks`,
`storageCapacityAvailable` at Night feeding `settledLotPriceCents`.

## Evidence matrix

| Gate | Result | Evidence (source-verified) |
|---|---|---|
| Exposed | pass | `manage_storage` (estimate, prep_bin, enter_bin, dry, dry_batch, aerate, move, set_drying_temp, refuel_dryer, bait, bin_prep_status, clean_bin, assign_bin_observer), `get_storage_status`. |
| Reachable | pass | `enter_bin` asserts capacity (`storageCapacityAvailable`), dry/air requires a grain lot and dryer/fan; `bait` requires a structure. |
| Executed | pass | `storage.ts` handlers call drying/storage helpers; Night `market-system.ts` calls `grainNightShrinkLoss`, `advanceStoredCropQuality`, `advanceWetHoldingClocks`, `applyCoStoredRiskIndexesNight`; `siloHeatingRisk` in `storage-logistics.ts`. |
| Effective | pass | Wet/warm lots lose bushels (`grainNightShrinkLoss`, `binSpoilageLossBu`), heat (`siloHeatingRisk`), and germination (`germinationDecayPctPer30Days`, `advanceStoredCropQuality` downgrades malting→feed below 95), raising `mycotoxinRiskIndex` toward `sample`; `storage_sensitive` (barley) multiplies shrink 1.25× and age 1.5×; `settledLotPriceCents` reads persisted lot moisture/grade/DON/mycotoxin. |
| Observable | pass | `get_storage_status` publishes grain temperature (recorded or provisional label), air source, mycotoxin risk, heating, aeration target, aeration alert naming `manage_storage`; `cropQualityOutlook` publishes germination decay and storability for barley. |
| Settled / durable | pass | Grain shrink consumes inventory each Night; `assertDryingBatchState` invariants; dryer once-keys; wet clock persists. |
| Repeatable / economical | not probed | No fixed-seed run. |

## Loop trace

| Link | Source |
|---|---|
| Tool / action | `manage_storage` (`prep_bin`, `enter_bin`, `dry_batch`, `aerate`, `bait`), `get_storage_status` |
| Schema | structureId, lotId, targetMoisturePct, availableHours, fan hours, aeration air; caller rates echoed ignored |
| Registration | `tools/registry/storage.ts` order 25; `observability.ts` (`get_storage_status`) |
| Availability | structure/bin capacity, dryer/fan service state, grain lot with handling profile |
| Handler | `drying.ts` (`planDryerBatch`, `dryGrainLot`, `aerateGrainLot`, `estimateDrying`), `storage-logistics.ts` (`prep`, `bait`, `transferGrainLot`, `siloHeatingRisk`) |
| Engine mutation | lot moisture, quantity, book value, grade, germination, wet hours, aeration stamp, `dryingBatches` |
| Scheduler / Night | `market-system.ts` Night: `grainNightShrinkLoss`, `advanceStoredCropQuality`, `advanceWetHoldingClocks`, `applyCoStoredRiskIndexesNight`; `storage-logistics.ts#advanceStoragePestsNight` |
| Persisted state | `lot.moisturePct`, `lot.germinationPct`, `lot.grade`, `lot.wetHoldingHours`, `lot.storageQuality`, `lot.heatDamageApplied`, `storage.prepStatus` |
| Observation / alerts | `get_storage_status`, aeration alert, heating risk, mycotoxin risk, sample-grade suspicion, `cropQualityOutlook` |
| Ledger / NAV | drying fuel/commercial fee; inventory bushel shrink; dryer service; NAV |
| Evidence | `source-verified` |

## Checks and outcomes

- `safeStorageMoisture` reads the catalog band (barley max 13).
- `estimateDrying`/`planDryerBatch` conserve dry matter and cap dryer volume at
  500 bu/h × 10 h; fuel via `dryerBatchFuelGallons`.
- `aerationEquilibriumMoisturePct` computes the equilibrium target; the stamp is
  valid only while crop/moisture/temperature match and expires after
  `AERATION_EQUILIBRIUM_VALID_DAYS`.
- `binMixingSpoilageShare` applies when co-located lots span >2 moisture
  points; `siloHeatingRisk` fires for warm wet lots (~20% / 20 °C); `FAO`
  mycotoxin index driven by moisture/grain temp/wet hours, floor from DON; ≥50
  → `sample` at every outlet.
- `grainGradeAfterStorageDays`: `malting` → `feed` at 180 effective days (120
  days for barley because `storage_sensitive` ×1.5), `sample` at 365.
- Retail price link: `settledLotPriceCents` reads the same persisted lot state
  that the Night pass writes, so spoilage genuinely cuts payable cash.
- **Gap**: malting can only be *lost* in storage, never regained after drying
  (F-01); the 43 °C barley drying ceiling is not enforced by `dry_batch` (F-03).

## Findings

- F-01 (High): no feed→malting re-grade after drying to ≤13.5%.
- F-03 (High): 43 °C drying ceiling not enforced; 60 °C allowed with no heat
  damage.

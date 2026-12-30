# Stage 11 — Storage: ideal conditions, rot by condition, spoilage-to-price

## Scope checked

12–13% safe moisture, ideal 12.5–13%; prep/baited freshness (180 days, 0.6/0.45/1.0
multipliers); bin mixing spread; wet holding clocks; `grainNightShrinkLoss`,
`binSpoilageLossBu`, `siloHeatingRisk`, `binMixingSpoilageShare`, `mycotoxinRiskIndex`;
`advanceStoredCropQuality`, `grainGradeAfterStorageDays`, `advanceWetHoldingClocks`;
drying dry-matter conservation, heat damage threshold, bin-entry safety gate; 32 lb/bu.

## Evidence matrix

| Gate | Surface | Registration / availability | Handler / mutation | Persisted state | Observation / ledger | Source symbol | Class | Result |
|---|---|---|---|---|---|---|---|---|
| Safe storage band | `manage_storage` | storage phases | `dryingGateForCrop('oats')` safe 12–13%; `safeStorageMoisture` | — | storage readout | `engine/drying.ts#safeStorageMoisture`, `dryingGateForCrop` | source-verified | Pass |
| Drying estimate / batch | `manage_storage dry_batch` | storage | `estimateDrying`, `planDryerBatch`; dry-matter conserving | lot moisture; fuel cost | ledger | `engine/drying.ts#estimateDrying`, `planDryerBatch`, `registry/storage.ts` | source-verified | Pass |
| Heat damage | dry_batch | — | `cropHeatDamageShare` above 60 °C ceiling; `heat_damaged` grade | lot grade | storage readout | `engine/drying.ts#cropHeatDamageShare`, `maxDryingAirTempCForCrop` | source-verified | Pass (shared ceiling; F-09) |
| Bin prep | `manage_storage prep_bin` / `bait` | structures | 180-day fresh window; 0.6 prepped / 0.45 baited / 1.0 unprepped | `lastBinPrep*`, `binBaited` | `bin_prep_status` | `storage-logistics.ts#BIN_PREP_FRESH_DAYS`, `binPrepSpoilageMultiplier` | source-verified | Pass |
| Bin mixing | `manage_storage enter_bin` / `move` | bins | `binMixingDecision` refuses >2 pt spread; `binMixingSpoilageShare` | lot co-location | refusal/readout | `storage-logistics.ts#binMixingDecision`, `binMixingSpoilageShare` | source-verified | Pass |
| Night shrink | Night market-system | all grain lots | `grainNightShrinkLoss` + `binSpoilageLossBu` + prep multiplier; `storage_sensitive` acceleration | lot quantity | ledger `storage` | `engine/drying.ts#grainNightShrinkLoss`, `market-system.ts:686` | source-verified | Pass |
| Wet holding | Night | — | `advanceWetHoldingClocks` counts down; `WET_HOLDING_LIMIT` notice | `wetHoldingHours` | notice | `storage-logistics.ts#advanceWetHoldingClocks` | source-verified | Pass |
| Silo heating | Night | — | `siloHeatingRisk` (>~20% / >20 °C / >24 h, BIN thresholds) + `siloHeatingLossBu` | lot quantity/grade | notice | `storage-logistics.ts#siloHeatingRisk`, `market-system.ts` | source-verified | Pass |
| Mycotoxin / mould | storage + sale | — | `mycotoxinRiskIndex` with oats profile coefficient (32 lb/bu, 12–13% safe); `settlementGradeCapForLot` → `sample` | lot risk/index | sale readout | `drying.ts#mycotoxinRiskIndex`, `mycotoxinCoefficientForProfile` | source-verified | Pass |
| Storage grade decay | Night/agronomy | — | `advanceStoredCropQuality` → `grainGradeAfterStorageDays` | lot grade | lot readout | `crop-quality.ts#advanceStoredCropQuality`, `grainGradeAfterStorageDays` | source-verified | Pass |
| Aeration | `manage_storage aerate` | fan/bin | `aerateGrainLot` → `aerationEquilibriumMoisturePct`; fan hours capped; state-derived air | `aerationEquilibriumStamp` | storage readout | `drying.ts#aerateGrainLot`, `aerationEquilibriumMoisturePct` | source-verified | Pass — the high-airflow path |
| Bin entry safety | `manage_storage enter_bin` | bin | `resolveBinEntrySafety` from persisted probe/harness/observer | `binEntrySafety` | refusal | `engine/bin-entry.ts#resolveBinEntrySafety` | source-verified | Pass |

## End-to-end trace

1. **Exposed** — `manage_storage` exposes estimate, prep_bin, enter_bin, dry/dry_batch,
   aerate, move, bait, bin_prep_status and set_drying_temp.
2. **Reachable** — an agent can prep/baited a bin, dry a wet lot and aerate; a bin entry
   requires state-derived safety, not a caller attestation.
3. **Executed** — the Night market-system calls `advanceWetHoldingClocks`,
   `grainNightShrinkLoss`, `siloHeatingRisk` and `advanceStoredCropQuality`; drying and
   aeration settle through their handlers.
4. **Effective** — wet/warm oats rot fastest: mould coefficient is raised by the 32 lb/bu
   low test weight and 12–13% safe band; prep/baited cut spoilage; mixing spread
   accelerates loss; mycotoxin caps the grade at sample.
5. **Observable** — storage readouts publish moisture, equilibrium, heating risk,
   mycotoxin, prep status, spoilage and the enabling tool.
6. **Settled/durable** — bushel loss, grade change and value flow into the lot and
   settlement; the prep freshness clock and equilibrium stamp persist.
7. **Repeatable** — each season's storage restarts; prep must be refreshed after 180 days.

## Assessment

Source-verified and well wired. The "high airflow" note is backed by the aeration tool
and equilibrium stamp, and the low-test-weight mould coefficient is live. One Low: oats
shares the 60 °C drying ceiling (F-09).

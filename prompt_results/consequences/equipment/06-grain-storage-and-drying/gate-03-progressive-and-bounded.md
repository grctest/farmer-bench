# Gate 3 — Progressive and bounded

## Verdict

**Pass** — every delayed degradation path compounds under explicit clamps and integer rounding; there is no instant reset and no unbounded multiplicative feedback. Evidence class `source-verified`.

## Bounded formulas and clamps

| Path | Formula / clamp | Example bound (1,000 bu corn) | Source |
|---|---|---|---|
| Wet-holding clock | `wetHoldingHours += elapsedHours`; phase windows 6/5/4/9 h = 24 h/day, no cap on accumulated hours | 0 → 24 h after day 1; risk index eventually saturates at 100 | `market-system.ts#advanceWetHoldingClocks`; `clock.ts#PHASE_WINDOWS` |
| Wet-bin spoilage | `round(qty*(1-(1-0.001)^h)*prep)`; `h` charged as `min(24,max(1,wetHoldingHours))` | 24 h ≈ 24 bu/day × prep × failed factor; hard-limited to the 24 h night charge, not the raw total hours | `drying.ts#wetBinSpoilageBu`, `#wetBinNightHours`; `storage-logistics.ts#grainNightShrinkLoss` |
| Neglect / unprepped bin | `round(qty*(1-(1-0.001)^days)*prep)`; prep 0.45/0.6/1.0; failed ×1.25 up to ×2.0 cap | ~1 bu/day at 1,000 bu; failed bin ≈ 1.25 bu/day | `storage-logistics.ts#grainQualityDecayBu`, `#binPrepSpoilageMultiplier`; `infrastructure-assets.ts#FAILED_BIN_SPOILAGE_STEP`, `#failedStorageSpoilageFactor` |
| Silo heating | `siloHeatingLossBu(qty, 1, 0.002, prep)` (`grainQualityDecayBu` with rate 0.002) | 2 bu/night at prep 1.0; 1 bu at baited 0.45; 2.5–3 bu failed | `storage-logistics.ts#SILO_HEATING_LOSS_RATE_PER_DAY`, `#siloHeatingLossBu`; `market-system.ts` heating block |
| Mycotoxin risk | `min(100, max(0, wetness*warmth*hours*coefficient))`, coefficient 0.02 × catalog moisture/test-weight factors, DON floor | At 22% / 25 °C: 24 h = 57.6 (sample), 48 h = 115.2 → 100 | `drying.ts#mycotoxinRiskIndex`, `#MYCOTOXIN_RISK_COEFFICIENT`, `#SAMPLE_GRADE_MYCOTOXIN_THRESHOLD` |
| Storage-day grade decay | `US No.1` → 2 at 60d, 3 at 120d, sample at 240d; `storage_sensitive` ×1.5; 365d malting → feed/sample | deterministic ladder, no instant reset | `crop-quality.ts#grainGradeAfterStorageDays`; `market-system.ts#ageStoredGrainGradesNight` |
| Bin mixing | `share = min(0.25, (spread-2)*0.04)` (0 below 2 pts); `binMixingSpoilageLoss` bounds share 0..0.25 | 8-pt spread = 0.24 share × prep loss in one Night | `storage-logistics.ts#binMixingSpoilageShare`, `#binMixingSpoilageLoss`, `#binMixingDecision` |
| Co-storage contagion | `uplift = min(25, floor2(peak * 0.25))`; own + uplift clamped 100 | 100-risk mate adds 25 max | `drying.ts#CO_STORAGE_CONTAGION_SHARE`, `#CO_STORAGE_CONTAGION_CAP_POINTS`, `#coStoredContagionUplift` |
| Pests | population 0..100; growth 2/night (4 if wet, 0 if baited), spread at ≥40; fresh bait 90 d | 7 wet nights from 0 → 28; 10 wet nights → 40 (spread) | `storage-logistics.ts#MAX_STORAGE_PEST_POPULATION`, `#STORAGE_PEST_NIGHT_GROWTH`, `#STORAGE_PEST_SPREAD_THRESHOLD` |
| Dust load / explosion | dust 0..100 = `(moisture-14)*6` capped 70 +15 wet>24 +10 oilseed; explosion chance ≤5%, condition loss 5..25, lot quantity/value loss ≤10%, liability 25,000¢ | 22% wet lot = 63 dust (refusal); explosion destroys 8.3% of lots, 13 condition pts, 25,000¢ payable | `infrastructure-assets.ts#storageDustLoadPct`, `#applyStorageExplosion`, `#STORAGE_EXPLOSION_MAX_*` |
| Dryer batch | `accepted = min(qty, capacity × min(availableHours, 5000/capacity))`; accepted capped at `MAX_DRYER_BUSHELS_PER_CALL` 5,000 | 6,000 bu lot: 5,000 bu dry + 1,000 bu overflow stays wet; `CAPACITY_EXCEEDED` | `drying.ts#planDryerBatch`, `#MAX_DRYER_BUSHELS_PER_CALL` |
| Heat damage | `cropHeatDamageShare = clamp(((temp-ceiling)/40)*wetness*hours*0.05, 0, 1)` | Dry bean at 60 °C vs 35 °C, 22% moisture, 2 h → ~0.075 share | `drying.ts#cropHeatDamageShare`, `#DRY_BEAN_MAX_DRYING_AIR_TEMP_C` |
| Aeration | equilibrium `4+0.18*RH+(20-temp)*0.02` clamped 4..35; moisture `eq+(cur-eq)*exp(-0.1*h)`; 24 h/day cap; cost 120¢/h | 22% at 24 h → ~15.45%; cost 2,880¢ | `drying.ts#aerationEquilibriumMoisturePct`, `#aeratedMoisturePct`, `#AERATION_MAX_FAN_HOURS_PER_DAY` |

## Monotonicity / no-reset checks

- Night shrink never increases a lot's quantity or value; `Math.max(0, ...)` floors at zero.
- `storageQuality.storageLossPct` accumulates (`+ (loss + heating)/quantity`, capped 0.95) and is only cleared by a genuinely moisture-removing `dry_batch` (documented remedy) or by `clearWetClockIfDry` clearing the wet clock at/under safe moisture.
- `lastMarketGradeAgeOrdinal` prevents multiple grade-age steps on the same tick; `dryingHeatDamageApplies` prevents a second heat haircut unless the pre-dry moisture is strictly wetter.
- Pest bait, prep, and dust sweep are explicit paid resets of a single bounded clock; they are not free and never restore lost quantity.
- Co-storage stamps are recomputed every Night (not additive) and cleared on any bin-membership move (`transferGrainLot` → `clearCoStorageStamps`).
- Worst-case aggregate: one missed aeration night compounds 2.37% wet shrink + 0.2% heating per night plus a sample-grade mycotoxin cap, and overlaps with mixing/contagion without any unbounded escalation.

## Gate record

| Field | Evidence |
|---|---|
| Public tool/action and schema | `manage_storage` (`aerate`, `dry_batch`, `prep_bin`, `bait`, `move`); `enter_bin`; passive Night passage |
| Registration / availability predicate | `storage.ts#storageToolEntries`; M/A/E; active storage domain |
| Handler | `aerateStorage`, `dryBatch`, `prepBin`, `baitStoragePests`, `moveStorageLot` |
| Engine mutation | Clamped decay/spoilage formulas and `wetHoldingHours`/`storageLossPct` accumulation |
| Scheduler / Night caller | `markets` Night storage/heating/grade block; `scheduler` night tail for explosion/pests |
| Persisted state | `wetHoldingHours`, `storageLossPct`, `quantity`, `valueCents`, `grade`, `pestPopulation`, `conditionPct`, `failed`, `dryingBatches` |
| Observation / alert | `get_storage_status`; storage slice; `WET_HOLDING_LIMIT`, `SILO_HEATING`, `STORAGE_DUST_WARNING`, `STORAGE_PEST_SPREAD` |
| Recovery action | Paid prep/bait/clean/aerate/dry/move; no free reset |
| Buyer / disposal gate | `effectiveGradeForLot` → `settledLotPriceCents`; moisture refusal; refusal disposal |
| Ledger / NAV settlement | `losses`/`inventory`, `storage`/`utilities`/`fuel_expense`/`cash`, NAV via `computeNav` |
| Exact source symbol and evidence class | `storage-logistics.ts#grainQualityDecayBu`, `#binMixingSpoilageShare`, `#siloHeatingLossBu`; `drying.ts#wetBinSpoilageBu`, `#mycotoxinRiskIndex`, `#cropHeatDamageShare`; `source-verified` |

## Gate decision

- Progressive and bounded: **Pass** — explicit clamps at both ends, integer-rounded quantities/cents, no instant reset.

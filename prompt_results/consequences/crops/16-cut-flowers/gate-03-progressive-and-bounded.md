# Gate 3 — Progressive and bounded

**Verdict: Functional with one parity defect** (source-verified).

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool / action and schema | Any repeated `end_phase` Night; repeated `harvest_field` / `settle_florist_demand` |
| Registration / availability predicate | Night runs `advanceStoredCropQuality`; cut cycle gate blocks the fifth cut |
| Handler | `flower-quality.ts#advanceFlowerQuality`, `#flowerDecayParameters`, `#flowerDecayProfile`, `#flowerVaseLifeCurve` |
| Engine mutation | `remainingVaseLifeDays = max(0, remaining − days × decayPerDay)`; `turgorPct = clamp(turgor − days × decayPerDay × 3, 0, 100)`; `damagePct = clamp(damage + days × decayPerDay × 2, 0, 100)`; grade index monotonically ratchets to `florist_b` / `florist_c` / `cull`; quantity and `valueCents` written down by `keep = (1 − appliedLoss)/(1 − previousLoss)` where `appliedLoss = clamp((afterIndex − beforeIndex) × 0.01, 0, 0.05)` |
| Scheduler / Night caller | `agronomy.ts:2401` (`advanceStoredCropQuality`), once per Night; `lastFlowerDecayOrdinal` guards double-decay on replay |
| Persisted state | `inventory[].storageQuality.flowerQuality`, `storageLossPct`, `lastFlowerDecayOrdinal`, `quantity`, `valueCents` |
| Observation / alert | `FLOWER_EXPIRY_DEADLINE` when `daysToExpiry <= FLOWER_EXPIRY_WARNING_DAYS (2)`, `FLOWER_EXPIRED` at cull/zero |
| Recovery action | `hold_flowers` (re-cool), `repair_structure`, `sell_direct`, `disposeFlowerLot` |
| Buyer / disposal gate | `settle_florist_demand` refuses `cull`; `flower_cull` buys `cull` at −60 %; disposal 25 c/bunch |
| Ledger / NAV settlement | `valueCents` write-down feeds `computeNav`; no cash moves until sale/disposal |
| Exact source symbol | `advanceFlowerQuality` (`flower-quality.ts`), `flowerDecayParameters`, `NO_COOLER_TEMPERATURE_C = 24`, `NO_COOLER_RH_PCT = 55` |
| Evidence class | `source-verified` |

## Bounds and monotonicity

- Cooler (3.5 °C / 92.5 % RH): `temperaturePenalty = clamp((3.5 − 4) × 0.18, 0, 3) = 0`;
  `humidityPenalty = 0` (RH ≥ 80); `decayPerDay = 1.0`. One vase day and one
  grade step at 35 % / 65 % remaining and zero / 75 % damage thresholds.
- No cooler (24 °C / 55 % RH): `temperaturePenalty = 3`, `humidityPenalty = 0.75`,
  `decayPerDay = 4.75`; initial vase life 7 days (cut flowers) reaches `cull`
  after two Nights and zero vase life after two more.
- A `spoilageFactor` clamped to `[1, 2]` from a failed cooler multiplies the
  rate; grade index only ever increases (`Math.max(index, …)`), so no reset is
  possible within a Night.
- Quantity and `valueCents` write-down is bounded: `appliedLoss` never exceeds
  `0.05` per Night (`targetLoss = clamp(steps × 0.01, 0, 0.05)`), and `keep` is
  ≥ 1 when the loss does not advance.
- Per-cut GDD: a non-final cut resets the stand to `planted`, `gddAccrued = 0`;
  each subsequent cut needs a fresh 325 GDD to re-enter `flowering`.
- Cut counter: `cutsThisYear < expectedCutsPerYear (4)` is enforced at booking,
  zoned fan-out and completion; the fifth cut is rejected (`ZONE_NOT_MATURE` for
  zoned, `CROP_NOT_MATURE` for whole-field).

## Defects

- The zoned flower harvest hard-codes `daysDelayed: 0`
  (`crop-zone-commit.ts:1388`), so the −4/day delayed-cut grade penalty never
  applies on the zoned path (F-02).
- An unheld whole-field lot is stamped with cooler setpoints, so its decay is
  1.0/day rather than 4.75/day (F-01).

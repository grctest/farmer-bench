# Gate 3 — Progressive and bounded

Verdict: **Functional.** Stand, moisture, shatter, mould and grade losses worsen
with exposure inside published clamps and integer settlement; cooling/drying
reduces them monotonically.

Run identity: seed `1`, ruleset `standard`, canonical opening (`F-001`, 40 ac,
two zones), observability `full`, livestock detail `herd`, perturbation
`baseline`, difficulty `standard`, stance `pragmatist`, 365-day horizon
(730-day rollover in gate 5). Evidence `source-verified`; catalog
`committed-artifact`.

## Trace tuple

| Field | Chain |
|---|---|
| Public tool/action and schema | `advance_one_day` / phase ticks (Night), `harvest_field`, `manage_storage` (aerate/dry_batch/prep_bin), `store_grain`, `spray_field`. |
| Registration and availability predicate | `advance_one_day` `*`; `store_grain`/`manage_storage` `M/A/E`; Night pass always runs in `market-system.ts`. |
| Handler | `applyHarvestCompletion`; `manageStorage` actions; `createMarketSystem` Night block. |
| Engine mutation | `standingShatterPct` / `shatterLossFactor` accrue on the stand; `estimateFieldHarvestMoisturePct` rewets/dries; `moistureCoupledHarvestLossPct` adds delay loss; `grainNightShrinkLoss` (with `STORAGE_SENSITIVE_SPOILAGE_MULTIPLIER = 1.25` for oats), `siloHeatingRisk`, `binMixingSpoilageShare`, `binSpoilageLossBu`; `mycotoxinRiskIndex` (oats coefficient ≈ 0.0361); `grainGradeAfterStorageDays` (1.5× for `storage_sensitive`); `effectiveGradeForLot` caps at `sample` at index ≥ 50. |
| Scheduler / Night caller | `runTick` → `markets` Night block (`market-system.ts`): `advanceWetHoldingClocks` → `grainNightShrinkLoss` → heating loss → grade aging. |
| Persisted state | `cropStand.shatterPct`, `moisturePct`, `wetHoldingHours`, `wetHoldingLimitHours`, `grainTemperatureC`, `storageQuality`, lot `grade`, `quantity`, `valueCents`, `mycotoxinRiskIndex`/readout. |
| Observation / alert | `crop:standing_shatter` (≥5%), `WET_HOLDING_LIMIT` notice, `storageAerationAlerts`, `get_storage_status` risk readout (`mycotoxinRiskIndex`, `siloHeatingRisk`, `nextDaySpoilagePct`). |
| Recovery action | `manage_storage action=aerate` (`aerationEquilibriumMoisturePct`, fan cost), `action=dry_batch` (drying cost + shrink), `prep_bin` (cuts spoilage), `harvest_field` before shatter. |
| Buyer / disposal gate | `effectiveGradeForLot` → `settledLotPriceCents` (gate 8). |
| Ledger / NAV settlement | Night shrink posts the `storage`/`inventory` adjustment (see `grainNightShrinkLoss` + market-system leakage path); drying/aeration post `utilities`/`cash`/`drying`. |
| Exact source symbol | `timing-curves.ts#shatterLossFactor`, `#standingShatterPct`; `harvest-moisture.ts#moistureCoupledHarvestLossPct`; `drying.ts#grainNightShrinkLoss`, `#mycotoxinRiskIndex`, `#aerationEquilibriumMoisturePct`; `storage-logistics.ts#advanceWetHoldingClocks`, `#siloHeatingRisk`, `#binMixingSpoilageShare`, `#binSpoilageLossBu`; `crop-quality.ts#grainGradeAfterStorageDays`. |
| Evidence class | `source-verified`. |

## Boundedness proof

- **Shatter:** `shatterLossFactor` returns `max(0, 1 − daysDelayed × (0.004 + dryness × 0.01))` — monotone in delay and dryness, clamped at 0.
- **Wet bin:** `wetBinSpoilageBu` compounds hourly but clamps at total quantity; `advanceWetHoldingClocks` raises one `WET_HOLDING_LIMIT` notice per lot at the 120–168 h catalog window; `clearWetClockIfDry` clears the clock once moisture ≤ 13% (oats safe max).
- **Mycotoxin:** `mycotoxinRiskIndex` is clamped to 0–100; oats coefficient `0.02 × (15/13) × (50/32) ≈ 0.0361` (moisture factor 1.1538, test-weight factor 1.5625); a lot is capped to `sample` at index ≥ `SAMPLE_GRADE_MYCOTOXIN_THRESHOLD = 50`.
- **Grade aging:** `grainGradeAfterStorageDays` (1.5× days for `storage_sensitive`) steps `US No. 1 → US No. 2 (≥60 d) → US No. 3 (≥120 d) → sample (≥240 d)`; it never upgrades.
- **Integer settlement:** `harvestToInventory` rounds quantity to a safe integer; `binSpoilageLossBu` returns a rounded integer.
- **Bounded recovery:** drying shrink is `quantity × (100 − m0)/(100 − m1)` (dry-matter preserving, monotone); aeration moves monotonically toward equilibrium and refuses rewetting.
- **Clamps:** `SHATTER`/`moisture`/`mycotoxin` all have explicit min/max guards in source.

## Coverage caveats

- `storage_sensitive` 1.25× spoilage and 1.5× grade aging were verified in
  source and wired to `isStorageSensitiveCrop(lot.productId)` in
  `market-system.ts`; not runtime-probed.
- `grainGradeAfterDrying`'s safe-band US No. 1 reachability is mis-wired for
  oats (F4).

# Gate 5 — Persistent

Re-verified against the current checkout on the audit date. **Verdict: Partially functional (source-verified).**

Failed stands, seedbank, Sclerotinia rotation pressure, lot condition and
debts persist across tick, phase and year boundaries. A sunflower stand left
standing across the year boundary does **not** receive the published
unharvested carry-over marker (only pumpkin and dry_bean do).

## Trace tuple

| Link | Evidence |
|---|---|
| Public tool/action & schema | `field_work`, `manage_storage`, `get_field_status`, `get_upcoming_obligations`. |
| Registration & availability predicate | `registry.ts#TOOL_REGISTRY`. |
| Handler | `crop-completion.ts` (stand lifecycle), `field-history.ts`, `storage.ts`. |
| Engine mutation | `crop-completion.ts#advanceFieldCrop` (day 365 Night boundary backfill), `field-history.ts#withUnharvestedCarryoverMarker`, `crop-quality.ts#advanceStoredCropQuality`. |
| Scheduler / Night caller | `tick.ts#runTick`; `agronomy.ts` Night pass (`advanceStoredCropQuality`, `writeCarryOverFieldMarker`). |
| Persisted state | `field.cropStand` (survives year end for annual crops), `field.fieldHistory`, `field.weedSeedbank`, `field.compaction`, `field.soil` pools, `inventory` lot `storageQuality`/`grade`/`moisturePct`/`wetHoldingHours`, `apiaryContracts`. |
| Observation / alert | `observe-alerts.ts:1400-1425` `field:unharvested:*` (only pumpkin/dry_bean); `field:residue_carry`; `crop:plow_obligation`. |
| Recovery action | `terminate_crop`, harvest, tillage, replant. |
| Buyer / disposal gate | `settledLotPriceCents`; grade ageing. |
| Ledger / NAV | Liabilities/payables and inventory persist; `computeNav`. |
| Source symbols | `field-history.ts#UNHARVESTED_HISTORY_MARKERS`, `#hasUnharvestedHistoryMarker`, `#unharvestedCarryoverFitnessFactor`; `crop-completion.ts:1789-1950`; `crop-quality.ts#advanceStoredCropQuality`; `storage-logistics.ts#advanceWetHoldingClocks`. |
| Evidence class | source-verified |

## Year-boundary behaviour

- **Stand survival.** `advanceFieldCrop` only removes a stand for an expired
  perennial block; an annual sunflower stand survives day 365 and is still
  present in year 2. Its `plantingYear` remains the previous year, so
  `daysPastMaturityForStand` grows and harvest shatter `daysDelayed` grows.
- **No phantom pounds.** `harvestShatterFactor` uses the generic
  `shatterLossFactor`, which floors at 0 after ~250 days of delay; a
  harvested-after-rollover sunflower stand therefore yields 0 rather than
  minting phantom pounds. This is source-derived.
- **Unharvested marker gap.** `UNHARVESTED_HISTORY_MARKERS` contains only
  `pumpkin` and `dry_bean` (`field-history.ts:712-717`). A sunflower stand left
  standing at rollover produces no `field:unharvested` alert and no
  `unharvestedCarryoverFitnessFactor` penalty for a successor. Finding F3.
- **Disease pressure.** `fieldDiseasePressureFromState` maxes
  `stand.infectionPressure`, `field.cropQuality.blightPressure`, zone disease
  levels, `rotationPathogenPressure` and `diseaseIntervalInoculum` — persisted
  and recomputed from `fieldHistory`, not latched across seasons.
- **Lot condition.** `advanceStoredCropQuality` and the Night shrink pass age
  `storageQuality`, grade and spoilage across days and years; `wetHoldingHours`
  persists and keeps updating in `advanceWetHoldingClocks`.
- **Debts.** Operating-line, ledger and payables survive via state and
  `assertStateInvariants`.

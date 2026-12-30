# Stage 8 — Harvest timing: right, too early, too late

## Scope

Harvest window Jul 5–Aug 10; field moisture typically 16–20%; ideal market
12.5–13%; safe storage 12–13%; severe gate 15%; early = drying bill/shrink/dock;
late = shatter/lodging/head loss/germination drop/mycotoxin. Verify
`estimateFieldHarvestMoisturePct`, `moistureCoupledHarvestLossPct`,
`drydownMoisture`, `moistureDiscountCents` at settlement and published drydown.

## Evidence matrix

| Gate | Result | Evidence (source-verified) |
|---|---|---|
| Exposed | pass | `get_field_status` (`explain.drydown` series: today, equilibrium, rate, safe band; `explain.qualitySplit.moisturePct`), `harvest_field` window. |
| Reachable | pass | Harvest window `Jul 5–Aug 10` from catalog; harvest tool validates window and maturity. |
| Executed | pass | `crop-completion-harvest.ts` calls `estimateHarvestMoisture`, adds `excessNitrogenHarvestOverlay.moistureUpliftPct`, computes `moistureCoupledHarvestLossPct` and calibrated shatter; `harvest.ts#moistureDiscountCents` used by `moistureSettlementPreview` and elevator settlement; `drydownMoisture` in `moistureSettlementPreview`. |
| Effective | pass | Wet harvest: moisture dock (`barleyMoistureDockCentsPerBu` rows), wet-holding clock, severe gate 15% refuses sale until dried; early/late harvest: `harvestDelayDays`, `daysDelayed` shatter/lodging. Late harvest does **not** lower germination (F-02). |
| Observable | pass | Drydown forecast published before booking (`drydown` block with 7-day series + equilibrium + safe band); harvest moisture and delay days on `explain`; `harvestReport` persisted. |
| Settled / durable | pass | `settledHarvestMoisturePct` persisted on lot; wet clock stamped (`stampWetHoldingClock`) above safe ceiling; drydown/weather from state seed. |
| Repeatable / economical | not probed | No fixed-seed run. |

## Loop trace

| Link | Source |
|---|---|
| Tool / action | `harvest_field`, `get_field_status`, `manage_harvest` |
| Schema | fieldId, acres, headerId, combine settings, `delayedHarvestDays` derived from clock (not caller) |
| Registration | `field-work.ts`, `registry-work-order-harvest.ts`, `observability.ts` |
| Availability | harvest window + maturity, trafficability, combine capacity |
| Handler | `crop-completion-harvest.ts#applyHarvestCompletion` |
| Engine mutation | lot moisture, wet clock, harvest loss/jack, grade |
| Scheduler / Night | Night wet-holding advance (`advanceWetHoldingClocks`), `grainNightShrinkLoss` |
| Persisted state | `lot.moisturePct`, `lot.wetHoldingHours`, `lot.wetHoldingLimitHours`, `harvestReport` |
| Observation / alerts | drydown series, harvest haircut, moisture warnings, `harvest-moisture` preview |
| Ledger / NAV | settlement cash; inventory book value |
| Evidence | `source-verified` |

## Checks and outcomes

- Moisture bands from `grain-handling.json`: typical 16–20%, ideal 12.5–13,
  safe 12–13, drying gate 13.5, severe 15, drydown 1–1.5%/day, test weight
  48 lb/bu.
- `estimateHarvestMoisture` derives field moisture from maturity, drydown,
  weather and over-N delay; `moistureCoupledHarvestLossPct` adds 0.4 pts loss per
  point over safe and 0.3 per delayed day.
- `moistureDiscountCents` is applied at settlement via `wetLotSettlementAdjustment`
  and `barleyMoistureDockCentsPerBu`.
- `get_field_status` publishes the drydown forecast (`todayMoisturePct`,
  `equilibriumPct`, `drydownPctPerDay`, `safeStorageMinPct/MaxPct`, 8-day
  `series`), so the agent can time the combine.
- `highest` early/late risk: early departure from ideal moisture = drying+shrink;
  late departure = shatter/lodging/rain damage; germination/mycotoxin from late
  wet harvest is only partly modelled (F-02, F-01).

## Findings

- F-01 (High): malting moisture is judged on this field moisture at harvest, so
  a normal 16–20% harvest publishes `feed` even though it will be dried.
- F-02 (High): late/wet harvest does not reduce harvest germination.

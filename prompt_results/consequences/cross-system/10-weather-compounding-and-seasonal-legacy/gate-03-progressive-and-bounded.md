# Gate 3 — Progressive and bounded

- **Verdict: Partially functional (source-verified).**
- **Evidence class:** source-verified.
- **Question:** do repeated exposure and compound steps worsen under published clamps with integer settlement and no instant reset?

## Trace tuple

| Element | Detail |
|---|---|
| Public tool/action and schema | Phase advance (`end_phase`/`advance_one_day`/`end_day`); `arm_disaster_campaign`; `manage_water_ops`; `harvest_crop`; `repair_tile`/`repair_burst_pipe`; `get_events`. |
| Registration / availability predicate | As gate 1. |
| Handler | `agronomy.ts#createAgronomySystem`; `events.ts#createEventSystem`; `tile-drainage.ts`; `water-rights.ts`. |
| Engine mutation | Bounded per-tick quality factors and clamped accumulators; see table below. |
| Scheduler / Night caller | `tick.ts#runTick`; night-gated settlement in agronomy/events. |
| Persisted state | `cropStand.dailyQuality`/`cumulativeQuality`, `soil.waterMm`, `drainage.tileBlowout`, `burstUntilDay`, `weedSeedbank`, `deepCompaction`, `compaction`, `state.events[].compoundFactor`. |
| Observation / alert | `soil:wfps:*`, `drainage:blowout:*`, `COMPOUND_EVENT_FACTOR`, `EVENT_*`, `TILE_BLOWOUT`, `BURST_PIPE`. |
| Recovery action | Bounded paid repairs (gate 7); no reset path exists. |
| Buyer / disposal gate | Downstream of cumulative quality (gate 8). |
| Ledger / NAV settlement | Integer cents at each posting (`postLedgerEntry`, `agronomy-charges.ts#settleAgronomyCharges`); `computeNav` floors at 0. |
| Exact source symbols | `events.ts#compoundEventFactor` (1444), `#compoundLossFactor` (1428); `agronomy.ts:1655,2063`; `crop-kill-gates.ts#HAIL_KILL_THRESHOLD` (16), `#HAIL_BACKGROUND_INTENSITY_SHARE` (22); `pests.ts#PEST_MAX_DAILY_ACCRUAL_BASIS_POINTS` (25), `#PEST_PRESSURE_CAP_BASIS_POINTS` (24); `soil-grading.ts#compactionUplift` clamp (0.25); `tile-drainage.ts#tileBlowoutCooldownActive`, `#stampTileBlowoutSeason`; `water-rights.ts#BURST_REPAIR_WINDOW_DAYS`. |
| Evidence class | **source-verified**. |

## Boundedness inventory (selected clamps)

| Channel | Bound | Source |
|---|---|---|
| Daily quality | `advanceCropStandTick` keeps `dailyQuality` in 0..1; failed stand clamps `cumulativeQuality` to 0.02 | `crop-completion.ts`, `yield.ts` |
| Thermal compound factor | `compoundEventFactor` capped at 2 (`1 + (n-1)*0.25`) | `events.ts:1444` |
| Pest pressure | per-day accrual ±2,500 bp, pressure cap 10,000 bp | `pests.ts:24-25` |
| Hail kill | intensity ≥ `HAIL_KILL_THRESHOLD` 0.6 kills; background share 0.3 never kills | `crop-kill-gates.ts` |
| Root frost | `clamp(-tMinC * 0.005, 0, 0.05)` per night; protected clamp = 0 | `crop-quality.ts:496` |
| Compaction uplift | clamped to `[0, 0.25]`; compaction yield floor 0.75 | `soil-grading.ts` |
| Deep compaction | clamped `[0, 1]`; disclosure carry `0.9^years` | `soil-grading.ts#deepCompactionCarryover` |
| Tile blowout | at most one per field per crop-year | `tile-drainage.ts#tileBlowoutCooldownActive` |
| Burst pipe | once per field-year notice + once-keyed ledger posting | `agronomy-field-weather.ts`, `agronomy-charges.ts` |
| Frost harvest gate | qualityRisk 0.15 or 0.4 (bounded); override does not remove risk | `weather.ts#frostHarvestGate` |
| Hail swath | `hailSwathIntensity` in 0..1; `hailDamageForField` in 0..1 | `weather.ts:1651,1703` |

## Defects

- **F-01 (Medium): compound multiplier read-back is stale.** New events receive `compoundEventFactor(alreadyActive + triggered.length)`, but `events.ts#compoundLossFactor` uses `state.events.find(...)`, which returns the earliest still-active event. For a campaign whose steps land on different days (e.g. `hail_replant_squeeze`: hail day 0, wind day 1), the older hail event has factor 1 and the wind event's 1.25 is ignored; agronomy's `thermalQuality` fold reads 1. Therefore the "second hazard lands on weakened state" multiplier is often not applied even though state is weakened (multiplicative quality losses still compound via the ordinary product).
- **F-02 (Medium): campaign regression.** `events.ts` campaign loop uses `activeCompoundDisasters(..., clock.day)` with no `yearIndex`, so a 730-day run re-triggers the campaign in year two; the "no instant reset" property becomes "spurious re-occurrence".
- The compound amplifier is applied only to the thermal sub-quality (`agronomy.ts:2063`), not to physical/pest quality; those components compound only through the independent product. This is a bounded-design limitation, not a crash.

## Verdict rationale

Progressive degradation is real (cumulative damage holds, no per-hit clearing), clamps and integer settlement are present, and repeated exposure does not instantly reset. But the compound read bug (F-01) and year leak (F-02) mean the "second hazard" step is not reliably stronger than advertised.


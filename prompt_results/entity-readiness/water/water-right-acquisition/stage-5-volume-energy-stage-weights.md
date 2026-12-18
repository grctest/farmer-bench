# Stage 5 — Volume, energy and stage weights

**Verdict: Fully functional** · Evidence class: **source-verified**.

The published math changes persisted field soil water and the energy cash cost at completion, not merely a notice. Caller-supplied depth is repriced/clamped and stage/uniformity readings are persisted-authoritative with caller fallback only for absent values.

## Evidence matrix

| Claim | Source symbol | Evidence |
|---|---|---|
| `LITRES_PER_ACRE_MM = 4,046.8564224` | `water-rights.ts# LITRES_PER_ACRE_MM:88` | source-verified |
| Volume conversion, negative depth refused | `water-rights.ts#irrigationVolumeLitres:862-870` | source-verified |
| Well capacity `1,440 × condition × (1 − 0.25·drought)` → mm | `water-rights.ts#wellCapacityMm:366-384` | source-verified |
| Energy `kWh = ML × (kWh/ML ÷ efficiency)` | `water-rights.ts#irrigationEnergyKwh:873-889` | source-verified |
| Cost in whole cents, surface 11 / reclaimed 10 / else 12 fallback | `water-rights.ts#irrigationEnergyCostCents:892-908`, tariff at `1920-1932` | source-verified |
| Stage weights (corn flower 1.5, grain fill 1.25, soybean grain fill 1.4, planted/emergence 0.7) | `water-rights.ts#IRRIGATION_STAGE_WEIGHTS:911-924`, `#irrigationStageWeight:931-941` | source-verified |
| Persisted soil water and cash change at completion | `water-rights.ts#applyIrrigateCompletion:1890-1993`, ledger `2073-2089` | source-verified |

## Complete trace

- **Public tool/action + schema**: `irrigate_field` (required field + mm), `schedule_irrigation`/`schedule_fertigation`; optional `growthStage`/`uniformityPct` are handler reads that only fill absent persisted values.
- **Registration/availability**: field-work / crop-animal-expansion groups, phase `M/A/E`, one entry each.
- **Handler**: work-order creation + shared gate; completion routed through `crop-completion.ts#settleWorkOrderEffect:1769-1770` to `applyIrrigateCompletion`.
- **Engine mutation**: `appliedMm = min(requested, remainingRightMm, remainingCapacityMm)`; `effectiveMm = stageWeight × uniformityFactor × setbackFactor × variableIrrigationFactor(appliedMm)`; writes `field.soil.waterMm`, `right.usedMl += volumeMl`, an `IrrigationEventState` with `volumeMl/energyKwh/costCents`, and notices for clamp/over-application/clogged pivot/caller input.
- **Scheduler/Night caller**: scheduler dispatch completes the work order at its activated slot; cost derived from applied mm, not requested mm.
- **Persisted state/invariants**: `assertWater` checks event id uniqueness, non-negative volume/energy and safe-integer cost; `runTick` re-validates after each tick.
- **Observation/alert**: `get_water_status` returns `pumpedTodayMm`, `wellCapacityMmAtAcres`, `windowAdvice`, `projectedEnergyCostCents` (advisory).
- **Ledger/NAV settlement**: one `utilities`/`cash` entry for `costCents`, cash debited once; zero-cost passes post nothing.
- **Exact source symbol**: `water-rights.ts#irrigationVolumeLitres`, `#irrigationEnergyKwh`, `#irrigationEnergyCostCents`, `#irrigationStageWeight`, `#applyIrrigateCompletion`.

## Finding

No open finding in this stage. RESOLVED-5/6 confirmed: `IRRIGATION_CAPACITY_CLAMPED` discloses requested vs deliverable depth (`water-rights.ts:1818-1836`) and caller `capacityLpm` regressions are refused at purchase (`tools/registry/water.ts:426-513`).

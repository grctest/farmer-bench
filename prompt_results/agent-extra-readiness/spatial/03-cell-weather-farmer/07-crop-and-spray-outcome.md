# 07 — Crop and spray outcome

Do per-cell values reach crop development/yield and any spray outcome, and does `driftExposure01` have any consumer at all?

## Crop development and yield

| Question | Answer | Evidence |
|---|---|---|
| Does per-cell temperature reach crop development (GDD)? | **No.** `advanceAllZones` passes field-level `localWeather.tMinC/tMaxC` (`agronomy.ts:2162-2163`); the grid's `layers.gddAccum` is written (`grid-tick.ts:1138`) but never read by crop development. | source-verified |
| Does per-cell weather reach yield at all? | **Yes, indirectly via `qDay`.** `gridQualityFactorFor(state, fieldId, zoneId)` (`grid-tick.ts:280`) multiplies `stand.cumulativeQuality` and `stand.biologicalYieldPerAcre` in `crop-completion-harvest.ts:735-760` and flower harvest in `crop-completion.ts:1434`; `observe-views.ts:4306` applies the same factor to explain numbers. | source-verified |
| Does per-cell hail kill a stand? | **No.** Zone/field kill uses the scalar `hailIntensityByField` from `weather.ts#hailSwathIntensity` + `hailDamageForField` (`agronomy.ts:1810-1839`, `:2196`), a different swath geometry. The grid's per-cell swath only enters `physicalQuality`. | source-verified |
| Does per-cell thermal quality reach `qDay`? | Yes, when `tMax` exceeds the crop `upperTempC` (`grid-tick.ts:1065-1071`), but in the seed-1 day-178 window thermal settled at 1 (probe 4). | source-verified + probe |
| Hail swath → `qDay` → yield | Yes: swath-centre cell 0.916 vs 0.947, then zone mean factor 0.942 at harvest (probe 4). | runtime-probed |

## Spray outcome and `driftExposure01`

`driftExposure01` has exactly one consumer chain:

```
grid-tick.ts:1153  sprayDepositCell({
                     rateVsLabel: layers.sprayDeposit[cellIndex],
                     nozzleCoverage: 1,
                     driftRetention: 1 - delta.driftExposure01,   // :1156
                   })
```

`sprayDepositCell` (`kernels.ts:206`) sets `deposit = rate × nozzleCoverage × driftRetention` and `damage = rate > 1.5 ? min(0.5, (rate - 1.5) * 0.4) : 0`. The deposit is written back to `layers.sprayDeposit` (`grid-tick.ts:1158`) and damage to `layers.damage01` (`:1161`). The `sprayDeposit` layer is also the input on the next tick (`:1151`) and is fed by zone spray commits (`grid-tick.ts:586` from `crop-zone-commit.ts:2054`, `applied / label.maxRateLPerAcre`).

**Probe 4 shows the practical consequence:**

| Deposit | driftRetention | Damage with drift | Damage without drift |
|---|---|---|---|
| 1.0× label | 0.92 | 0 | 0 |
| 2.0× label | 0.92 | 0.136 | 0.2 |
| 2.0× label | 1.0 | 0.2 | 0.2 |

So:

- At a normal label-rate spray, `driftExposure01` changes only the deposit layer value and has **zero** effect on damage or quality.
- It is priced only when the deposit exceeds 1.5× label, where it reduces the damage from 0.20 to 0.136 (a physical-quality effect of ~0.006 at the 0.10 sensitivity).
- Wind speed (`windMs`) does not enter `driftExposure01` at all (see `02-seeded-cell-delta.md`), only wind direction.
- No other system reads `sprayDeposit` or `driftExposure01` for crop, pest, neighbour, or water outcomes.

## Verdict

- **Crop yield:** per-cell weather reaches yield only through a zone/field-averaged `qDay` multiplier (hail 0.10 sensitivity; thermal 0.20). It does not reach crop development or stand kill.
- **Spray:** `driftExposure01` is not advisory-only — it has a live consumer — but its priced effect is confined to over-label deposits, and the normal label-rate spray path is insensitive to drift exposure.

## Fixes

1. If drift is meant to be a real production risk, add a priced outcome beyond the over-label damage gate (e.g. off-target deposit on a neighbouring sensitive crop/water or a label-buffer cost), and make `driftExposure01` scale with `windMs`.
2. Document explicitly in `lat.md/weather.md#Field weather` that drift exposure only affects over-label deposit damage, or raise the damage threshold's coupling to the pre-label deposit cost.
3. Feed the per-cell temperature into crop development (or document that the 1 m weather grid is a quality-only channel and does not drive phenology).


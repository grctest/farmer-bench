# Gate 3 — Progressive and bounded

Gate question: do per-cut GDD lag, heat/lodging stress and nightly decay worsen monotonically
under explicit clamps with integer bunches and safe rounding, with no arbitrary reset?

Run identity: seed `1` (repeats `2`, `3`), `standard`, `full`/`herd`, `baseline`, `pragmatist`,
365 days. Evidence: `source-verified` unless marked. No runtime probe.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool / action and schema | `harvest_field`; `manage_storage action=hold_flowers`; `sell_direct`; `settle_florist_demand`; Night phases |
| Registration / availability predicate | harvest readiness (`flowerHarvestReady`), cooler gate (`flowerCoolingGate`), settlement gate |
| Handler | `applyFlowerHarvestCompletion`, `advanceStoredCropQuality`, `advanceFlowerQuality`, `evaluateFlowerQuality` |
| Engine mutation | `gddAccrued`, stage, `cumulativeQuality`, `flowerQuality` (grade/turgor/stem length/blooms/damage/vase life), lot `valueCents`, `quantity` |
| Scheduler / Night caller | `agronomy.ts` crop tick; `crop-kill-gates.ts:166` flowering heat; `advanceStoredCropQuality` per Night; `advanceFlowerEnterpriseNight` notices |
| Persisted state | `CropStand.qualityHistory` (one row per tick), `flowerQuality.remainingVaseLifeDays`, `lastFlowerDecayOrdinal` |
| Observation / alert | `crop:flowering_heat` severity ramps at factor ≤ 0.8, `flower_cooler:*`, `FLOWER_EXPIRY_DEADLINE`/`FLOWER_EXPIRED` |
| Recovery action | irrigation/hive/N; re-cool; cooler repair; no free reset |
| Buyer / disposal gate | `persistedFlowerSaleGrade` monotone worst-grade; cull-only channel refuses non-cull |
| Ledger / NAV settlement | sale posts lower grade-driven price; decay shrinks `valueCents` and quantity |
| Exact source symbols | `flowerHarvestGrade` (`flower-quality.ts:55`), `evaluateFlowerQuality` (`:84`), `flowerDecayParameters`, `advanceFlowerQuality` (`:276`), `flowerVaseLifeCurve`; `flowerCutHoursValueFactor` (`labor.ts:207`) |
| Evidence class | `source-verified`; catalog magnitudes `committed-artifact` |

## Bounds proved

| Mechanism | Bound / clamp | Source |
|---|---|---|
| Per-cut GDD | stand GDD accumulates only until target; each cut resets GDD to 0 and requires the next 720 °C·d | `createCropStand`, `flowerCutCycleForYear`, `applyFlowerHarvestCompletion` |
| Night decay | `remainingVaseLifeDays` clamped ≥ 0; `damagePct` clamped 0–100; `turgorPct` clamped 0–100; grade only monotone down | `advanceFlowerQuality` (`flower-quality.ts:276-335`) |
| Temperature/humidity penalty | `temperaturePenalty` clamped 0–3, `humidityPenalty` clamped 0–2, `spoilageFactor` clamped 1–2 | `flowerDecayParameters` (`flower-quality.ts:150-190`) |
| Grade ladder | only steps at 65 %/35 % of initial vase life or 25 %/45 % damage; forced `cull` at 0 vase life or 75 % damage; never upgrades | `advanceFlowerQuality` |
| Harvest grade | stress clamped via `cumulativeQuality` 0–1, thresholds 88/72/50 for a/b/c; delayed-day −4; heat loss band | `flowerHarvestGrade` (`:55-76`) |
| Heat | `floweringHeatYieldFactor` floors at 0 (percent loss per hot day), stand kill at 38 °C × 1 hot day | `timing-curves.ts:585,678`; `crop-kill-gates.ts:166` |
| Cut-hours value factor | clamped 0.5–1 | `flowerCutHoursValueFactor` (`labor.ts:207`) |
| Integer bunches | `harvestToInventory` rounds to integer before persistence | `harvest.ts:828`; **F-12** rounding direction / decay shrink seam |

## Gaps / caveats

- **F-12**: persisted lots are integers after `Math.round`, but a 3.6-bunch harvest rounds to 4
  rather than floor, and `advanceStoredCropQuality` can `Math.round` a 1-bunch lot to 0.
- **F-06**: damage fields (`hailDamagePct`, `frostDamagePct`) are not reset on a non-final cut, so
  the same physical event applies to every later cut — not monotone in the intended sense and not
  a bounded single charge.
- **F-07**: `cutsThisYear` resets at the crop-year boundary (documented renewal), but a
  `stand_life_years: 1` stand is not cleared, so the yearly reset is reachable from an annual stand.

## Status

- Evidence class: `source-verified`
- Runtime probe: not performed
- Outcome: **Partially functional** — the per-cut and decay bounds hold, but F-06/F-07/F-12 leave
  non-bounded carry-over and rounding seams.

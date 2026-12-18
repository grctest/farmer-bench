# Stage 2 — Pressure and infection model (`waterhemp`)

**Verdict: fully functional (with a documented non-applicability).** Gates: **E** pass, **R** pass, **X** pass, **F** pass, **O** pass, **S** pass, **P** n/a.
Evidence class: **source-verified** throughout; arithmetic is source-derived, no runtime probe.

## Evidence matrix

| # | Material claim | Evidence class | Exact source symbol |
|---|---|---|---|
| 2.1 | `pestDegreeDaysForDay(base, upper, tMin, tMax)` bounds daily DD to `[base, upper]`, rejects non-finite and `upper<=base`, returns `max(0, (low+high)/2 - base)` | source-verified | `pests.ts#pestDegreeDaysForDay` (850–872) |
| 2.2 | `leafWetnessHours` implements `rain = min(24, precip×2.5)`, `dew = min(10, max(0,12−tMin)/100×humidity×1.5)` and clamps 0..24 | source-verified | `pests.ts#leafWetnessHours` (878–903) |
| 2.3 | `diseaseInfectionPressure` is `thermal × wetness × canopy × (0.6+0.4×inoculum)`, default wet threshold 12, clamped 0..1 | source-verified | `pests.ts#diseaseInfectionPressure` (970–1003), `#pestDegreeDayShare` (905–917) |
| 2.4 | `diseaseInfectionPressure` **throws `TypeError` for a weed profile** (`profile.kind !== 'disease'`); waterhemp has no leaf-wetness requirement, so this helper is intentionally not on the weed path | source-verified | `pests.ts#diseaseInfectionPressure` (977–980); waterhemp profile (476–489) |
| 2.5 | Seeded, bounded waterhemp pressure comes from `pestPressureComponents` (hash of seed/field/crop + day + daysPlanted), gated by `pestDegreeDayShare(profile, gddAccrued)` and `susceptibleStages`, capped by `PEST_PRESSURE_CAP_BASIS_POINTS = 10_000` | source-verified | `agronomy.ts#pestPressureComponents` (889–997); `pests.ts#advancePestPressure` (87–116), `PEST_MAX_DAILY_ACCRUAL_BASIS_POINTS` (23) |
| 2.6 | Live tick computes that pressure with field weather and passes `{degreeDays: stand.gddAccrued}` so the 250-DD threshold actually scales the weed guild | source-verified | `agronomy.ts` (1650–1662, 1691–1755) |
| 2.7 | `pestDegreeDayPressure` for a weed reduces to `thermal*(0.85+0.15*rotation)` without wetness — advisory only | source-verified | `pests.ts#pestDegreeDayPressure` (1007–1025) |

## Complete trace

- **Public tool/action and schema**: pressure is not a direct tool; it is reached through `scout_field` (stage 1) and observed in `get_field_status`/observation. [source-verified]
- **Registration and availability predicate**: `scout_field` registry entry at `field-work.ts:697`; pressure helpers are engine-only. [source-verified]
- **Handler**: `field-work.ts#scout_field.invoke` line 748 calls `pestPressureComponents` without degree days; the live agronomy pass at `agronomy.ts:1650` calls it with field weather, then `fieldPestQuality` at 1694 with `{degreeDays}`. [source-verified]
- **Engine mutation**: `advancePestPressure` mutates pressure in basis points with per-day accrual capped at 2,500 and total capped at 10,000; the tick folds `pestQ` into `dailyQualityProduct` → `cumulativeQuality` (`agronomy.ts#advanceFieldCrop` call at 1996, `pestQuality: pestQ` at 2033). [source-verified]
- **Scheduler/Night caller**: `tick.ts#runTick` runs `agronomy` in `CANONICAL_SYSTEM_ORDER` (line 31) before `scoring`/`observation`, then `assertSummaryInvariants` and `assertStateInvariants` (109–118). [source-verified]
- **Persisted state and invariants**: `stand.cumulativeQuality`, `stand.gddAccrued`, `field.weedSeedbank`; bounds on weed pressure are the basis-point caps and `max(0,1-...)` floors; `pests.ts#pestQualityFloor` uses profile `maxYieldLossPct = 0.30`, raised by 0.25 under an active `pest_outbreak`. [source-verified]
- **Observation/alert**: scouting publishes noisy `weeds` pressure; `pests.ts#pestIncidentAdvisory` rebuilds a bounded accumulator from `scoutingHistory` and is surfaced at `observe.ts#buildObservation` (4412) as an observation-only seam. [source-verified]
- **Ledger/NAV settlement**: none at the pressure stage; quality reaches settlement through harvest (stage 6). [source-verified]

## Source-derived arithmetic (impossibility check)

- For waterhemp on a stand with GDD below the 250-DD threshold, `pestDegreeDayShare = gdd/250` and the live weed multiplier is `value × share`; pressure is bounded and cannot exceed 1. This is source arithmetic, **not** a runtime-probed success. [source-verified]
- Because `diseaseInfectionPressure` rejects weeds, the prompt's disease-infection sub-check is **not applicable** to waterhemp; the weed path has no wetness term by design. This is a scope note, not a finding.

No stage-2 finding.

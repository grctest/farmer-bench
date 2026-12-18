# Stage 2 — Pressure and infection model

**Verdict: Partially functional.** The generic degree-day / leaf-wetness /
infection math is source-verified seeded and bounded, and it *can* be applied to
either profile. But no live production path feeds PVY's or blackleg's profile
bands into it: the live `diseaseInfectionPressure` caller excludes provisional
profiles (and returns zero at emergence), while the daily advance is
profile-agnostic. (PP-02 High.)

| Gate | Result | Basis (source-verified) |
|------|--------|-------------------------|
| E | pass | All helpers exported: `pests.ts#pestDegreeDaysForDay:850`, `#leafWetnessHours:878`, `#diseaseInfectionPressure:970`, `#pestDegreeDayShare:906`, `#pestAdvisoryPressure:1027`. |
| R | partial | Reachable only through advisory `pestEpidemiologyAdvice` (`field-work-advisory.ts:116-288`), which with `includeProvisional: true` selects PVY **only at emergence**; blackleg never. |
| X | pass (generic) / fail (entity) | `advancePestPressure` is called at `agronomy.ts:940`; but it ignores profile bands. `diseaseInfectionPressure` is called at `crop-zones.ts:1934` with late blight only. |
| F | fail (entity) | No bounded PVY/blackleg pressure value is persisted; source comment disclaims the channel (`pests.ts:442-444`). |
| O | partial | Advisory `pestPressure` observation publishes degree-day share with `basis: 'advisory-projection'` (`observe-alerts.ts:3989-4003`). |
| S | fail (entity) | No per-profile pressure field in `FieldCropQuality` for these ids. |
| P | not re-probed | No fixed-seed season executed. |

## Evidence matrix

| Layer | Exact source symbol | Evidence class | Note |
|-------|---------------------|----------------|------|
| Degree-days | `pests.ts#pestDegreeDaysForDay` 850–872 | source-verified | `max(0, (clamp(tMin)+clamp(tMax))/2 - base)`, finite checks, `upper > base`. Bounded by `upperTempC`. |
| Leaf wetness | `pests.ts#leafWetnessHours` 878–903 | source-verified | rain `min(24, precip×2.5)`; dew `min(10, max(0,12−tMin)/100×humidity×1.5)`; clamps 0–24; humidity 0–100 validated. |
| Infection | `pests.ts#diseaseInfectionPressure` 970–1003 | source-verified | `thermal × wetness × canopy × (0.6+0.4×inoculum)`, `wetThreshold = profile.leafWetnessThresholdHours ?? 12` (992), wetness `(hours − 0.5×threshold)/threshold` (993–996), result clamped 0–1. |
| Advisory wrapper | `pests.ts#pestDegreeDayPressure:1007-1025`, `#pestAdvisoryPressure:1027-1046` | source-verified | `pestAdvisoryPressure` delegates to `pestDegreeDayPressure` with observed pressure as inoculum; only advisory caller is `pestEpidemiologyAdvice:165`. |
| Daily advance | `pests.ts#advancePestPressure:87-116`, basis caps 21–24 | source-verified | Basis-point accrual `PEST_MAX_DAILY_ACCRUAL_BASIS_POINTS = 2500`, cap 10000; called `agronomy.ts:940` inside `#pestPressureComponents`. |
| Profile-agnostic growth | `agronomy.ts#pestPressureComponents:889-997` | source-verified | `diseaseGrowth = min(0.35, 0.01 + day/365×0.03 + daysPlanted×0.001)` (923–926); profile only filters guild/stage and applies `pestDegreeDayShare` (972–996), never the profile's wetness threshold. |
| Live infection caller | `crop-zones.ts:1913-1946` | source-verified | `profileForCropState(stand.cropId, {weeds:0,insects:0,disease:1}, {stage})` **without** includeProvisional; `infectionPressure = 0` when no disease profile survives the stage filter. |
| Committed-artifact | `tests/unit/engine/finaleng-pest-economics.test.ts:49-58` | committed-artifact | Confirms emergence+includeProvisional → PVY, default potato → late blight. |

## Complete trace

- **Applied to the profiles (math only):** for PVY, `leafWetnessThresholdHours`
  is absent, so `diseaseInfectionPressure` uses the default 12 h (992). For
  blackleg it uses 14 h. `pestDegreeDaysForDay` uses PVY's 10/30 °C and
  blackleg's 7.2/27 °C. All helper outputs are finite and clamped 0–1/0–24, so
  the *formula* is seeded and bounded for both.
- **Advisory reach:** `pestEpidemiologyAdvice` computes degree-days from the
  day's weather (153–158), leaf wetness (145–152), and
  `pestAdvisoryPressure` (165–170); it can produce a PVY pressure at the
  `emergence` stage because `pestProfileForCrop` sets `includeProvisional: true`.
  It is labelled `advisoryOnly: true` (267) and its forecast uses
  `pestDegreeDayPressure` (232–237). Blackleg is never selected (stage 1).
- **Live reach fails:** `advancePestPressure` at `agronomy.ts:940` uses a
  day/field-seeded growth term, not PVY/blackleg's 420/360 DD or wetness
  thresholds. `crop-zones.ts` resolves a disease profile without
  `includeProvisional`, so at `emergence` (the only stage where PVY and blackleg
  are susceptible) `candidateProfile` is `undefined` and `infectionPressure`
  is exactly 0; at other stages it uses late blight's 10 h threshold and
  `stand.gddAccrued` against late blight's 320 DD.
- **Persistence:** `crop-zones.ts#cropWeatherStress` returns `infectionPressure`
  as a computed view; `agronomy.ts` stamps `field.cropQuality.blightPressure`
  from `potatoBlightPressure` (1541–1570), not from these profiles. No
  `FieldCropQuality` member carries a PVY/blackleg pressure value.
- **Observation:** the advisory `pestPressure` seam (`observe-alerts.ts:3979-4004`)
  publishes degree-day share and provisional disclosure with
  `settlementInput: false`; honest, but advisory only.

## Findings

- PP-02 (High) — no live pressure/quality channel. See
  [findings-and-fixes.md](findings-and-fixes.md#findings-and-fixes).
- V-03 / degree-day band remains advisory-only: documented gap, **not**
  re-reported as an open defect.

Runtime behaviour was not re-probed; no fixed-seed dispatcher probe was run.

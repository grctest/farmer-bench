# Stage 4 — Live settlement path

**Status: Partially functional (source-verified).** The seeded pressure reaches persisted crop
state and harvested yield through the quality integral, but the harvest/zone *profile loss band*
path is gated on the disease channel (F-01).

## Evidence matrix

| Path | Live caller | Effect on persisted state | Class |
|---|---|---|---|
| `advancePestPressure` (`pests.ts:87`) | `agronomy.ts:966` inside `pestPressureComponents`, called by `createAgronomySystem` Night (`agronomy.ts:1688-1806`) | `fieldPestQuality` → `cropQuality.pestQuality` (`agronomy.ts:2066`) → `cumulativeQuality` (`phenology.ts`) → `biologicalYield` at harvest (`crop-completion-harvest.ts:755`) | source-verified |
| `diseaseInfectionPressure` (`pests.ts:1002`) | `crop-zones.ts:2086` (`cropWeatherStress`) | sets `stand.infectionPressure` only for disease profiles; aphid is excluded by `kind` | source-verified |
| `sclerotiniaDiseasePressure` (`pests.ts:683`) | `crop-completion-harvest.ts:335` | dry bean / sunflower only; not applied to soybean | source-verified |
| `pestSettledValueFactor` (`pests.ts:727`) | `crop-completion-harvest.ts:1448`, `crop-zone-commit.ts:679` | `settledValueFactor` → `valueCentsPerUnit` | source-verified (gated, see F-01) |
| `pestSettlementEconomics` (`pests.ts:852`) | `crop-completion-harvest.ts:1477` | lot `pestEconomics` | source-verified (gated, see F-01) |

## Trace

- **Tool/action:** no direct tool; the Night tick drives the pressure.
- **Registration/availability:** scheduler Night runs `createAgronomySystem` regardless of state
  (n/a for availability).
- **Handler → engine:** `fieldPestQuality` (`agronomy.ts:1047`) receives
  `settledProfile` = `profileForCropState(..., {stage})` and `degreeDays = stand.gddAccrued`.
- **Persisted state:** `field.cropQuality.pestQuality`,
  `field.cropQuality.settledPestProfileId`, `field.cropStand.cumulativeQuality`,
  `field.cropStand.qualityHistory`.
- **Observation:** `observe-alerts.ts:4622` (advisory `pestPressure`), `observe-views.ts:4611`
  (advisory band).
- **Ledger/NAV:** the `pestQuality` channel reaches yield → sale quantity; the `pestValueFactor`
  channel reaches lot price. Both are persisted at harvest.
- **Invariants:** `qualityAccumulator.pestQualitySum` finite (`invariants.ts:1262`).

## The gap

`crop-completion-harvest.ts:1261-1292`:

```
} else if ((crop.id === 'corn' || crop.id === 'corn_early' || crop.id === 'soybean') &&
           (stand.infectionPressure ?? 0) > 0) {
  diseasePressure = Math.max(0, Math.min(1, stand.infectionPressure ?? 0));
  ...
}
```

`pestValueFactor` (`:1443`) is `1` when `diseasePressure <= 0`, and uses the disease pressure as
the aphid pressure when it is not. `stand.infectionPressure` is disease-only. Therefore a pure
aphid-outbreak soybean harvest books no profile band (detailed in F-01).

## Zone parity

`crop-zone-commit.ts:636-686` repeats the same `diseasePressure` gate. Both paths share F-01; the
duplication is F-09.

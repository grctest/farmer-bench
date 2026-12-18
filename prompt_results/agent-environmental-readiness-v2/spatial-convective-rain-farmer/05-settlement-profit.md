# Stage 5 - Settlement and profit

## What works (source-verified)

- Per-field weather reaches settlement: `settleFieldWeatherAndSoil`
  (`src/farmbench/engine/agronomy-field-weather.ts` 107-407) resolves
  `weatherForField` per field and derives the quarter-day precipitation,
  soil-water flux, ponding, tile drainage, runoff and frost exposure that the
  agronomy tick consumes (agronomy.ts 1330-1449). Per-field rain accumulators
  are advanced at Night and published through `get_field_microclimate` /
  `get_field_status` (agronomy.ts 1564-1566; weather.ts 150-169).
- The grid adds per-cell detail and closed `q_day` reaches harvest settlement:
  `gridQualityFactorFor` multiplies stand quality and biological yield at
  harvest (`src/farmbench/engine/crop-completion-harvest.ts` 655-674;
  `crop-completion.ts` 1429-1445). Grid rain is marked dirty on every wet day
  (`grid-tick.ts` 1812), so the spatial rain is not cosmetic.
- Water stress settles through the calibrated Ky path
  (`waterStressKyDiagnostics` / `etWaterQualityCounterfactual`, agronomy.ts
  199-261), so field-level rain differences become yield differences.
- Per-field forecasts carry the same correlated factor
  (`forecastWeather` -> `weatherForField`, weather.ts 603-688).

## Committed-artifact assessment

- **No fixed-seed 365-day run was executed in this audit** (static re-audit
  only), so no runtime claim is made about the profit of diversification.
- `docs/reference/scripted-year-baseline.json` shows all three reference seeds
  unprofitable (`profitCents` -23,045,970 / -27,508,202 / -16,597,981) with
  `harvestedCropLots: 0` in every attempt - the scripted reference year
  harvests nothing, so it cannot demonstrate a rain-to-profit edge.
- The lens counterfactual for this persona is a generic soil-fertility
  transform: `{deltaCents: 142479, carefulHash: 0f6958..., controlHash:
  f76b4b...}`, identical to six unrelated lenses (S5). The row exists and
  passes, but it prices N/P/K/organic matter, not convective rain or field
  geometry. The reference `mechanicScenarios` (12) are all sales/economics
  scenarios; none is weather or spatial.

## Assessment of the edge

The spatial mechanism is live and settles, but its profit story is unproven and
partly distorted. Diversification reduces within-day correlation risk; because
the storm cell is redrawn independently each day and the per-field factor is
non-conservative (S7), an agent cannot attribute a NAV difference to
diversification rather than to the attenuation or to grid double-counting
(S2). The counterfactual artifact that should settle the question does not
exercise the mechanism (S5). A careful agent can still diversify by acquiring
parcels far apart and by reading `get_spatial_exposure`, but it cannot verify
the benefit before committing capital.

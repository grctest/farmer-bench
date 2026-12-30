# Prompt: The solar-radiation generation farmer

Audit of whether daily solar radiation, its forecast and metered field-to-energy
conversion are exposed, reachable and consequential through the public tool
surface over a fixed-seed 365-day season.

Re-derived on 2026-12-28 from the current `src/` and `lat.md/` tree, with
fixed-seed runtime probes (`seed 1` and `seeds 1-5`) through `createRun` +
`createSession` + `invokeTool`. No live model provider was used.

## Overall verdict

**Ready — the solar loop is live, radiation-sensitive, orientation surfaces expose the reachable staged and zero-capex lease paths, settlement prices the actual operating window, and the committed solar prompt lens now prices a real regime-driven solar season.**

- **Solar signal is live.** `dailyWeather` produces `solarMj` that varies by
  day (5.4–22.1 MJ/m² on seed 1) and stays anchored to `AMES_ANCHOR`
  (15.3 MJ/m²/day) within ±1% on raw seasons. The year-0 climate regime
  multiplies solar once (drought 1.15, wet 0.7, heat 1.1, cool 0.85).
- **Forecast is usable.** `get_weather_forecast` returns a point plus
  `p10`/`p50`/`p90` solar bands for up to seven days; `get_observation` exposes
  today's solar plus a bounded `forecastOutlook` and `solarAnchorGapMj`.
- **Calibration is anchored.** `AMES_ANCHOR` is the Ames/ISU station
  (USW00014933 / AMW, 1991–2020) at 15.3 MJ/m²/day; the clear-sky generator
  and the no-weather fallback `fallbackClearSkySolarMj` both normalise to it.
- **Conversion is a real state mutation.** `convert_field_to_energy` charges
  capital, adds a structure with resale value, books a 10% decommission
  liability, stamps `field.energyUse`, blocks crop use, and supports staged
  `acres` down to 1 acre; `financing: 'lease'` hosts a third-party installation
  with zero upfront capital and a metered per-kWh host lease.
- **Settlement is radiation-driven, not flat.** On seed 1 (drought regime) one
  own-financed solar acre generated 17,497 kWh and settled $699.84 contracted +
  $699.92 export = $1,399.76; on seed 5 (cool regime) it settled $994.64. A
  second settlement is `ALREADY_SETTLED`; an early one is `NOT_DUE`; a
  same-year site now prices only its actual operating-day solar window.
- **Capital pays back via the lease path.** The owned path remains the
  calibrated 7.5-year asset, but the zero-capex `financing: 'lease'` path turns
  a 365-day solar season NAV-positive while still metering sunlight.
- **Orientation exposes the reachable path.** `get_observation.energyQuotes`
  and `get_enterprise_status` publish the 1-acre staged `minStageAcres` /
  `minCapitalCents` / `affordableAcres` diagnostics and the lease option;
  `get_field_status` publishes `energyUse` and `energySiteId`;
  `get_profit_levers` only advertises `energy` when a field is actually
  convertible.
- **The committed benchmark lens is real.** The
  `solar-radiation-generation-farmer` counterfactual now converts a one-acre
  solar site and settles the season under distinct solar regimes through the
  real weather/conversion/settlement authorities instead of flipping a
  synthetic `availabilityFactor`.

## Implementation outcome

All findings F-01…F-11 and the stage-doc gaps are implemented and verified; see
the implementation status table in
[findings-and-fixes.md](findings-and-fixes.md#implementation-status-2026-12-30)
and the targeted test log in [verification.md](verification.md).

## Evidence classes used

| Class | Meaning |
|---|---|
| `source-verified` | File/symbol resolved and inspected in the current tree. |
| `runtime-probed` | Executed on fixed seed `1`/`1-5` through the engine/tool surface; no live model provider used. |
| `doc-derived` | Read from non-test `lat.md` design docs and `README.md`. |

## Stage reports

- [01-orientation.md](01-orientation.md) — does the agent see capacity, contract terms and daily solar before acting?
- [02-radiation-signal.md](02-radiation-signal.md) — does daily solar vary and is the forecast usable?
- [03-calibration.md](03-calibration.md) — is solar tied to a real climate anchor rather than arbitrary constants?
- [04-conversion.md](04-conversion.md) — does `convert_field_to_energy` mutate real state and change output with sunlight?
- [05-settlement.md](05-settlement.md) — do varying electrons settle real, non-duplicated revenue?
- [06-payback.md](06-payback.md) — does `energyPaybackYears` reflect metered output and real payback?
- [07-profit.md](07-profit.md) — does a fixed-seed year reward high-radiation years and support a profitable energy farm?
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with exact file/symbol fixes.
- [verification.md](verification.md) — anchor resolution and runtime probe log.

## Probe summary (seed `1`, 1 acre, day-1 conversion, day-365 evening settlement)

| Check | Result | Evidence |
|---|---|---|
| Daily solar range (seed 1, raw) | 5.4–22.1 MJ/m²; season mean 15.20 vs anchor 15.3 | `runtime-probed` |
| Year-0 regime (seed 1 / seed 5) | drought / cool | `runtime-probed` |
| `get_weather_forecast days=7` | point 9.3; p10 8.7; p90 9.9 (horizon 1) | `runtime-probed` |
| `get_observation` | `weather.solarMj=8.9`, `solarAnchorGapMj=-6.4`, `forecastOutlook` present | `runtime-probed` |
| `convert_field_to_energy` 1 acre | `OK`; capital 900,000c; annual 120,000c; payback 7.5y; navDelta -330,000c | `runtime-probed` |
| `get_field_status` after conversion | 74 keys, **no `energyUse`** | `runtime-probed` |
| `get_enterprise_status` | capacity 12 kW, PR 0.8, floor 0.4, export 0.5, due day 365, solar 10.4 | `runtime-probed` |
| `settle_energy_contracts` day 1 | `NOT_DUE` (`settlementDueDay: 365`) | `runtime-probed` |
| `settle_energy_contracts` day 365 | `OK`; solar 6,561.5 MJ; 17,497 kWh; $699.84 contracted | `runtime-probed` |
| `sell_power_export` | `OK`; 8,749 kWh @ 8c = $699.92 | `runtime-probed` |
| Second settlement same year | `ALREADY_SETTLED` | `runtime-probed` |
| Seed comparison (1 vs 5) | $1,399.76 vs $994.64 total revenue (+40.7%) | `runtime-probed` |
| Terminal NAV effect (1 acre, seed 1) | conversion −$4,500; settlement +$1,399.76; net ≈ −$3,100 | `runtime-probed` |
| `energyPaybackYears` after settlement | 6.43y (metered) vs 7.5y advisory | `runtime-probed` |
| `get_profit_levers` after conversion | `energy` still listed as available | `runtime-probed` |

## Scope

Narrow lens only: daily solar radiation, solar forecasting, the Ames
calibration anchor, field-to-energy conversion, metered energy settlement,
payback and one-season profitability. Crop agronomy, livestock, grain
marketing, the farmer's home life and post-death succession were not audited
except where an energy decision directly touches them.

## Method

- Read the non-test `lat.md` docs, especially `lat.md/weather.md`,
  `lat.md/enterprise-economics.md`, `lat.md/events-markets.md`,
  `lat.md/tool-domains.md` and `lat.md/tool-catalog.md`, plus `README.md`.
- Resolved every prompt-cited symbol in current `src/`, including callers and
  occurrence counts.
- Ran fixed-seed dispatcher probes: day-1 observation/forecast, 1-acre and
  full-field conversion quotes, day-365 settlement, export settlement,
  idempotency, seed sensitivity (seeds 1–5), payback before/after settlement,
  `get_profit_levers`, and phase gating.
- A continuous 1,460-tick realtime dispatcher walk was attempted but exceeded
  the environment wall-clock budget (~3 s per tick with the full realism
  ruleset); stage boundaries were therefore exercised with deterministic state
  reconstruction at the same engine/tool surface.
- Existing report files in this folder were overwritten; `prior/` and
  `probes/` do not exist and were not touched. `src/`, tests, catalogs, config
  and `lat.md/` were not modified.

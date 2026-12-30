# Stage 7 — Profit

## Scope

Does a fixed-seed 365-day year make the calibrated rainfall regime
consequential, or is the forecast cosmetic?

## What works

- The engine-level causal chain is real and deterministic: seeded wet/dry chain
  → Gamma precipitation → `updateSoilWithFlux` → ET deficit →
  `etDeficitYieldFactor` → `dailyQuality` → yield → harvest settlement. This is
  planted in code and partly pinned by unit tests.
- The forecast itself is explicitly advisory: `FORECAST_ADVISORY_BASIS`,
  `settlementInput: false`; it is derived from truth with horizon-scaled noise
  and never enters settlement. So the *forecast* is intentionally cosmetic —
  the *realized* regime is what settles.

## What is broken or missing

- **High — the published rainfall-regime profit counterfactual is a generic
  soil-fertility proxy, not a precipitation mechanism.** In
  `src/farmbench/runner/lifecycle-drivers-environmental.ts`:

  ```ts
  soilLens(
    'rainfall-regime-farmer',
    'soil.N/P/K + organic matter',
    FERTILE,
    DEPLETED,
    ['wet-regime', 'dry-regime'],
  )
  ```

  The arm labels say wet/dry regimes, but `soilTransform` patches N/P/K/OM on
  two otherwise identical soils. In `docs/reference/scripted-year-baseline.json`
  the `rainfall-regime-farmer` entry has deltaCents `142479` with the same
  `carefulHash`/`controlHash` as `flood-waterlogging-farmer`,
  `soil-erosion-runoff-farmer` and `dryland-water-stress-farmer`. (F-03)
- **High — the committed scripted 365-day reference does not harvest a crop.**
  `scripted-year-baseline.json` shows `harvestedCropLots: 0` and negative
  profit for all three seeds. There is no published profitable year driven by
  rainfall. (F-03)
- **Medium — the forecast is climate-blind** (F-01), so on the public surface
  the regime only enters through daily observation and settlement, not through
  planning.
- **Not executed — this audit did not run a complete 365-day tool-driven
  season.** A full sampler loop through `invokeTool(session, 'end_phase')`
  needs 1,460 ticks and is too slow for this pass; no live model provider was
  invoked. The claim "profit is consequential" therefore rests on the
  source-level settlement chain and the reference artifact, not on a freshly
  executed profitable run.

## Verdict for this stage

The calibrated rainfall regime is **consequential in the engine** but **not
yet demonstrated as consequential at the agent/profit surface**: the published
profit probe is a soil proxy, the scripted baseline has no harvest, and the
forecast that would let an agent trade around rain ignores the active regime.

## Fixes

- Replace the `soilLens('rainfall-regime-farmer', ...)` registration with a
  precipitation/regime transform (e.g. patch `climate.regime.kind` and
  `precipitationMultiplier` on an identical soil) so the careful arm is genuinely
  a dry/wet-regime plan. Keep the `wet-regime`/`dry-regime` labels honest.
- Repair the scripted 365-day driver (or add a rainfall-regime driver) so it
  plants and harvests; publish per-seed yield, moisture, and profit alongside
  the nominal rainfall total.
- Make forecasts regime-aware (F-01) before declaring the planning loop
  complete.
- Add a regression test that the rainfall arm's hashes differ from the soil
  lens hashes.

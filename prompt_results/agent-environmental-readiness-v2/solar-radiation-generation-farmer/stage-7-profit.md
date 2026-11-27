# Stage 7 — Profit

Question: does a fixed-seed 365-day year reward high-radiation years and punish low ones, or is solar revenue cosmetic?

## Design intent

`lat.md/environmental-systems.md#Environmental readiness integration` promises careful-vs-neglect counterfactuals on a fixed seed; `lat.md/season-workflows.md` fixes the season horizon at 365 days.

## What works (source-verified)

- The engine itself is radiation-consequential (stages 2/5): a pure-function runtime probe gave distinct first-year solar cash across seeds 1/2/3 and a ~14% spread between the high- and low-radiation seeds, so a longer run with real settlement would reward radiation.
- `src/farmbench/runner/lifecycle-drivers-environmental.ts#COUNTERFACTUAL_SPECS` has an entry with id `solar-radiation-generation-farmer` (`:919-925`), arms `['sunny','low-radiation']`, and `src/farmbench/runner/scenario-library.ts#runLensCounterfactual` (`:788-826`) replays the two arms on one seed and checks `deltaCents > 0`.

## What is broken / missing for an AI agent

- **High:** that entry is `powerLens(...)` (`:522-559`), not a solar driver. It sets `extendedSystems.power.availabilityFactor` (1 vs 0.5) — a field read only by NAV scoring (`src/farmbench/engine/scoring.ts#environmentalQualityBreakdown`, `:449-456`) — and injects a synthetic `electricity` inventory lot worth 80,000 vs 10,000 cents. It never calls `convert_field_to_energy` or `settle_energy_contracts`, so the published delta does not prove radiation changes settled revenue.
- **High:** `runLensCounterfactual(lensId, seed?, days = 1)` defaults to **one day**, and `runAllLensCounterfactuals` (`:830-838`) calls it with no `days` argument. The committed evidence is therefore not a 365-day season.
- No `solar_year` lifecycle driver or radiation-varying scenario exists in `src/farmbench/runner/lifecycle-drivers.ts`; the scripted year only exercises a digester (`lat.md` notes this, and no solar step was found in current source).

## How to fix

- Add a 365-day `solar_year` driver with `convert_field_to_energy` + `settle_energy_contracts` on seeds 1/2/3, publish cash/NAV per seed, and require careful > control on realized **cash** from settlement.
- Replace the `powerLens` proxy entry for this id with that driver-backed spec; keep the proxy only if explicitly marked `proxy: true` and excluded from profitability claims.

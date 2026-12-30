# Stage 7 — Profit (fixed-seed 365-day consequence)

Does per-field microclimate actually change a field's end-of-year result when the regional weather is identical, or is it cosmetic?

## What the docs promise

- `lat.md/environmental-systems.md` — `MICROCLIMATE_CATALOG` seeds per-field frost/hail/drydown profiles; `weatherForField` is the single basis for forecast and settlement.
- `lat.md/spatial-realism.md` — 1 m grid and zones are always on in the single realism mode.
- `lat.md/weather.md` — "field effects are derived views layered on top [of daily weather]".

## What the runtime probe shows (`runtime-probed`, seed `1`)

1. **No natural heterogeneity at start.** The opening state has one field, `F-001`, whose
   `microclimateForIdentity('F-001', 'home_place_40')` resolves to `benchmark-loam` (all neutral).
   There is no second field and no seed-dependent profile. So a 365-day run on seed 1 begins with
   *no* per-field microclimate difference at all.
2. **The persona's counterfactual lens returns zero.** Calling
   `runLensCounterfactual('field-microclimate-farmer', '1')` returned:

   ```json
   {
     "lens": "field-microclimate-farmer",
     "family": "environmental",
     "seam": "growing crops yield",
     "arms": ["sheltered", "exposed"],
     "seed": "1",
     "carefulNavCents": 22050959,
     "controlNavCents": 22050959,
     "navDeltaCents": 0,
     "cashDeltaCents": 0,
     "deltaCents": 0,
     "pass": false
   }
   ```

   The spec is `cropLens('field-microclimate-farmer', 'growing crops yield', 160, 80, ['sheltered','exposed'])`
   (`lifecycle-drivers-environmental.ts:896`), i.e. it patches `yieldPotentialPerAcre` on the first
   field (`cropTransform` → `pairedCropStand`) and runs the default **1-day** horizon. It never
   sets a `FieldWeatherProfile`, never calls `weatherForField` and never reaches harvest. The seam
   hashes differ (`7b04…` vs `4434…`) but the NAV delta is 0, so the published lens says the
   persona's edge is worth nothing.
3. **The engine mechanics do move settlement** (`source-verified`, plus unit tests): profile
   drydown moves harvest moisture (`harvest-moisture.ts`), the hail multiplier moves physical
   quality and kill-gate intensity (`agronomy.ts`), and the frost pocket moves the frost-kill
   minimum (`agronomy-field-weather.ts`). What is missing is a seed world where two fields actually
   carry different profiles and a season long enough to observe them.
4. **Full 365-day scripted season probe: blocked by runtime budget.** The scripted year
   (`runScriptedFarmYears('1', 1, 'dispatcher', …)` and `farmbench run --seed 1 --driver
   scripted_farm_year --years 1`) did not finish within a 5-minute and 10-minute timeout
   respectively; the `noop_loop` year also exceeded 120 s in this container. A prelude
   `set_field_microclimate` call did succeed (`PRELUDE set_field_microclimate OK`) before the
   scripted year timed out. This is recorded as a `blocked` runtime claim, not a pass.

## Verdict for the stage

**Fail** — on fixed seed `1` the per-field microclimate tech tree is not consequential out of the
box: the opening farm is one neutral field, acquired fields get no profile, and the matching
environmental lens reports `deltaCents: 0` and `pass: false`. Even with profiles set by hand and
the engine plumbing verified, a full-year outcome comparison could not be completed in this
environment.

## Fixes (with the earlier stages)

- Seed the opening farm with at least two non-neutral profile slots, and give auction fields a
  profile (`land-auctions.ts#fieldForParcel`). (F-01, F-02)
- Rebuild the `field-microclimate-farmer` lens as a year-horizon counterfactual that sets real
  `FieldWeatherProfile` values on two fields and settles harvest (not a `yieldPotentialPerAcre`
  patch), or mark it `proxy`. (F-07)
- Fix the harvest frost gate (F-03) and grid coupling (F-05) so the per-field profile reaches the
  actual yield/moisture settlement paths.
- If a full-year scripted probe is a release gate, add a budgeted/short-horizon smoke variant so
  audits do not block on a >10-minute run.

## Evidence

- `runtime-probed`: `/tmp/mc-probes/probe-lens.ts` (lens result), `probe-orientation.ts`,
  `probe-identity.ts`, `probe-surface.ts`, `probe-year.ts` (timed out; `PRELUDE` line only),
  `noop_loop` year (>120 s).
- `source-verified`: `src/farmbench/runner/lifecycle-drivers-environmental.ts:534-548, 896`;
  `src/farmbench/runner/scenario-library.ts:896-935`; `src/farmbench/engine/scenario.ts:716`;
  `src/farmbench/engine/weather.ts:961-1085`; `src/farmbench/engine/harvest-moisture.ts:22-95`.


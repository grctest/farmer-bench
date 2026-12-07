# Stage 1 — Orientation

Does the agent see seasonal pressure coming?

## What works

- `get_observation`, `get_herd_status` and the livestock status tools are always available ([[tool-catalog#Observation and memory]]); `get_herd_status` publishes `bcsTrend` and per-herd condition ([[src/farmbench/tools/registry/foundation.ts]]).
- Husbandry derives weather from the regime-aware `weatherForRunDay` ([[src/farmbench/engine/livestock-husbandry.ts#herdDiscipline]]), so the hot `tMaxC` and wet `precipMm` that drive fly and lameness are the same truth the rest of the engine sees.
- `manage_livestock` programme status exposes drench, fly and footbath stamps ([[src/farmbench/tools/livestock/registry-livestock-parasites.ts]]).

## What is broken or missing

- Fly and lameness pressure are not published as a single readout; the agent must infer them from programme stamps, `bcsTrend` and notices. `lamenessScoreForHerd` is computed in the tick but not surfaced directly.
- The footbath/shear status is split across `manage_livestock` (parasites) and `dip_footbath`/shear in `animal-care`, so there is no one place to see the seasonal plan.

## How to fix

Publish `lamenessScore`, `flyStrikePressure` and the footbath/shear expiry in `get_herd_status`. See findings.

# Stage 6 - Planning response

Does the agent's crop and planting choice change with the regime and show up
in yield?

## What works

- A wet/dry/heat/cool regime reaches the same daily weather the crop model
  consumes (`src/farmbench/engine/weather.ts:1946-1990`), so planting-date and
  crop-choice decisions see the shifted baseline.
- `growingSeasonShiftDays` reaches GDD accumulation
  (`src/farmbench/engine/agronomy.ts:1330`), so the regime changes development
  timing as well as water.
- The regime is visible through `get_climate` before the agent commits work.

## What is broken or missing

- There is no decision support tying the regime to a recommended action: no
  outlook, no crop-suitability hint, no planting-window advice. The agent must
  infer everything from the raw record.
- Because the persisted regime starts at year 0 with a duration of several
  years, a single 365-day scored run usually sees only one regime, so "plan for
  the multi-year sequence" cannot actually be exercised within the run.
- No seeded comparison of a regime-aware versus regime-blind strategy exists in
  the committed evidence (`lat.md/environmental-systems.md#Environmental
  readiness integration` lists other counterfactuals but not this lens).

## Fix

- Publish the deterministic outlook (stage 1) and a small regime-to-crop
  suitability table the agent can query.
- Add a counterfactual lens in `lifecycle-drivers-environmental.ts` that plants
  the same crop with and without regime-aware timing.

# 07 — Profit

**Scope.** Does a fixed-seed 365-day year make the regime baseline
consequential, or is it a cosmetic label?

## What works

- The regime baseline is **physically consequential inside the engine**, not a
  cosmetic label: the same seed and day produce materially different rain,
  temperature, solar and wind under each regime (see the table in
  [04-weather-application.md](04-weather-application.md)), and those feed
  soil water, water stress, GDD progression, frost and fieldwork, which in turn
  feed yield and settlement.
- The seed-to-regime mapping is deterministic and varies across seeds, so two
  fixed-seed attempts can face genuinely different seasons (`seed 1` neutral,
  `seed 2` drought, `seed 6` wet, `seed 7` heat at year 0).
- Multi-year runs preserve the regime and its history across years, so a
  longer-horizon attempt can plan against a persistent wet/dry baseline.

## What is broken or missing

**F-05 (Medium) — a default 365-day year only ever sees climate year 0.** The
multi-year tech tree this lens is named for — persistence across years,
duration bands and whiplash suppression — cannot affect a standard one-year
attempt. Only `--years > 1` exercises it. The committed reference artifact is
`"years": 1`.

**The committed fixed-seed 365-day year is not profitable, so the regime's
profit contribution is unmeasured.** In
`docs/reference/scripted-year-baseline.json`, seeds 1, 2 and 3 all finish with
`harvestedCropLots: 0` and `profitable: false`
(seed 1: −23,045,970c; seed 2: −27,508,202c; seed 3: −16,597,981c). The
scripted reference driver is too weak to demonstrate that a regime-aware crop
or planting choice turns a profit, so the "does it make a fixed-seed year
consequential?" question cannot be answered from the shipped artifact.

**F-11 (Low) — the lens counterfactual is not the climate mechanism.** The
`multi-year-climate-regime-farmer` entry in
`src/farmbench/runner/lifecycle-drivers-environmental.ts` is
`cropLens('multi-year-climate-regime-farmer', 'growing crops yield', 170, 60, …)`,
which patches the crop stand's yield to 170 vs 60 directly; it does not vary
the climate regime. The shipped counterfactual (+1,760,000c on seed 3 in
`scripted-year-baseline.json`) therefore proves a generic crop-yield lens, not
a regime effect.

**F-02 (High) — ET0 does not respond to the regime**, so the profit channel
via irrigation demand / evapotranspiration stress is muted: a hot/dry year is
not more evaporative in the live engine.

## How to fix

1. Add a committed multi-year reference run (`years: 3–5`) so persistence and
   whiplash suppression are in the scored evidence.
2. Fix the crop-yield reference path (why the scripted driver harvests 0 lots)
   or add a regime-aware scripted operator scenario that plants a suitable
   crop under each regime, so yield and profit differences can be attributed
   to the regime.
3. Replace the `multi-year-climate-regime-farmer` counterfactual with a
   regime-driven one: run the same seeded state with the active regime forced
   to drought vs neutral (or wet) and compare NAV.
4. Fix ET0 (F-02) so the evapotranspiration channel priced by yield and water
   costs moves with the regime.

Evidence: `source-verified` + `runtime-probed` + `artifact`

# 03 — Persistence

**Scope.** Does the climate state advance across years with wet/dry
persistence and whiplash suppression?

## What works

- `src/farmbench/engine/weather.ts#advanceClimateState` is the single
  persisted-regime authority. It keeps an active regime until
  `endsYearIndex`/`endsDay`, rolls the expired record into a bounded history
  (`.slice(-12)`), then draws the next year's candidate via
  `climateRegimeStateForYear`.
- **Multi-year persistence** is real: each regime carries a duration drawn
  within the catalog's `min_years`/`max_years`. Runtime probe: seed 2's
  year-0 drought record is created with `endsYearIndex: 2` (a 3-year run);
  neutral year 0 on seed 1 ends year 1; subsequent years keep the active
  regime without re-drawing.
- **Whiplash suppression** is real and runs on the persisted history:
  the last two history labels and the candidate are mapped by
  `climateToWeatherRegime` and tested with
  `src/farmbench/engine/calibrated-weather.ts#isWhiplashSequence`; a
  wet→dry→wet or dry→wet→dry triple is replaced by neutral. Runtime synthetic
  probe: history `[wet, drought]` + candidate `wet` (seed 2 year 2) →
  `kind: neutral`, `regimeId: climate-neutral`; the same history with
  `[neutral, drought]` + candidate `wet` is kept.
- The climate system runs first in the standard tick set
  (`src/farmbench/engine/systems.ts#standardSystemNames`), before scheduler
  and agronomy, so an expired regime never reaches the scheduler.
  `createClimateSystem` also validates the catalog shape once at construction.
- The coarse wet/normal/dry year label is also carried into the live weather
  Markov multiplier (`WET_REGIME_PROBABILITY_MULTIPLIER`) on every daily read.
- `state.climate` is part of persisted state, so a multi-year run
  (`farmbench run --years N`) keeps the regime and history across years.

## What is broken or missing

**F-05 (Medium) — persistence is invisible in a default 365-day year.** A
standard scored season is 365 days and only ever occupies climate year 0. The
duration (`min_years`/`max_years`), `history`, and whiplash suppression can
therefore never fire in a normal attempt — they require `--years > 1`. The
shipped reference artifact (`docs/reference/scripted-year-baseline.json`) is a
single year (`"years": 1`), so nothing in the committed evidence exercises
multi-year persistence.

**F-07 (Low) — suppressed whiplash produces an unmatched catalog id and the
candidate's duration.** The whiplash branch sets
`regimeId: 'climate-neutral'` while the catalog's neutral id is
`climate-normal`. `get_climate` looks the definition up by
`catalog.climate.regimes.find(r => r.id === active.regimeId)`, so a
whiplash-suppressed year returns `definition: null`. The branch also spreads
`...candidate` first, so a neutralized year keeps the candidate's
`endsYearIndex` (e.g. a drought's 1–4-year band) rather than neutral's 2–5-year
band.

**F-12 (Info) — fallback path agrees with the catalog only by accident.** When
`state.climate` is undefined (before the first tick) `resolveWeatherForDay`
calls `climateRegimeForYear(seed, yearIndex, input.climateCatalog)`, but the
observation/weather read paths pass no `climateCatalog`; the function then
falls back to hard-coded bands (0.12/0.24/0.34/0.45) that differ from the
catalog probabilities. This is another symptom of F-01.

## How to fix

1. Seed `state.climate` at run creation so persistence starts on day 1
   (see [01-orientation.md](01-orientation.md), F-01); pass `catalog.climate`
   through every `weatherForStateRead` read path so the fallback never uses
   hard-coded bands.
2. Resolve the neutral id from the catalog in the whiplash branch
   (`catalog?.regimes.find(r => r.kind === 'neutral')?.id ?? 'climate-normal'`)
   and, when suppressing, recompute the neutral duration band instead of
   keeping the candidate's `endsYearIndex`.
3. Add a committed multi-year (3–5-year) fixed-seed reference run and a unit
   test that drives `advanceClimateState` through an actual rollover with
   duration and whiplash, asserting history growth, `endsYearIndex` and the
   suppressed-range neutral record.

Evidence: `source-verified` + `runtime-probed`

# Stage 3 — Decay

**Question:** does `PARASITE_DECAY_PER_REST_DAY` lower the load on rest days, and does a long rest
reach a visible floor?

## Design intent (docs)

- `lat.md/livestock-systems.md#Housing and grazing` — `PADDOCK_REST_DAYS_REQUIRED = 21`,
  `RESIDUAL_MIN_CM = 8`; `checkRotation` refuses an unrecovered paddock; `restPaddockGrowth` and
  `PARASITE_DECAY_PER_REST_DAY` recover pasture between bouts; `advancePaddocksNight` is the
  nightly rest clock so rotation is reachable from a fresh opening.
- `lat.md/weather.md#Daily weather` — season length (Mar–Oct growth) bounds regrowth, not decay.

## What works (source-verified)

- `src/farmbench/engine/grazing.ts#101` — `PARASITE_DECAY_PER_REST_DAY = 0.95` (multiplicative).
- `src/farmbench/engine/grazing.ts#107` — `PARASITE_LOAD_FLOOR = 0.01` (clean floor).
- `src/farmbench/engine/grazing.ts#115-127` — `decayParasiteLoad(load, days)` geometric-decays
  toward the floor: `max(floor, load × 0.95^days)`; a load already at/below the floor is returned
  unchanged so a clean paddock is never raised; inputs are validated. Long rest visibly reaches
  the floor (a load of 1 needs ~90 rest days to hit 0.01 under `0.95^days`).
- `src/farmbench/engine/grazing.ts#335-378` — `restPaddockGrowth(...)` (alias `restPaddock`,
  381) regrows forage, recovers a degraded ceiling past the required rest, and applies
  `parasiteLoad: decayParasiteLoad(paddock.parasiteLoad, input.days)` (374).
- `src/farmbench/engine/grazing.ts#388-455` — `advancePaddocksNight(...)` is the nightly rest
  clock: each unoccupied paddock gains a rest day, regrows in season, recovers its ceiling past
  21 days, and sheds one day of parasite decay (448-450). Occupied paddocks are pinned at
  `restDays: 0` (408-411), so a continuously grazed paddock never silently decays at night.
- `src/farmbench/engine/livestock.ts#450-460` — the Night system actually calls
  `advancePaddocksNight` with the persisted paddocks and the set of occupied paddock ids. This
  is the fix that makes nightly decay live (absent paddock field stays absent — byte-identical
  for runs without the seam).
- `src/farmbench/tools/registry/housing.ts#207-241` — `restHousingPaddock` routes the vacated
  paddock of a `rotate_pasture` through `restPaddockGrowth` with 7 days, so rotation both rests
  and decays the source paddock immediately.
- `src/farmbench/engine/observe-views.ts#884-892` — `daysToClean` inverts the same decay to give
  the agent a visible "rest days to clean" estimate (built but not currently published — see
  `01-orientation.md`).

## Broken / missing for an AI agent

- **[Low] Weather-blind decay.** `decayParasiteLoad` uses a fixed 0.95 per rest day; larval
  mortality actually depends on temperature and moisture. The `advancePaddocksNight` call site
  already has `runWx`/season context (`livestock.ts#450-459`) but passes none into the decay, so
  a winter rest and a warm wet rest decay identically.
- A paddock that is continuously occupied gets **no** nightly decay (by design at 408-411), so
  the only way to lower load is a physical rotation; there is no rest action on an occupied
  paddock. This is intentional but must be discoverable — currently it is not in any readout.
- `PARASITE_CLEAN_FLOOR` is duplicated as a literal (`observe-views.ts#676 = 0.01`) rather than
  imported from `grazing.ts#PARASITE_LOAD_FLOOR`; the two can drift, which would make
  `daysToClean` disagree with the persisted floor.

## Fix (exact file/symbol)

1. `src/farmbench/engine/grazing.ts#decayParasiteLoad` — accept an optional weather/larval-
   mortality factor (e.g. `{ tempC, wetState }`) and scale `PARASITE_DECAY_PER_REST_DAY`; thread
   it through `restPaddockGrowth` and `advancePaddocksNight`.
2. `src/farmbench/engine/livestock.ts#450` — pass the nightly weather into that factor while
   keeping the default (no weather) byte-identical for existing runs.
3. `src/farmbench/engine/observe-views.ts#676` — replace the `PARASITE_CLEAN_FLOOR = 0.01`
   literal with a re-export/import of `grazing.ts#PARASITE_LOAD_FLOOR` so one authority owns it.

**Status:** decay, floor and nightly clock are live; weather sensitivity and floor ownership are
minor gaps. (Resolved since the prior audit: nightly rest decay is no longer dead.)

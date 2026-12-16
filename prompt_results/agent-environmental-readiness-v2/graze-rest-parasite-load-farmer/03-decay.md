# Stage 3 — Decay

Question: does `PARASITE_DECAY_PER_REST_DAY` lower the load on rest days, and does a long rest reach a visible floor?

## What works

- **source-verified** `PARASITE_DECAY_PER_REST_DAY` is 0.95 and `decayParasiteLoad(load, days)` is `load × 0.95^days`, applied both by the nightly rest clock (`advancePaddocksNight` → `decayParasiteLoad(paddock.parasiteLoad, 1)`) and by `restPaddockGrowth` for a due rest.
- **source-verified** the decay is exponential: 21 rest days leave ~34% of the load, 60 days ~5%, so a long rest visibly lowers it (never exactly zero).
- **source-verified** the rest clock and the rotation gate share `PADDOCK_REST_DAYS_REQUIRED` (21), so a recoverable paddock is also a legitimate graze target.

## Gaps

- The decay is independent of weather: a hot dry rest and a freezing rest decay identically, even though larval survival is weather-driven.
- Nothing floors the load, so it can only approach zero asymptotically - a precise but unbounded rest requirement.
- Dung/hatch from the herd standing in the paddock is not added back while resting.

## Fix

- Scale decay by temperature/moisture (larval mortality) from the daily weather, and add a small floor or a "clean" threshold readout.

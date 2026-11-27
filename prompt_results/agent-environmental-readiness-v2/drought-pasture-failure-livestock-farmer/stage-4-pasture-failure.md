# Stage 4 — Pasture failure

**Question:** does declared drought wither pasture through growing-season and growth functions?

**Design intent:** `lat.md/livestock-systems.md#Housing and grazing` describes paddock rest/growth; `lat.md/weather.md#Climate regimes` lists drought regime bands.

**Source-verified mechanics:**
- `src/farmbench/engine/grazing.ts:133-145` — `isPastureGrowingSeason(cropYearDay)` is true only inside `PASTURE_GROWTH_START_DAY..END_DAY` (Mar–Oct).
- `src/farmbench/engine/grazing.ts:108-113` — `DROUGHT_FORAGE_FACTOR = 0.1`, `droughtForageFactor(drought)` returns 0.1 or 1.
- `src/farmbench/engine/grazing.ts:151-174` — `paddockGrowthKgHa` returns 0 outside the season and multiplies water/nitrogen-limited regrowth by `droughtForageFactor(input.drought)`.
- `src/farmbench/engine/livestock.ts:425` — the nightly pasture update scales `forageKgHa` by `droughtForageFactor(drought)` for fields with `pastureAcres > 0`.
- `src/farmbench/engine/livestock-tick.ts:942-949,988` — `pastureIntake` feeds `pastureFeedKgPerHead`; winter/top-up paths consider `!isPastureGrowingSeason(cropYearDay)`.
- `src/farmbench/engine/forage.ts:140-151` — a declared drought also reduces standing grazed forage via `droughtWitheredForage`.

**Assessment:** Fully live and correctly tied to the calendar. A drought inside the growing season cuts daily regrowth to 10%; outside it, growth is already zero, so the mechanic is date-bounded as documented.

**Caveat:** the livestock path keys on the event flag while `forage.ts:592-594` also accepts the climate regime — the same authority split as F1. No source defect beyond that.

**Fix:** resolved by the shared `droughtActiveForState` helper in F1.

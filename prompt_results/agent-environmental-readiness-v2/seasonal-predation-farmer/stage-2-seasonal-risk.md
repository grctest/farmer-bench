# Stage 2 — Seasonal risk (seasonal predation)

## Intent

`lat.md/events-markets.md` intends seeded seasonal predator bands that vary nightly risk with the calendar.

## Verified implementation

- `PREDATOR_PROFILES` (`engine/predation.ts:32`) defines per-predator `peakDay`/`spreadDays`/`killP`. `source-verified`.
- `predationRisk` (`:364-422`) computes a seeded seasonal factor `0.2 + 0.8 × max(0, 1 - |day - peakDay| / spreadDays)` (`:383-389`), multiplied by `killP` and a uniform draw, then reduced by controls, guardians, disposal and carcass attractant. `source-verified`.
- `predationRiskView` (`:440`) converts probability to `nightlyRiskPct`, `peakDay`, `daysToPeak` for the agent. `source-verified`.
- The night tick invokes `predationRisk` at `:628`. `source-verified`.

## Verdict

**Works.** Seasonal bands are live and seeded, not cosmetic.

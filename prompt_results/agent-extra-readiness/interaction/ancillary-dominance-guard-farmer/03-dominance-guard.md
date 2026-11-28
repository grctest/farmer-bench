# Stage 3 — Dominance guard

Does `ancillaryDominanceGuard` block income from dominating at a live boundary?

## Intent (docs)

`lat.md/enterprise-economics.md#Ancillary income`: the guard "stops ancillary income from dominating the score".

## Source-verified

- `src/farmbench/engine/ancillary-income.ts#ancillaryDominanceGuard:190-200` returns true when `grossCents >= phaseAncillaryCapCents(phase)` or season income ≥ `SEASON_ANCILLARY_CAP_CENTS`. **[source-verified]**
- Live caller: `tools/registry/finance.ts#record_ancillary_income:2137-2145` computes `dominanceTripped`/`dominanceBlocked`, and `recordedCents` is clipped to `remainingCap` and `remainingSeasonCap` (`:2156-2159`). **[source-verified]**

## Runtime probe (seed 1) — [runtime-probed]

`ancillaryDominanceGuard(6000, 'morning') → true` (the morning cap is exactly 6,000¢). The guard is a ceiling check only; there is no dynamic dominance ratio (F3).

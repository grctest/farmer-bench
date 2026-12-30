# Stage 12 — Profit, invariants and repeatability

**Stage verdict: Partially functional (source-verified, not runtime-probed).**

Reference season used for the reasoning (not executed):
seed `scenario-farm-year`, ruleset `realism_v1`, scenario `farm-year-1y`
(`scripted_farm_year`), horizon 365 days × 4 phases (1,460 ticks).

## Fixed-seed 365-day tile ledger (source-derived)

| Item | Source formula | Example (100-acre field) |
|---|---|---|
| Install once | `round(acres × 95,000)` | 9,500,000 ¢ |
| Annual tile maintenance | `round(acres × 250)` | 25,000 ¢ |
| Annual waterway maintenance | `round(acres × waterwayFraction × 1,200)` | e.g. 3.75% slope → 0.094 frac → 11,250 ¢ |
| Storm blowout | seeded `uniform` vs `stormTileBlowoutProbability`, ≤1 crop year | probabilistic |
| Blowout repair | `round(acres × 95,000 × 0.08)` | 760,000 ¢ |
| Condition decay | 0.015/yr intent, but F-02 nets to 0 | 1.0 always |
| Condition floor | 0.35 (unreachable from age) | — |
| Tile value in NAV | `95,000 × acres × condition × effective/design` | 9,500,000 ¢ at condition 1, free outlet |

Per-year running cost on a 100-acre system: 25,000 ¢ + waterway maintenance;
an expected blowout adds 760,000 ¢ in the blowout season. The install is a
capital cost that lands in `structures` NAV, so it is not an expense but a
capitalised asset whose value decays only after a blowout.

## Invariants and persistence

- `assertDrainageState` is one of the registered phase-boundary invariants, so
  design bounds, fraction bounds, condition bounds and the 0.25 trafficability
  cap persist across tick, phase and year boundaries.
- `tileCondition`, `tileBlowout`, `tileBlowoutDetail`, `installYearIndex`,
  `lastBlowoutYearIndex`, `outletControl`, `outletBlocked`, `assetServiceFactor`,
  `pondDepthMm`, `trafficabilityGain` are all plain `FieldDrainage` records that
  survive serialization (see `state/invariants-extra.ts:2550+`).

## Repeatability

- A second season re-enters the same Night path: the annual maintenance posts
  again on day 1, the storm roll is re-armed because `lastBlowoutYearIndex`
  differs from the new year, and the grid (including any persisted blowout
  detail/condition) persists.
- Second-season expectations that do not hold: tile condition doesn't degrade
  (F-02), the design choice made in season 1 is preserved but no price signal
  distinguishes designs (F-01).

## Technical vs economic

- **Technical support**: source-verified end-to-end with the exceptions in
  `findings-and-fixes.md`.
- **Economic viability**: not established. No fixed-seed 365-day season was
  executed. Source arithmetic shows the drainage benefit is mediated by yield
  and trafficability and is conditional on the season's wetness and on how
  often a blowout occurs.

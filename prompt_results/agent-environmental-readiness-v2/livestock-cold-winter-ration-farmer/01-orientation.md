# Stage 1 — Orientation

Does the agent see winter pressure versus supply: cold forecast, wind-chill, herd status, feed and bedding reserves, housing capacity?

## What works

- The observation view resolves regime-aware weather once (`src/farmbench/engine/observe-views.ts:2870`) and projects `tMinC`/`tMaxC`, humidity and wind into the weather view (`:1719-1741`).
- Herd status publishes wind chill and the cold-danger flag from `coldStressIndex`/`stressIsDangerous` (`observe-views.ts:2558-2569`), bedding dry/stale flags from `BEDDING_DRY_DAYS` (`:2600-2626`), and the cold-wet risk assessment (`:2611-2629`).
- Feed and water reserves are published through reserve quality/coverage helpers (`src/farmbench/engine/livestock-reserves.ts:297-356`), including frozen-water fraction.
- Housing and shelter are persisted herd seams (`shelterKind`, `state/herd-state.ts:325`), and housing capacity is used by `HERD_HOUSING_CAPS` in the tick.

## What is missing or weak

- There is no single "winter pressure vs supply" summary: the agent must combine weather, coverage days, bedding age and housing headroom from separate fields.
- Bedding freshness is reported with two different windows across surfaces (see [04-bedding.md](04-bedding.md)), so the orientation read can say "dry" while the husbandry path says "stale".
- Confined housing implicitly assumes heated water inside `winterRationForHousing` (`grazing.ts:559`). Correction from the enhancement pass: the orientation/frozen-water views do not rely on that helper - they read the real heater state (`livestock-tick-helpers.ts:206-215`; `livestock-reserves.ts:321-323,789`; `effectiveWaterHeated` at `livestock-husbandry.ts:728-738`) - and the helper's water outputs are unconsumed. The orientation view does not understate winter water risk today.

## Evidence

- `src/farmbench/engine/observe-views.ts:1719`, `:2558`, `:2600`
- `src/farmbench/engine/livestock-reserves.ts:297`
- `src/farmbench/engine/grazing.ts:559`
- `src/farmbench/engine/state/herd-state.ts:325`

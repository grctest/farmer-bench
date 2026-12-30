# Freeze fraction

## Scope

`waterFreezeFraction`, the resulting cut in drinkable share, and how the agent
learns the cut.

## Relevant design and code

- `lat.md/nutrient-herd-detail.md` — "Reserves and mortality": "`waterFreezeFraction` removes up to 75 % of water below −5 °C and all of it below −15 °C unless heated".
- `lat.md/livestock-systems.md` — water sufficiency and the shared freeze helper.
- `src/farmbench/engine/livestock-reserves.ts#waterFreezeFraction` (line 100).
- Consumers: `reserveQualityReport` (same file), `livestock-tick-helpers.ts#drinkableWaterShare` / `waterAvailabilityForHerd`, `water-operations.ts#waterSystemStatus` / `checkStockWater`, `grazing.ts#rotationGate` / `paddockWaterShare`.

## The implemented curve (`source-verified`)

`waterFreezeFraction(tMinC, heated = false)`:

| `tMinC` | heated | frozen share | drinkable share |
|---|---|---|---|
| `> 0` | any | 0 | 1 |
| `0` | false | 0.25 (`−t/5·0.5 + 0.25` at t = 0) | 0.75 |
| `−2.5` | false | 0.50 | 0.50 |
| `≤ −5` | false | 0.75 | 0.25 |
| `≤ −15` | false | 1.00 | 0 |
| any | true | 0 | 1 |

`heated` short-circuits to 0 at any temperature. The curve throws on a
non-finite `tMinC`. `checkStockWater` treats `frozen < 0.25` as `clear`, so a
`clear` round only happens above 0 °C (consistent with the curve).

## Runtime evidence (`runtime-probed`, seed `1`)

- `dailyWeather('1', 279).tMinC = −7.3` → `waterFreezeFraction(−7.3, false) = 0.75`,
  `waterFreezeFraction(−7.3, true) = 0`.
- `manage_water_ops action=trough` on day 279 returned
  `{ clear: false, frozenFraction: 0.75 }` and charged 600 c.
- `waterSystemStatus` for a 300 L reserve returned `freezeFraction: 0.75`
  and `supplyL: 75`; after `installTroughHeater` it returned
  `freezeFraction: 0`, `supplyL: 300`, `heaterEffective: true`.
- After the Night tick (`end_phase` × 4), the herd persisted
  `waterQuality.frozenFraction = 0.75` and the observation published
  `drinkableSharePct: 25`, `drinkableWaterL: 79.1`.
- Before the Night tick, the observation published
  `frozenWaterFraction: 0`, `drinkableSharePct: 100` — see F-03.

## How the cut reaches the settlement (`source-verified`)

- `livestock-tick-helpers.ts#drinkableWaterShare` returns
  `(1 − waterFreezeFraction) × qualityScore × sizingShare`; `herdSufficiency`
  uses it as `waterAvailability` against the per-quarter water need
  (`dailyWater/4`).
- `livestock.ts#updateLivestock` consumes
  `min(group.waterReserveL × waterAvailability, waterNeeded)`, preserving the
  frozen remainder in the physical reserve (matches the doc).
- `waterSystemStatus.supplyL = reserve × (1 − freezeFraction) × serviceFactor`;
  the nightly `herdHasTickReserves` notice fires when that is below the
  quarter need.
- `grazing.ts#paddockWaterShare = 1 − waterFreezeFraction × 0.9` (a 10 %
  buffer relative to the herd trough share). `rotationGate` refuses rotation
  when `waterFreezeFraction >= 0.5`.

## What works

- The curve is single-source, documented, bounded and deterministic.
- The nightly tick and the water-system status both apply the same helper.
- The freeze fraction is persisted on the herd after the Night tick and is
  readable as `drinkableSharePct` in the observation and in
  `get_herd_status` reserves.

## What is broken or missing for an AI agent

1. **The observation never computes the freeze share** (F-03):
   `herdDecisionProjection` uses `DEFAULT_ALERT_T_MIN_C = 10`
   (`observe-alerts.ts:3202`), so `herds[].nutrition.frozenWaterFraction`
   reads `0` on a −7.3 °C day. The same constant also drives
   `reserveAlerts(state)` (`observe-alerts.ts:3424`), so the
   `reserve:water-frozen:<herd>` alert can never fire from weather.
2. **The cut is only learned after it has already been applied.** Before the
   Night tick there is no `frozenFraction` and no forecast-derived alert; the
   agent learns the 75 % cut the morning after the health hit, unless it
   computes `waterFreezeFraction` itself from the forecast `tMinC`.
3. **The freeze share is computed from the regional daily `tMinC`
   (`waterSystemStatus` → `weatherForRunDay`), not the field/paddock
   microclimate** used by `weatherForField`; paddock water can therefore be
   modelled at a temperature different from the field it sits on. Low impact
   for a single-farm trough, but it means the same paddock can show a
   different `waterFreezeFraction` than its soil/field read.
4. **The `thaw` action contradicts the freeze model** (F-05): `manage_water
   waterAction=thaw` sets `waterQuality.heated = true`, permanently pinning
   `waterFreezeFraction` to 0 for 1,800 c. The share is no longer a function
   of weather after that point.

## Fixes

- Compute and publish the freeze share from the real day temperature in
  `herdDecisionProjection` and `reserveAlerts`; add a forecast-driven
  pre-night warning using `waterFreezeFraction(forecast.tMinC, heated)`.
- `registry-livestock.ts` (`waterAction === 'thaw'`): do not write
  `heated: true`; set a same-day thaw marker (e.g. `stockWaterClearDay` or a
  `thawedDay` field) that `stockWaterHeated`/`drinkableWaterShare` honour for
  one day only, or charge the heater price for a permanent flag.
- If paddock microclimate matters, resolve the temperature through the same
  `weatherForField`/`weatherForStateRead` input used by the rotation gate and
  parity-test the two helpers.

## Status

- Evidence class: `source-verified` + `runtime-probed`
- Runtime probe: seed `1`, day 279, `waterFreezeFraction`, `waterSystemStatus`,
  `manage_water_ops action=trough`, observation before/after Night
- Outcome: **mechanic works; agent-visible reporting is wrong until it is too late**


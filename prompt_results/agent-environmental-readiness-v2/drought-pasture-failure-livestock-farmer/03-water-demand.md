# Stage 3 - Water demand

The declared drought raises per-head water demand by 1.5x. This stage checks
whether that demand is applied, consumed and observable.

## What works (source-verified)

- `src/farmbench/engine/livestock-reserves.ts` line 63 defines
  `LIVESTOCK_DROUGHT_WATER_NEED_MULTIPLIER = 1.5`.
- `src/farmbench/engine/livestock-tick-helpers.ts#herdSufficiency` lines 354-356
  computes `waterNeedPerHead = dailyWaterL / 4 * (drought ? 1.5 : 1)`; that need
  feeds `waterSufficiency` (lines 357-368), which feeds condition drift and
  `dailyMortality` (`livestock-reserves.ts` lines 194-268 via
  `settleMortality`, `livestock-tick-helpers.ts` lines 387-494).
- `src/farmbench/engine/livestock.ts#updateLivestock` consumes
  `update.waterLPerHead` from the usable reserve every tick (lines 240-269), so
  a drought really drains water 1.5x faster and really raises mortality when it
  runs out.
- The fill ceiling uses the same multiplier:
  `src/farmbench/tools/livestock/registry-livestock.ts` lines 2425-2435, and
  the care credit in `src/farmbench/engine/care.ts` lines 637-642.

## Gaps for an agent

- **The shortfall notice and reserve readouts ignore the multiplier** (Medium,
  carried M1). `src/farmbench/engine/livestock-tick.ts#herdHasTickReserves`
  line 400 computes `waterNeedL = head * daily_water_l_per_head / 4` and line
  431 prints that number. `reserveQualityReport`
  (`livestock-reserves.ts` lines 295-377) has no drought input and is used by
  `get_herd_status` (`foundation.ts` lines 384-393), `observation` reserve
  alerts (`observe-alerts.ts` lines 4156-4163, 3009) and `herdRationStatus`
  (`livestock-ration.ts` lines 1546-1576). During drought they understate the
  daily need by a third, so "water under one day" and the stock-water notices
  fire late while mortality is already priced on the higher need.
- **The water actions are not addressable from the advertised schemas** (High,
  new H4). `manage_water`'s provider schema has neither `herdId` nor
  `quantityL`, and `manage_livestock` has no `herdId`
  (`docs/reference/tools/livestock-2.json`, `livestock.json`), so the fill
  action cannot be expressed by a schema-following caller.
- **Trough sizing ignores demand** (Low): `sizeWater`
  (`livestock-ration.ts` lines 474-495) sizes spaces and flow from head count
  only, so the 1.5x drought need never changes the adequacy verdict.
- **The multiplier is flat** (Low, carried L1): severity is not used even
  though a severity function exists.

## Fix

Thread the resolved drought flag into `reserveQualityReport`, `reserveAlerts`,
`herdRationStatus` and `herdHasTickReserves`, publish the effective need and the
multiplier in `get_herd_status`, and name `herd_id`/`quantityL` in the water
tool descriptions.

## Verdict

**Functional settlement, blind readout.** Drought really raises consumption and
mortality; the agent-facing numbers do not show it.

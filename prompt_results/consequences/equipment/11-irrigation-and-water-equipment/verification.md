# Verification - irrigation and water equipment

## Source-derived checks (performed)

- `equipment.json`: irrigation pivot (T2, 12 L/h, 100 L, 28-day lead,
  12,000,000c, no used/lease) not opening.
- `scenario.ts#STRUCTURES`: `water_system` structure (condition 70, 500,000c);
  well/pump infrastructure kinds are registered.
- `water-rights.ts`: `WINTERISATION_DEADLINE_DAY = 280`,
  `WINTERISATION_COST_CENTS = 6,000`, `BURST_PIPE_REPAIR_COST_CENTS = 65,000`,
  `BURST_REPAIR_WINDOW_DAYS = 21`, `PIPE_BURST_IRRIGATION_CODE`,
  `pipeBurstIrrigationGate`, `applyBurstToField`, `clearBurstFromField`.
- `water-operations.ts`: `servicePivot` (6,000c, +8 pts), `checkStockWater`,
  `STOCK_WATER_ICE_BREAKING_CENTS = 600`, `TROUGH_HEATER_COST_CENTS = 3,500`.
- `infrastructure-assets.ts#pumpDependentOrdersGate` and the once-per-field/day
  exposure notice.
- `water-operations.ts` lines 282/457/555 call `dailyWeather(seed, day)` - not
  regime- or year-aware (F-11-01; `weatherForStateRead` is the documented single
  resolver).

## Positive/negative scenarios (source-derived)

- N: no water right -> gate rejection with sentence. P: right -> pass.
- N: skip winterisation + cold snap -> burst 65,000c, 21-day disable; P: repair ->
  cleared, second repair free.
- N: failed pump -> irrigation and stock water blocked. P: repair -> unblocked.
- N: pivot over field A then field B -> `WRONG_FIELD` until configured.

## Replay / year-boundary assertions

- Right annual limit invariant `usedMl <= annualLimitMl + 1e-9`; guard uses
  absolute ordinals; burst repair marker prevents a second charge.

## Explicit non-re-probed statement

Runtime not re-probed; no probe authorized. No tests, lint, typecheck,
`lat check`, full checks or providers were run. Verdicts are source-verified.

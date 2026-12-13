# Stage 7 - NAV scoring

Verdict: **works**. Sensor capital is a real NAV bucket, not a pure loss; it
depreciates only by a cliff at catalog expiry.

## What the stage promises

`sensorCapitalCents` should bucket the capital at settlement rather than losing
it.

## What the code does

- `src/farmbench/engine/scoring.ts#sensorCapitalCents` (385-408):
  - iterates `state.sensors`, skips inactive;
  - finds the catalog definition by `sensorId`; unknown ids fall back to
    `sensorResidualCents(sensor.kind)` (392-394);
  - computes expiry as install date + `lifetimeDays` and returns 0 after expiry
    (395-407);
  - otherwise adds the full catalog `costCents`.
- It feeds the NAV breakdown at `scoring.ts:849` (`const sensors = sensorCapitalCents(state)`),
  summed by `navAssetTotalCents` (`sensors` bucket, 1408-1431), and the terminal
  settlement maps it into the equipment recovery pool
  (`scoring.ts:1753-1760`).
- `src/farmbench/engine/info-sensors.ts#sensorResidualCents` (254-266) maps a
  public sensor kind to a catalog cost, documented as "at or below its purchase
  cost so buying one cannot mint net asset value".

## What works

- The purchase is not scored as a pure expense: cash falls by the price while
  the sensor bucket rises by the same price, so NAV is neutral at purchase.
- Expired hardware stops carrying value, so a dead device cannot inflate NAV.
- The terminal recovery counts sensors with equipment, so insolvency recovery
  sees them.

## Notes

- Valuation is a cliff, not depreciation: full cost for the whole lifetime,
  then zero. That is conservative and documented as residual; not a defect.
- `get_sensors` quotes `residualBySensorId` from the catalog for every stored
  sensor, including expired ones (info-economy.ts:433-449); it is a readout, not
  NAV.

Runtime: **not re-probed**.

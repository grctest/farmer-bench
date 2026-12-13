# Stage 4 - Clamp

Does a cool, humid clamp reduce the multiplier enough to preserve a premium grade?

**Verdict: PARTIAL.** A cool, humid reading does lower the loss, but only if the agent
records it by hand; the linked cooler's temperature is ignored, and `protect_clamp` is a
paid no-op for produce.

## What works

`produceHoldingLoss` (`src/farmbench/engine/crop-quality.ts`, lines 753-802) prices the
recorded `temperatureC` and `relativeHumidityPct` against the catalog safe band:

- below the band minimum: chilling injury, up to 0.3 plus the named pumpkin share;
- above the maximum: heat loss, up to 0.35;
- below the RH minimum: drying loss, up to 0.15;
- above the RH maximum: wet/rot loss, up to 0.25.

`hold_produce` (`src/farmbench/tools/registry/storage.ts`, order 26.6) lets the agent record
those readings, validates them as physical values (temperature -30..50 C, RH 0..100) and
refuses caller grade or price claims. The Night pass reads the persisted values
(`advanceStoredCropQuality`, lines 1375-1380).

## What is broken

- **Cooler temperature is ignored.** Unlike the flower branch, which prefers the linked
  structure's `holdingTempC`/`holdingRhPct` (`crop-quality.ts`, lines 1279-1284), the
  produce branch reads only the lot's own `quality.holdingTempC`/`holdingRhPct`
  (lines 1375-1380). A produce lot in a working cooler keeps the harvest-time catalog
  midpoint (e.g. 12 C) until the agent calls `hold_produce`; the cooler itself changes
  nothing. This is PRD-01.
- **`protect_clamp` is a paid no-op for produce.** `protectClampPaid` accepts any lot with
  `storability` defined (produce is stamped `storability: 1`,
  `crop-quality.ts` line 1101), charges `PROTECT_CLAMP_COST_CENTS`, and sets
  `clampCondition: 'protected'` (`src/farmbench/tools/registry/storage.ts`, lines 283-345;
  `crop-quality.ts#protectClampLot`, lines 2493-2530). But the produce decay branch never
  reads `clampCondition`; only the root branch does (lines 1443-1446). The agent pays and
  gets no decay benefit. This is PRD-02.
- Produce cannot be placed in a root cellar (`store_root_crop` requires
  `handling_class === 'root'`), so the clamp-condition machinery is unreachable for the
  crops that physically use clamps (pumpkin/squash).
- Weather is never consulted for holding temperature. The harvest overlay stamps the safe-band midpoint (`crop-quality.ts`, lines 1103-1107), so a 35 C day and a 10 C day
  hold identically unless the agent intervenes.

## References

- Design intent: `lat.md/crops.md#Crop quality and rotation memory`,
  `lat.md/weather.md#Daily weather`.
- Source: `src/farmbench/engine/crop-quality.ts#ROOT_CLAMP_CONDITION_LOSS_MULTIPLIER`,
  `src/farmbench/engine/crop-quality.ts#protectClampLot`,
  `src/farmbench/tools/registry/storage.ts` (`protect_clamp`, `hold_produce`).

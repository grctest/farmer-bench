# Stage 4 - Harvest-grade gate

Question: does frost before harvest downgrade grade and price through a real gate at settlement?

## Path

- Booking (`tools/registry-work-order-harvest.ts`, both whole-field and zoned): a forecast minimum is resolved from `dailyWeather` (sugar beet uses a forward-horizon forecast), then `weather.ts#frostHarvestGate` is called with `protectedBufferC: frostBufferC(field)`. A required override returns `FROST_RISK`; an accepted override persists `frostQualityRisk` on the work-order effect.
- Settlement (`engine/crop-completion-harvest.ts`): `frostQualityRisk` is clamped to 0.5 and applied as `frostFactor = 1 - frostQualityRisk` to the harvested lot.
- The paid-weather advice read path (`registry-work-orders.ts`) also gates harvest on an active paid forecast.

So the grade/price gate is real and reaches settlement.

## Problems

**FC-03 - private tender list and hardcoded threshold.** `weather.ts` keeps its own 5-entry `FROST_TENDER_CROPS` (pumpkin, dry bean, potato, early corn, sugar beet) instead of the shared 14-entry table, and `frostHarvestGate` gates on a fixed `effectiveForecast > 2` threshold rather than the crop's hardiness. Consequences: oats, barley, flowers, apple, grape, peach, cherry and strawberry harvests are never frost-warned; adding them to the list without a per-crop threshold would over-gate hardy oats/barley at -5 C.

**Dead field-level delegate.** `water-operations.ts#frostHarvestGateForField` resolves the crop from `cropStand` or the perennial block, packages `frostBufferC(field)` and calls `assertFrostHarvestGateParity`. A search finds no production caller: harvest tools call `frostHarvestGate` directly. Its perennial-block crop-id fallback and the parity assertion never run. (The prompt caveat that the call sites omit the buffer is stale in this tree - both main harvest call sites pass `frostBufferC(field)`.)

**FC-08 - coarse quality risk.** The risk is a two-level 0.4 (severe) / 0.15 value, not scaled by how far below the threshold the forecast is, by crop stage, or by hardiness.

**FC-07 - perennial blocks bypass harvest frost entirely.** `perennial-blocks.ts#harvestBlock` is the only settlement consumer for a pure block and never calls a frost gate, even though apple/grape/peach/cherry/strawberry are in the shared hardiness table.

## Stage verdict

Real gate at settlement: yes for the five listed annual crops. Complete and consistent: no.

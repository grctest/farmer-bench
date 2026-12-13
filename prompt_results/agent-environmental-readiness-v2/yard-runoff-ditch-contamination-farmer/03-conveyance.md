# Stage 3 - Conveyance

Do `waterwayConveyanceShare` and `waterwaySedimentLossKgHa` carry the routed mass into the
waterway?

**Verdict: YES for field sediment; NO for yard-routed mass.**

## Source path

- `src/farmbench/engine/tile-drainage.ts#waterwayConveyanceShare` (lines 361-365):
  `clamp(waterwayFraction * 8 * condition, 0, 1)` - a grassed waterway with a high
  fraction and good condition conveys more flow.
- `src/farmbench/engine/tile-drainage.ts#waterwaySedimentLossKgHa` (lines 618-636):
  `rainMm * slopePct * 2 * (1 - fraction * condition)`, capped at 5,000 kg/ha - a
  maintained waterway loses less soil.
- `src/farmbench/engine/tile-drainage.ts#waterwaySedimentLossForField` (lines 643-658)
  combines them (`loss * (1 - 0.25 * conveyance)`) and is consumed by
  `src/farmbench/engine/agronomy.ts` (line 1490) and by `get_drainage_risk`
  (`src/farmbench/tools/registry/observability.ts`, line 2479). That is a live field
  path.

## The yard gap

`yardRunoffRouting` does not call `waterwayConveyanceShare` or
`waterwaySedimentLossKgHa`; its contamination risk is
`0.3 + rain/50 + nutrientLoad/100`, independent of waterway condition. So even when the
routing helper is bypassed into `routedToDitch: true` (no live caller does), the routed
effluent mass is never carried into the waterway sediment/condition model. The single
"conveyance share" the lens describes is not the one used for the yard.

## Fix sketch

Pass the field's `waterwayConveyanceShare` and the day's slope into `yardRunoffRouting`,
scale `contaminationRisk` by conveyance (a well-maintained waterway delivers more effluent
to the ditch, a degraded one gullies), and add the routed nutrient mass to the waterway
sediment/condition loss so the two models share one mass balance.

## References

- Design intent: `lat.md/land-water.md#Drainage`.
- Source: `src/farmbench/engine/tile-drainage.ts#waterwayConveyanceShare`,
  `src/farmbench/engine/tile-drainage.ts#waterwaySedimentLossForField`.

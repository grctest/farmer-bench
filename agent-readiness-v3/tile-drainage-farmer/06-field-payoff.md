# Stage 6 — Field payoff

**Question:** do trafficability gains reopen fields sooner, and does that reach yield?

## Intended behavior (lat.md)

`drainageTrafficabilityGain` reopens drained fields sooner
[[lat.md/land-water.md#Drainage]]; `isTrafficable` gates fieldwork and soil water factors limit
yield [[lat.md/crops.md#Soil]]. Yield is potential reduced by water and other stresses
[[lat.md/crops.md#Yield and harvest]]. `tileReopensField` clears saturation excess above the
0.95 trafficability threshold when soil is warm enough
(`src/farmbench/engine/tile-drainage.ts#tileReopensField`).

## What works now

- The standard agronomy tick computes `trafficable` as
  `!floodActive && (isTrafficable(soil) || (field.drainage && tileReopensField(...)))`
  (`src/farmbench/engine/agronomy.ts`, lines 679–689). This is the live trafficability payoff.
  `isTrafficable` (`src/farmbench/engine/soil.ts#isTrafficable`, lines 444–452) uses the
  `fraction < 0.95` rule; `soilTrafficabilityReason` (`#321`) names `saturated`/`frozen`.
- Probe (seed 1, healthy soil water 140 mm, temp 10 °C): field stayed `trafficable:true` across
  20 advanced days, both tiled and control — the opening soil is not saturated enough for the
  tile gate to matter. A targeted math probe of a saturated field with a healthy tile
  (`tileCondition:1`, coefficient `12`) returns `tileReopensField:true` at 10 °C, `false` at
  0 °C (frozen), and `false` for an otherwise identical untile field — so the gate works when a
  wet window actually occurs.
- Yield path is live: `drainedWaterloggingFactor` is applied to `physicalQuality` in
  `src/farmbench/engine/agronomy.ts` lines 838–848 on any field with a `drainage` seam, and is
  folded into crop quality accumulation that harvest settlement reads
  (`src/farmbench/engine/crop-completion.ts`, `applyCropWorkOrderCompletion`). Probe of the
  factor: healthy tile on saturated soil gives materially more relief than no tile; a degraded
  tile (`tileCondition:0.05`) gives almost none (`0.137` vs `0.133` undrained).
- The realism (zoned) path also uses `drainedWaterloggingFactor` per cell
  (`src/farmbench/engine/spatial-nutrients-spray-health.ts`, lines 430–448), so the two rulesets
  share the same waterlogging math.

## What is broken / missing now

- **The payoff is a boolean, not a graded gain (D-05).** `drainageTrafficabilityGain`
  (`src/farmbench/engine/tile-drainage.ts#drainageTrafficabilityGain`, line 183) returns a flat
  `0.25` and has no callers. The live `tileReopensField` is binary: it either reopens the field
  when excess ≤ effective coefficient, or not. There is no partial early reopening proportional
  to drainage investment.
- **`dailyTileDrainageMm` is dead (D-05).** Water is never physically removed from
  `soil.waterMm` by tile. So "reopens sooner" is implemented as a factor override, not as actual
  dewatering; the soil water the agent sees (`get_field_status.soilWaterMm`) does not fall faster
  on tiled ground (probe: tiled and control both ~140 mm after 20 days).
- **Condition/blowout silently erase the payoff.** A blown tile drops the effective coefficient
  to 15% of design, and the repair order is `proposed` (D-04), so a neglected blowout can keep a
  field effectively undrained for the rest of the season with no yield-path alert.
- No alert tells the agent that trafficability was recovered *because of* drainage; the field
  view only flips `trafficable` to `true`.

## Exact fixes

1. Wire `dailyTileDrainageMm` into the soil/agronomy night pass so `soil.waterMm` genuinely drops
   on tiled fields; then re-derive `isTrafficable` from the updated water rather than OR-ing a
   boolean override.
2. Replace the binary `tileReopensField` branch with a graded gain using
   `drainageTrafficabilityGain` scaled by condition/outlet, so partial drainage gives partial
   early access.
3. Emit a `drainage` observation field (`trafficabilityGain`, `waterloggingFactor`, `drainedMm`)
   per field so the agent can see and attribute the payoff; surface a high-severity notice when a
   blowout removes trafficability gains.

See [D-03, D-04, D-05](findings-and-fixes.md).

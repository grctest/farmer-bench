# Stage 3 — Operation

**Question:** is daily drainage live, do waterlogging factors improve, and do controlled-drainage
outlet settings actually change anything?

## Intended behavior (lat.md)

`setDrainageOutlet` "writes a controlled-drainage setting on the field"
[[lat.md/land-water.md#Water operations]] via `manage_water_ops` outlet actions
([[lat.md/tool-catalog.md#Info, compliance, and systems]]). Drainage is supposed to improve
waterlogging conditions ([[lat.md/land-water.md#Drainage]],
`src/farmbench/engine/tile-drainage.ts#drainedWaterloggingFactor`).

## What works now

- `manage_water_ops action=outlet` is reachable and mutates state: seed-1 probe
  `{"action":"outlet","fieldId":"F-001","mode":"controlled"}` → `OK`, and
  `manage_water_ops status` returned `outlets:[{"fieldId":"F-001","mode":"controlled","setDay":1}]`.
  The implementation is `src/farmbench/engine/water-operations.ts#setDrainageOutlet` (lines
  308–336); it writes `outletControl` and `outletSetDay = state.clock.day`. Invalid modes are
  rejected with `VALIDATION_ERROR` in the registry (`water-operations.ts#waterOpsToolEntries`,
  lines 82–100). The tool costs `0` and is available in M/A/E.
- The **waterlogging → yield** path is live in standard ruleset:
  `src/farmbench/engine/agronomy.ts` lines 838–848 chooses `drainedWaterloggingFactor` on a
  tiled field vs `waterloggingStressFactor` on an untiled one, folding the result into
  `physicalQuality`. Probe with saturated soil: tiled `0.137` vs undrained `0.133` for a badly
  degraded tile; a healthy tile (`tileCondition:1`, no blocked outlet) gives substantially more
  relief because `reliefShare = eff/design = 1`.
- Trafficability reopening is live: `src/farmbench/engine/agronomy.ts` lines 679–689 ORs
  `tileReopensField(...)` into `field.trafficable`. `tileReopensField`
  (`src/farmbench/engine/tile-drainage.ts#tileReopensField`, lines 194–221) is seeded, gated by
  `soilTempC >= 2`, and compares saturation excess against the effective coefficient.

## What is broken / missing now

- **Controlled drainage is cosmetic (D-01).** `outletControl` and `outletSetDay` are written but
  never read by any consumer. `effectiveDrainageCoefficientMmPerDay` (`tile-drainage.ts#91`)
  only reads `tileInstalled`, `tileCondition`, `tileBlowout`, `outletBlocked`.
  `tileBlowoutProbability` (`#tileBlowoutProbability`, lines 256–295) declares `outletControl`
  and `outletSetDay` in its input type but never uses them in the formula;
  `stormTileBlowoutProbability` (`#302`, lines 322–334) forwards only `tileCondition`,
  `outletBlocked`, `yearsSinceInstall`. Probe:
  `tileBlowoutProbability({rainMm:50,slopePct:3,outletControl:'controlled'})` and the identical
  call with `'free'` both return `0.05966666666666667`; effective coefficient is `12` for both.
- **Daily drainage is not simulated (D-05).** `dailyTileDrainageMm`
  (`src/farmbench/engine/tile-drainage.ts#dailyTileDrainageMm`, lines 103–112) has no callers in
  `src/`. `updateSoilWithFlux` (`src/farmbench/engine/soil.ts#updateSoilWithFlux`, lines 343–371)
  drains only texture-based excess above field capacity; it never consults tile. So installing
  tile does not actually remove standing water from the soil water pool — it changes yield and
  trafficability factors, not the water state.
- `drainageTrafficabilityGain` (`src/farmbench/engine/tile-drainage.ts#drainageTrafficabilityGain`,
  line 183) is dead code: no callers; a constant `0.25` if tiled. Trafficability comes only from
  the boolean `tileReopensField` path.
- `decayTileCondition` (`#decayTileCondition`, lines 378–391) is dead: tile condition never ages
  from roots/silt/traffic within a season, so long-run drainage performance never degrades.

## Exact fixes

1. Implement controlled-drainage semantics in `src/farmbench/engine/tile-drainage.ts`: add a
   control factor to `effectiveDrainageCoefficientMmPerDay` (e.g. `controlled` reduces the
   coefficient outside a wet window and raises blowout probability when held per
   `outletSetDay`), and actually consume `outletControl`/`outletSetDay` in
   `tileBlowoutProbability` / `stormTileBlowoutProbability`. Re-probe that free vs controlled
   diverge.
2. Call `dailyTileDrainageMm(field.drainage, excessMm)` in the agronomy/soil night pass and
   subtract the drained mm from `soil.waterMm` (thread the drainage seam into
   `src/farmbench/engine/soil.ts#updateSoilWithFlux` or apply just after it in
   `src/farmbench/engine/agronomy.ts`), so drainage physically lowers water.
3. Replace the boolean `tileReopensField` gate with a graded factor that uses
   `drainageTrafficabilityGain`, and call `decayTileCondition` on a yearly cadence in the night
   pass so condition drifts as documented.

See [D-01, D-05](findings-and-fixes.md).

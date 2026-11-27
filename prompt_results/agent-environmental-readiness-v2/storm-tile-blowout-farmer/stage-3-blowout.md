# Stage 3 — Blowout

**Question:** does a blowout actually reduce drainage capacity (`applyTileBlowout`)?

## What works

- `applyTileBlowout` (`src/farmbench/engine/tile-drainage.ts:442-458`) sets `tileBlowout: true`, clears the outlet block, multiplies `tileCondition` by 0.6 and `waterwayCondition` by 0.7, and returns an engine-derived `repairCostCents` (`tileBlowoutRepairCostCents:432-439`).
- The capacity math is real: `effectiveDrainageCoefficientMmPerDay` (`:117-133`) applies a 0.15 blowout factor, condition, outlet and control factors, so a blown run drops from the design coefficient to 15% of it. `tileReopensField` (`:276+`) then keeps a saturated field closed longer.
- The blowout notice `TILE_BLOWOUT` is emitted once per field/day with `repair work queued` text (`agronomy-field-weather.ts:115-128`), and the roll uses a dedicated `weather` stream draw keyed by field and day (`:105-112`).

## What is broken / missing for an agent

- Capacity loss does **not reach yield**. `drainedWaterloggingFactor` (`tile-drainage.ts:193-219`) only returns <1 when water-filled pore space exceeds 0.85, with at most a 0.05 relief share. The live caller passes a *dynamic* WFPS (`src/farmbench/engine/agronomy.ts:848` via `crop-zones.ts#dynamicWaterFilledPoreSpace:1157-1167` = `waterMm / (saturation*1000)`), but `waterMm` is capped near field capacity (120–260 mm, `soil.ts:157-173`) while `saturation*1000` is 240–510 mm — WFPS tops out around 0.5–0.7 in shipped physics. The 0.85 threshold is therefore unreachable and `drainedWaterloggingFactor` returns 1 for tiled, untiled and blown fields alike (F-49-01).
- This means the only live consequence of a blowout is delayed trafficability reopening and a negligible erosion change; harvested yield, lot value and NAV are unchanged by tile condition.

## How to fix

Re-scale `drainedWaterloggingFactor` to the same plant-available-water domain used by `isTrafficable` (e.g. trigger above 0.95 PAWF rather than 0.85 WFPS), or pass `waterMm / fieldCapacityMm` and retune the band. Add a seeded counterfactual asserting that a blown field's `physicalQuality`, harvested yield and NAV are strictly lower than a repaired control on the same field.

**Docs:** `lat.md/crops.md#Soil`, `lat.md/land-water.md#Drainage`.

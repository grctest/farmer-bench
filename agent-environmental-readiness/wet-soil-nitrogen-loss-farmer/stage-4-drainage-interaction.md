# Stage 4 — Drainage interaction

Can the agent install tile and change waterlogging and the timing of N loss? **Installation and trafficability work; the N-loss coupling does not.** `install_tile` is a real paid tool and `tileReopensField` genuinely reopens saturated fields, but the tile design coefficient never drains the soil-water pool that drives leaching, `dailyTileDrainageMm` has no production caller, and the yield-side waterlogging factor reads a static saturation constant.

## What works

- `install_tile` is registered (`src/farmbench/tools/registry/field-work.ts:872-1013`) and mutates real state: it validates the design, checks cash, posts a `Tile installation` ledger entry, debits cash, and writes `field.drainage = installTile(...)` (`:951-1002`). Its fallback schema exposes `spacingM`, `depthM`, `drainageCoefficientMmPerDay`, `wetSpotFraction`, `waterwayFraction`, `tileCondition`, `waterwayCondition`. [[lat.md/land-water#Drainage]]
- `installTile` / `validateTileSystem` / `tileInstallationCostCents` are implemented (`src/farmbench/engine/tile-drainage.ts:57-100`). The agronomy tick carries `drainage` forward (`agronomy.ts:853`).
- **Trafficability relief is live.** `tileReopensField` (`tile-drainage.ts:233-260`) is called in the agronomy tick (`agronomy.ts:789-799`): a tiled field above the 0.95 trafficability threshold reopens when its effective design coefficient clears the excess water, while frozen ground never reopens (`:254`). `get_field_status` publishes `trafficable` and the drainage record (`observability.ts:161,173`).
- **Controlled-drainage retention is live but only reduces drainage.** `manage_water_ops` can set `outletControl` via `setDrainageOutlet` (`src/farmbench/engine/water-operations.ts:340-355`, tool at `src/farmbench/tools/registry/water-operations.ts:109`). `controlledDrainageRetention` returns 0.35–0.6 for a controlled outlet (`:391-405`), and that value is passed as `drainageRetentionFactor` into `updateSoilWithFlux` (`agronomy.ts:698-701`), which scales drainage down (`soil.ts:352-358`) and therefore reduces leaching.

## What is broken or missing for an AI agent

- **F-06 — `dailyTileDrainageMm` is dead code.** The function (`tile-drainage.ts:135-145`) caps drainage by the effective coefficient, but a byte-level scan found no production caller: it appears only in `tile-drainage.ts` and in `tests/unit/engine/agronomy-environment-depth.test.ts:335,618`. Installing tile therefore does **not** add water removal to the `updateSoilWithFlux` water balance (`soil.ts:345-365`) — the soil-water pool that sets WFPS, denitrification and leaching is identical whether or not tile is installed. Tile changes trafficability, not N loss, through its design coefficient.
- **F-05 — the yield waterlogging channel reads static saturation.** `physicalQualityRaw` calls `waterloggingStressFactor` (or `drainedWaterloggingFactor` when drained) with `cropNutrients.soil.saturation` (`agronomy.ts:972-982`), a texture constant of 0.415–0.51 (`soil.ts:88-132`). `waterloggingStressFactor` returns 1 for values ≤ 0.85 (`src/farmbench/engine/yield.ts:82-92`), so the stress is always neutral and `drainedWaterloggingFactor`'s relief (`tile-drainage.ts:152-178`) is meaningless. No amount of tile changes yield through this path.
- **Controlled outlet is an N-retention lever the agent cannot reason about.** Retention *increases* water held in the profile (good for avoiding nitrate leaching, bad for denitrification risk) but the tool returns no explanation of that tradeoff, and `controlledDrainageRetention` is only nonzero when the agent explicitly sets `outletControl: 'controlled'` — which `install_tile` does not do (`field-work.ts:987-999`).
- **No drainage/N-loss observation.** `get_field_status` returns the drainage object but no derived `effectiveDrainageCoefficientMmPerDay`, `drainageMm`, or `tileReopensField` result, and there is no alert telling the agent that a controlled outlet is retaining nitrate-carrying water.

## How to fix

1. Call `dailyTileDrainageMm(field.drainage, excessWaterMm)` in the agronomy tick where `updateSoilWithFlux` currently computes drainage, and add the result to the water removed (or pass it as a separate `tileDrainageMm` input to `updateSoilWithFlux`), so tile design actually lowers WFPS and shifts loss timing. Add a seeded test comparing tiled vs untiled WFPS and leaching over the same rain path.
2. Replace the static `soil.saturation` argument at `agronomy.ts:976-981` with dynamic WFPS (`waterMm / (saturation * 1000)` plus transient ponding), so `waterloggingStressFactor` and `drainedWaterloggingFactor` can actually differentiate a drained field.
3. Surface `effectiveDrainageCoefficientMmPerDay`, today's `drainageMm`, `outletControl` and `tileReopensField` in `get_field_status` and add a drainage/N-loss alert with `enablingTool: 'manage_water_ops'` when a controlled outlet is holding water.

## Evidence

Source-verified: `tile-drainage.ts:57-100,135-145,152-178,233-260`; `field-work.ts:872-1013`; `agronomy.ts:698-701,789-799,853,972-982`; `water-operations.ts:340-355,391-405`; `water-operations.ts` tool registry at `tools/registry/water-operations.ts:109`; `soil.ts:88-132,345-365`; `yield.ts:82-92`; `observability.ts:161,173`. Runtime probe unavailable (environment EIO), see folder README.

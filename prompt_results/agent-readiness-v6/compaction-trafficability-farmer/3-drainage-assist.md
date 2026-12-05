# 59 Stage 3 — Drainage assist

Gate verdict: **Partial** (source-verified). CT-03 resolved.

| Tool/schema | Registration | Handler | Mutation | Night caller | State | Observation | Ledger/NAV | File:symbol | Class | Gate |
|---|---|---|---|---|---|---|---|---|---|---|
| `install_tile` `*` (Night mutation dispatcher-blocked) | `fieldWorkToolEntries` order 19 | validates caller spacing/depth/coefficient within `TILE_DESIGN_BOUNDS`, fractions 0–1, frozen≤0 °C refused, cash check | `field.drainage{tileInstalled,tile,wetSpotFraction,…}` | agronomy-field-weather drains daily | drainage record | drainage risk enabling tool | debit `structures`/credit `cash` = acres×95,000¢ (`DEFAULT_TILE_SYSTEM.installCostCentsPerAcre`) | `tools/registry/field-work.ts:1259`; `engine/tile-drainage.ts#installTile:161,#tileInstallationCostCents:143` | source-verified | Partial |
| `manage_water_ops` `action=outlet\|block\|unblock` `M/A/E` | `waterOpsToolEntries` order 105.1 | `setDrainageOutlet`/`setDrainageBlocked` then `setOutletBlocked` single writer | `outletBlocked/outletControl` | `effectiveDrainageCoefficientMmPerDay` in tick | drainage | status outlets list | none (no charge for block) | `tools/registry/water-operations.ts:248-309`; `engine/tile-drainage.ts#setOutletBlocked:171` | source-verified | Pass |
| `repair_tile` `M/A/E` | `infrastructureToolEntries` order 60.02 | `tileBlowoutRepairCostCents`, cash gate, `repairTileBlowout`; completes bound order with `repairCostCents:0` anti-double-post | `tileBlowout:false` | agronomy weather roll creates blowout+order | drainage | blowout notice + repair enabling tool | debit `structures`/credit `cash` once | `tools/registry/infrastructure.ts:922-1009`; `engine/agronomy-field-weather.ts:92-191`; `engine/tile-drainage.ts#applyTileBlowout:569,#repairTileBlowout:588` | source-verified | Pass |

Drainage→trafficability: `dailyTileDrainageMm`/`tileDrainageForSoilWater` feed `updateSoilWithFlux` (sole tile writer, lat `weather.md:41`); `drainageTrafficabilityGain` ≤0.25 and `tileReopensField` (frozen never reopens) feed agronomy `trafficable`. Blocked outlet ×0.25, blowout ×0.15, condition/asset derates multiply in `effectiveDrainageCoefficientMmPerDay:185`.

Finding C59-2 (Medium): install price is fixed per acre regardless of caller design — `drainageCoefficientMmPerDay` up to 50 (bounds :84-92) vs default 12 at the same 95,000¢/ac; `wetSpotFraction:0` also caller-set. Bigger/faster drainage for free.

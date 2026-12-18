# Stage 6 — Quality of service and enabling-tool gates

**Question:** is the drainage benefit gated on a real, qualified installation rather than a paid booking or a caller label, and are storm blowouts and outlet maintenance real follow-up states?

**Verdict: Pass on the gating principle and on blowout/outlet reality; the booked settlement lacks the field-state gate that the hire itself has (TDI-H1), and the blowout frequency is miscalibrated (TDI-M3).**

## Evidence matrix

| Claim | Authority (exact symbol) | Evidence class | Result |
|---|---|---|---|
| Benefit comes from a real tile install, not a label | `coop-system.ts#contractorTileInstallEffect` → `installTile`; the handler never reads a caller "drained"/"quality" flag | source-verified | Pass |
| Hire-time state gates | `hire-contractor.ts` lines 333–348: already tiled → `VALIDATION_ERROR`; `soil.temperatureC <= 0` → `VALIDATION_ERROR`; field must exist | source-verified | Pass |
| Settlement-time state gates | none for tiling: `settleDueContractorBookings` special-cases `till` (tillage/trafficability) and `combine_harvest`, not `tiling`; `contractorTileInstallEffect` returning `null` is silently ignored | source-verified | **Fail — TDI-H1** |
| A caller cannot declare the field drained by a booking label | no argument path reads such a label (schema may accept unrelated keys, but the handler reads only service/field/acres/window/rate/haul/spec inputs) | source-verified | Pass |
| `till_field`-style enabling expectation | none required for tiling: the hire performs the install in the same call; `CONTRACTOR_SERVICE_ENABLING_TOOL.tiling = 'hire_contractor'` | source-verified | Pass (by design) |
| Storm blowout is a real state | `agronomy-field-weather.ts#settleFieldWeatherAndSoil` rolls `blowoutProbabilityForField(..., storm:true)` at Night, calls `applyTileBlowout`, emits `TILE_BLOWOUT`, queues a `repair_tile` construct order | source-verified | Pass |
| Blowout throttles the benefit | `tile-drainage.ts#effectiveDrainageCoefficientMmPerDay` × 0.15 when blown | source-verified | Pass |
| Repair restores it | `repairTileBlowout`; `src/farmbench/tools/registry/infrastructure.ts#repair_tile`; `src/farmbench/engine/crop-interventions.ts#applyTileRepairCompletion` | source-verified | Pass |
| Repair charges once | `repair_tile` tool sets the bound order's `repairCostCents = 0` and completes it; `applyTileRepairCompletion` posts `effectData.repairCostCents` | source-verified | Pass |
| Outlet maintenance is real | `manage_water_ops` `outlet`/`block`/`unblock` → `src/farmbench/engine/water-operations.ts#setDrainageOutlet`, `tile-drainage.ts#setOutletBlocked`; blocked outlet × 0.25 coefficient; ditches/culverts/lanes derate via `assetServiceFactor` (`src/farmbench/engine/infrastructure-service.ts#applyInfrastructureServiceDerates`) | source-verified | Pass |
| Blowout probability is calibrated to its documented unit | doc says "per wet season" but the roll is per Night; constant 1 % base + slope term even with no rain | source-verified | **Fail (calibration) — TDI-M3** |

## Full trace

1. **Install quality.** Every tiling hire installs `DEFAULT_TILE_SYSTEM` (15 m spacing, 1.1 m depth, 12 mm/day, 95,000¢/acre catalog basis). There is no condition/quality draw on installation: a new system is as-new (`tileCondition` undefined → 1). Quality variation arrives later through annual decay (`decayTileCondition`, −0.015/yr floor 0.35), blowouts (×0.6 condition), and waterway condition.
2. **Blowout loop.** At each Night, if `drainage.tileInstalled && tile !== null && tileBlowout !== true` and no `repair_tile` order is pending, `settleFieldWeatherAndSoil` computes `stormTileBlowoutProbability` from today's rain/wind, slope, condition, outlet state, and rolls a seeded uniform on the `weather` stream at coordinate `tile-blowout:<fieldId>`. On a hit, `applyTileBlowout` sets `tileBlowout`, clears the outlet block, scales condition 0.6 and waterway 0.7, and a construct order is created with `repairCostCents = acres × tile.installCost × 0.08`.
3. **Repair loop.** The agent can repair through the tool `repair_tile` (direct, charges `tileBlowoutRepairCostCents`, posts `structures`/`cash`, completes the bound order with zero cost) or by completing the queued construct order (`applyTileRepairCompletion` charges the stored cost). Both stamp `lastTileInspectionDay/Year` (which nothing reads later).
4. **Outlet loop.** `manage_water_ops action:outlet` sets `free`/`controlled` (`controlledDrainageRetention` holds 35–60 % of flow, and raises blowout risk). `block`/`unblock` writes `outletBlocked` through `setOutletBlocked`; `setDrainageBlocked` only locates/validates the field and echoes, the tool performs the write. A failed ditch/culvert/lane/entrance asset writes `assetServiceFactor` into the field drainage, which multiplies the effective coefficient.
5. **What the agent cannot do:** declare the field drained, choose a tile design, or bypass the blowout/outlet derates. `install_tile` (field_work) is a second install authority at the 95,000¢ catalog cost; it applies the same `installTile` and exemptions (already tiled / frozen).

Source-derived blowout arithmetic for `F-001` (40 ac, class B → slope 3 %, condition 1, outlet free):
- dry night: `0.01 + 0.04·(3/15) = 0.018` → 1.8 %/night → ~6.6 expected hits/year before repair downtime;
- 10 mm rain night: base `0.01 + 0.00833 + 0.008 = 0.0263`, storm multiplier `1 + 1.4·0.4 = 1.56` → 4.1 %;
- repair bill per hit: `40 × 95,000 × 0.08 = 304,000¢` ($3,040) versus the 480,000–1,200,000¢ install.

## Stage findings

- **TDI-H1 (High):** the settlement path can charge without installing (frozen / already tiled) and still grants +2.
- **TDI-M3 (Medium):** nightly roll of a per-season-documented probability makes blowouts and repair costs dominate the service.

# Stage 3 — Per-zone GDD, maturity and repeat-cut parity

**Verdict: Partially functional** (source-verified). Finding **FFZ-02 (High)** — flower entries missing from the zone GDD tables and from `get_crop_guide`; zone GDD also omits the solar modifier used by the whole-field path.

## Gates

| Gate | Result |
|---|---|
| Exposed | Zone stand state and cut ledger exposed through `get_observation`/`get_zones`; GDD target in `get_crop_guide` is null for flowers (defect). |
| Reachable | `advanceAllZones` called by `createAgronomySystem` for every croppable zone each tick with `gddScale: frost ? 0 : 0.25`. |
| Executed | `advanceZoneTick` advances each zone's stand through `gddForDay` + `advanceCropStandTick`; `isZoneMature`/`isZoneHarvestReady` gate cuts. |
| Effective | Per-zone GDD accrues, stage reaches `flowering`, cut counter increments per zone on cut and resets GDD/quality between cuts. |
| Observable/recoverable | Per-zone stage/GDD in `get_observation`; cut counter only in raw `get_zones`/inventory (FFZ-04). |
| Settled/durable | `flowerCutting.cutsThisYear` persisted on zone stand; day-365/730 replay pinned by `assertFlowerCutRolloverReplay`. |
| Repeatable | Whole-field verb fans out to all zones; zone-scoped booking is an explicitly reported skip (`planHarvestFanout` outcome lines). |

## Evidence matrix

| Claim | Exact symbol | Class |
|---|---|---|
| GDD table lacks flowers; fallback 1200/10 | `crop-zones.ts#ZONE_GDD_TARGETS` (136–152), `#ZONE_GDD_BASE_C` (155–171), fallbacks at 531–532 and 1062 | source-verified |
| Catalog truth is 650/5 and 720/6.7 | `catalog/data/crops/cut_flowers.json`, `sunflower_flowers.json` | source-verified |
| Agent guide publishes null | `tools/registry/observability.ts#getCropGuide` line 1687 | source-verified |
| Live D/E path passes catalog GDD | `crop-zone-commit.ts:803–813, 886–894, 938–950` | source-verified |
| Zone advances each stand | `crop-zones.ts#advanceZoneTick` (686–843), `#advanceAllZones` (851–871) | source-verified |
| Maturity / harvest readiness | `#isZoneMature` (880–887), `#isZoneHarvestReady` (~889–960), `#remainingSeasonGdd` (945–975) | source-verified |
| Solar modifier used field-side only | `phenology.ts#solarGddModifier` (1186–1209), `agronomy.ts:1184–1196`; zone call `crop-zones.ts:776–792` omits `solar` | source-verified |
| Cut counter per zone and rollover pin | `crop-zones.ts#harvestZone` (1284–1293, 1432–1479), `#assertFlowerCutRolloverReplay` (1137–1180) | source-verified |
| Fan-out parity / explicit skip | `zone-fanout.ts#planHarvestFanout` (269–344), `headlineSkips` in `registry-work-order-harvest.ts` | source-verified |

## Complete trace

- **Public tool/action + schema:** `harvest_field` with `scope:'all'`/omitted zone keys addresses all zones; `zoneId`/`zones[]` addresses a subset. `get_crop_guide(crop)` should publish GDD target.
- **Registration/availability:** crop guide phase `'*'`; zone advance is engine-side via agronomy tick, no public per-zone GDD tool.
- **Handler:** `createZonedHarvestWorkOrder` → `planHarvestFanout` → per-zone outcome lines; whole-field harvest books all zones.
- **Engine mutation:** `advanceAllZones` maps every zone through `advanceZoneTick`; `harvestZone` increments `flowerCutting.cutsThisYear`, resets stage to `planted`, GDD 0, quality 1 for non-final cuts; final cut falls the zone.
- **Scheduler/Night:** four quarter-day ticks per crop year; `advanceAllZones` uses `gddScale: 0.25` per tick (mirrors field cadence), frost sets 0.
- **Persisted state/invariants:** `zone.cropStand.gddAccrued/stage/flowerCutting`; `createFlowerCuttingState` rejects non-positive cut count or empty windows; cut counter bounded 1..4 by `expectedCutsPerYear` (zone-ledger invariant gap FFZ-06).
- **Observation/alert:** `get_observation` per-zone `standStage/gddAccrued/gddTarget/status`; `get_crop_guide` null flower target (defect).
- **Ledger/NAV:** per-zone cut labour via `settleZoneFlowerCutLabour` (`crop-zone-commit.ts:698–724, 1257`).
- **Exact source symbols:** `crop-zones.ts#ZONE_GDD_TARGETS/#ZONE_GDD_BASE_C/#advanceZoneTick/#advanceAllZones/#isZoneMature/#remainingSeasonGdd/#harvestZone/#assertFlowerCutRolloverReplay`; `phenology.ts#solarGddModifier`; `observability.ts#getCropGuide`.
- **Evidence class:** source-verified. Runtime bloom timing not re-probed.

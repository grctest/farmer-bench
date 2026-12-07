# Verification — flower-zone specialist

## Fixed setup

- Seed: 42
- Ruleset: `realism_v1` (current single ruleset)
- Opening scenario: standard diversified farm
- Horizon: 365 days
- Runtime: **not re-probed** (no dispatcher probe authorized)

## What verified

- The zoned flower planting path supplies the catalog cutting plan and a bunch yield unit for flower ids (`src/farmbench/engine/crop-zone-commit.ts:321-327`, `370-376`).
- `plantZone` creates `FlowerCuttingState`, divides yield potential by the cut count and persists the stand (`src/farmbench/engine/crop-zones.ts:466-573`).
- `harvestZone` mints a `-cutN` lot with `cutNumber`, flower grade and ornamental storage quality, and resets or clears the stand (`crop-zones.ts:991-1216`).
- `fieldRollupCropId` returns `null` for heterogeneous zones, so observers use zone stands (`crop-zones.ts:1270-1298`).
- `buildZoneAlerts` emits a flower-specific line with grade, vase life and an enabling tool (`src/farmbench/engine/zone-observability.ts:544-641`).
- Zone scope parsing and mixed-field notice are live (`src/farmbench/engine/zone-fanout.ts:89`, `155`, `199`, `276`).
- Zone creation is bounded and atomic (`src/farmbench/engine/field-zones.ts:31-72`, `465`).

## What did not verify

- No 365-day seed-42 run was executed, so no runtime success or profitability is claimed.
- `zoneStandPlanterParity` liveness (FZ-01) was checked by search only.
- The exact economic result of a zoned flower enterprise is unknown.

## Search queries used

- `export (function|const) (harvestZone|plantZone|validateZonePlant|fieldRollupCropId|withStandTelemetry|fieldZonesYieldFactor|zoneStandPlanterParity)` over `src/farmbench`
- `zoneStandPlanterParity` over `src/farmbench` → 1 match (definition only)
- `realism_v1` over `src/farmbench` → ruleset literals including `state/advanced-systems-state.ts:15` and `run-config.ts:241`
- `export (function|const) (buildZoneAlerts|flowerHarvestReady|...)` over `src/farmbench`
- `plantZone\(|yieldUnit:` over `src/farmbench`
- `cuttingPlan` over `src/farmbench`

## Evidence summary

| Claim | Class |
|---|---|
| Zone flower plant/harvest code paths exist | source-verified |
| Cut counter alert is inventory-derived | source-verified |
| `zoneStandPlanterParity` uncalled | source-verified |
| Single-ruleset reality | source-verified |
| Profitability | not established (historical reference only) |

## Results

Verdict: **Partially functional** (technical), economic viability **not established**. Findings: 0 Critical, 0 High, 3 Medium, 2 Low.

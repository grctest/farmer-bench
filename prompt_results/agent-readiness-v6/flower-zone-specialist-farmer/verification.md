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

## Enhancement pass

Re-verified against current `src/farmbench` (source-verified, no runtime probe):

- FZ-01: `zoneStandPlanterParity` occurs only at `crop-zones.ts:575` (definition); no caller. Confirmed.
- FZ-02: `crop-zones.ts:544` still defaults `yieldUnit` to `'bu'`; live caller derives it from the catalog at `crop-zone-commit.ts:321-327`, `370-376`. Confirmed.
- FZ-03: `zone-observability.ts:639` still reports `cutCount: lots.length`; persisted counter is `flowerCutting.cutsThisYear` (`crop-zones.ts:1199-1202`). Confirmed.
- FZ-04: `RulesetId = 'realism_v1'` (`advanced-systems-state.ts:15`); `run-config.ts:241` writes it; `README.md:15` is the Requirements heading. Confirmed with a line correction.
- FZ-05: zero return at `value-added-processing.ts:272-281`; `postharvest.ts:241-244` returns `undefined`. Confirmed; fix improved to avoid turning typed `INVALID_QUANTITY` results into exceptions.
- New: `lotZoneIdFromId` cannot resolve a `-cutN` lot (NEW-01); a flower zone planted without a cutting plan is permanently unharvestable (NEW-02).

Could not re-verify: any runtime behaviour, profitability or 365-day outcome (no dispatcher probe authorized; runtime not re-probed).

Queries used: `grep zoneStandPlanterParity`, `grep "yieldUnit: input.yieldUnit"`, `grep cutCount`, `grep rawLotQuantityKg(`, `grep lotQuantityKg(`, `grep isFlowerCropId`, `grep assertFlowerCutRolloverReplay`, `grep "export function (harvestZone|withStandTelemetry|fieldRollupCropId|...)` and direct reads of the cited ranges in `crop-zones.ts`, `zone-observability.ts`, `crop-zone-commit.ts`, `value-added-processing.ts`, `postharvest.ts`, `run-config.ts`, `advanced-systems-state.ts`, `invariants.ts`, `invariants-advanced-systems.ts`, `phenology.ts`, `flower-contract.ts`.

Evidence-class summary: all enhancement-pass claims are **source-verified**; no committed-artifact or runtime-probed claim was added. Dispositions: 5 confirmed, 0 invalidated, 2 new.

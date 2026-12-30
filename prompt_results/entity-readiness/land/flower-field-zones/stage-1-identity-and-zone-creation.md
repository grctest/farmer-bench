# Stage 1 — Identity, catalog and zone creation

**Verdict for this stage: Fully functional (source-verified).**

## What is verified

| Check | Result | Evidence |
|---|---|---|
| `cut_flowers` and `sunflower_flowers` are closed catalog ids | pass | `src/farmbench/catalog/schemas.ts#CROP_IDS` (line 44), `#FLOWER_CROP_IDS` (line 69); `lat.md/flowers.md` "Catalog identity and units" |
| Both resolve through the catalog loader | pass | `src/farmbench/catalog/crops.ts#loadCropCatalog`; `src/farmbench/catalog/data/crops/cut_flowers.json` (`category: flowers`, 4 cuts, 12000 bunch/ac, 650c/bunch), `sunflower_flowers.json` (3 cuts, 5400 bunch/ac, 900c/bunch) |
| Zone count bounded 1–6 | pass | `src/farmbench/engine/field-zones.ts#FIELD_ZONES_MIN` (1), `#FIELD_ZONES_MAX` (6), `#assertFieldZones` (line 73) |
| Zone acres / yield potential bounded | pass | `#assertFieldZones` enforces acres > 0, sum ≤ field acres + `ZONE_ACRES_TOLERANCE`, `yieldPotentialPct` 0..200 (`ZONE_YIELD_POTENTIAL_MIN/MAX`) |
| Zones persist once on the field | pass | `#createFieldZones` (line 463) is the single writer of `zones`, `zoneSoils`, `zoneHistories`; `src/farmbench/engine/state/field-state.ts#FieldState` carries them; invariants re-check `field.zones` in `src/farmbench/engine/state/invariants-advanced-systems.ts#assertRealismContracts` (line ~391) |
| `ZoneState`/`ZoneWithCrop` can hold the flower crops and a cut counter | pass | `src/farmbench/engine/crop-zones.ts#ZoneWithCrop` (= `ZoneState`, line 119); `CropStand.flowerCutting` is persisted via `plantZone` (line 556-596) and validated by `flowerCutLedgerError` (invariants-advanced-systems.ts line 352) |
| Reader view (`get_zones`) | pass | `src/farmbench/engine/field-zones.ts#describeFieldZones` (line 528), `#rollupZoneScalars` (line 254), `#fieldZonesYieldFactor` (line 175); exposed by `get_zones` / `get_management_zones` (`src/farmbench/tools/registry/advanced-systems.ts#describeManagementZoneSeam`, line 1762) |

## Evidence matrix

| Gate | Exposed | Reachable | Executed | Effective | Observable | Settled | Repeatable |
|---|---|---|---|---|---|---|---|
| Zone creation | `get_zones` / `get_management_zones` read; creation via `createFieldZones` (engine seam) | yes, 1–6 zones | yes, validates + persists | zone soil/history/stand carry | `describeFieldZones` | n/a (no cash) | yes |

## Trace

- Public surface: read tools `get_zones`/`get_management_zones` (`src/farmbench/tools/registry/advanced-systems.ts#advancedSystemsToolEntries`, order ~110–116), which call `describeManagementZoneSeam`; zone creation is an engine seam (`createFieldZones`) reached through scenario/planting paths.
- Validation: `assertFieldZones` bounds count 1–6, unique ids, acres sum, yield potential 0..200, slope 0..100, drainage class enum.
- Persistence: `field.zones`, `field.zoneSoils`, `field.zoneHistories` (`src/farmbench/engine/state/field-state.ts`).
- Invariant: `assertRealismContracts` re-checks every zone and calls `flowerCutLedgerError` on each zone stand.
- Evidence class: source-verified.

## Notes / gaps

- No catalog gap: both flower ids are present in `CROP_IDS`, so no Critical "missing crop" finding.
- `field.zones` are only ever created through `createFieldZones` (samples or plan); `buildStripField` (crop-zones.ts line 217) is a 2–6 strip variant used by intercropping.

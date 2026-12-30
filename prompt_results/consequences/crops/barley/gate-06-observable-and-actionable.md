# Gate 6 — Observable and actionable

**Verdict: Partial** (source-verified)

**Disclosed actionably today:**

| Need | Read / alert | Symbol | Notes |
|---|---|---|---|
| Projected protein | `get_field_status` → `projectedGrainProteinPct` and band `[9, 12.5]` | `tools/registry/observability.ts` (lines ~783–800), `barleyProteinPctFromNitrogen`, `MALTING_PROTEIN_BAND_PCT` | read-only projection; not an alert |
| Heading date | `predictedFloweringDay` / `projectedAnthesisDayPercentiles` | `phenology.ts` | advisory forecast |
| Fusarium / DON risk | `get_field_status` → `donRiskPct` in `FieldObservation` and `harvestExplain` | `observe-views.ts` (~4600) | read-only |
| Harvest moisture & drydown | `get_field_status` drydown series + safe band | `observe-views.ts` | read-only |
| Standing shatter | observation alert `crop:standing_shatter:<fieldId>` naming `harvest_field` | `observe-alerts.ts` (~1641–1656) | actionable |
| Replant advice | thin-stand / replant alert naming `plant_field` (barley has a published `REPLANT_TRIGGERS` row) | `observe-alerts.ts` (~1576–1586) | actionable |
| Wet holding | `WET_HOLDING_LIMIT` notice naming `manage_storage` | `market-system.ts` (~563) | actionable |
| Silo heating | `SILO_HEATING` notice with realized bushel loss and `enablingTool: manage_storage` | `market-system.ts` (~716) | actionable |
| Aeration cue | `storage:aeration:<lot>` alert naming `manage_storage` | `observe-views-slices.ts` | actionable |
| Crop guide | `get_crop_guide` publishes `finalPlantingDay` and the barley note | `registry/observability.ts` (~2099, ~2116) | read-only |
| N guidance | `get_nitrogen_guidance` (advisory, no rate applied) | `registry/observability.ts` (~2298) | read-only |

**Missing alerts (F6):** there are no observation alerts for
- projected barley protein outside 9–12.5 %,
- Fusarium/DON risk (`donRiskPct`) or a missed heading fungicide window on barley,
- approaching final planting day (barley 125),
- a cold barley seedbed (soil temperature below 4 °C),
- harvest moisture above the 15 % severe gate (the sale-side refusal exists, but no pre-harvest alert).

The read surfaces exist, so the agent can inspect; but the "alert before irreversible loss" leg of the gate is absent for these consequences.

`enablingTool` values referenced above resolve to live registry tools (`harvest_field`, `plant_field`, `manage_storage`) through `noticeEnablingTool` / `resolveEnablingTool`.

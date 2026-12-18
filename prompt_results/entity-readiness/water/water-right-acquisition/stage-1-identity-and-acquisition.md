# Stage 1 — Identity and acquisition

**Verdict: Partially functional** · Evidence class: **source-verified**.

A right is persisted state, never a catalog source: `water.json` contains exactly `domestic_well` and `river_surface_right`. `acquireWaterRight` sets `expiresYearIndex = yearIndex + max(1, years)` and `get_water_status` projects the persisted right. But `ensureFieldWater` synthesizes a free, non-expiring default right/well for any parcel whose features include `irrigation_pivot` or `home_yard` — including the opening field — so identity/acquisition is bypassable.

## Evidence matrix

| Claim | Source symbol | Evidence |
|---|---|---|
| Water source catalog has only two rows | `catalog/data/water/water.json` (`domestic_well`, `river_surface_right`) | source-verified |
| Right id `WR-<fieldId>` / well id `WELL-<fieldId>` | `water-rights.ts#permitId` (175), `#wellId` (180) | source-verified |
| Expiry `year + max(1, years)` | `water-rights.ts#acquireWaterRight:332` | source-verified |
| Acres from field; priorityYear persisted | `water-rights.ts#acquireWaterRight:325-333` | source-verified |
| `get_water_status` exposes limit, acres, expiry, remaining | `tools/registry/water.ts#waterToolEntries` order 103 (rights mapped at 226-231; full `state.water` at 200) | source-verified |
| Parcel capability gate | `water-rights.ts#parcelSupportsIrrigation:185-193` | source-verified |
| Free default right/well on irrigable parcels | `water-rights.ts#defaultRight:216`, `#defaultWell:231`, `#ensureFieldWater:257-293` | source-verified |
| Opening field carries `home_yard` | `scenario.ts#buildStartingState:707-728`; `catalog/data/parcels.json#home_place_40` | source-verified |

## Complete trace

- **Public tool/action + schema**: `get_water_status` (order 103, domain `water`, action `get_status`, phase `'*'`); generated read-tool schema (narrowed by `readToolArgKeys`). `buy_water_right` (order 104, domain `water`, action `buy_water_right`, phase `M/A/E`) with required alternatives `[['fieldId','field_id'], ['sourceId','source_id','source']]` from `tools/registry.ts#REQUIRED_TOOL_ARGS:558`.
- **Registration/availability**: single entry in `tools/registry/water.ts#waterToolEntries`; `TOOL_BY_NAME` throws on any duplicate (`registry.ts:908-917`); water entries declare no `prerequisite`, so `availableToolsForState` admits them in M/A/E (and `get_water_status` in every phase).
- **Handler**: `buy_water_right` resolves the field and the catalog source, validates `acres ≤ field.acres`, caps `years ≤ MAX_WATER_RIGHT_YEARS` (10), refuses a drought-unavailable source, then calls `acquireWaterRight(state.water, field, sourceToEngine(source), yearIndex, years, day, capacityLpm)`.
- **Engine mutation**: `acquireWaterRight` writes one right `WR-<fieldId>` (`sourceType`, `acres: field.acres`, `annualLimitMl` from catalog, `usedMl` carried over, `priorityYear`, `expiresYearIndex`) and one well `WELL-<fieldId>` (`capacityLpm`, `pumpEfficiency` 0.65, `energyKwhPerMl` from catalog, condition 100), replacing any same-id pair.
- **Scheduler/Night caller**: purchase is synchronous; no work order. Right expiry is enforced by `ensureFieldWater` (returns `undefined` when `expiresYearIndex < yearIndex`) at feasibility and settlement.
- **Persisted state/invariants**: `water-rights.ts:342-356`; `invariants-sensing-marketing-water.ts#assertWater:359-432` enforces unique right/well ids, safe capacity, `usedMl ≤ annualLimitMl`, and optional year validity.
- **Observation/alert**: `get_water_status` returns rights with `remainingLitres`; `observe-alerts.ts#fieldDecisionProjection:3878` publishes `expiresYearIndex` as advisory.
- **Ledger/NAV settlement**: `buy_water_right` posts one balanced `land`/`cash` entry and debits cash once (`tools/registry/water.ts:462-480`).
- **Exact source symbol**: `water-rights.ts#acquireWaterRight`, `#ensureFieldWater`, `#defaultRight`, `#defaultWell`; `scenario.ts#buildStartingState`.

## Finding

**WRA-1 (High)** — `ensureFieldWater` creates a free 25 ML right and a derived well for every parcel with `irrigation_pivot`/`home_yard`. The opening field `F-001` has `home_yard`, so `assertIrrigationOrderGates` → `checkIrrigationFeasibility` → `ensureFieldWater` grants an entitlement without any `buy_water_right` call, and that default right has no `expiresYearIndex` so it never expires. See `findings-and-fixes.md`.

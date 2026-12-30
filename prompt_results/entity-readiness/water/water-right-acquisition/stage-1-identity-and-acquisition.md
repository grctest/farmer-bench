# Stage 1 — Identity and acquisition

Scope: `WR-<fieldId>` / `WELL-<fieldId>` is dated state, not a catalog source; `water.json`
holds only `domestic_well` and `river_surface_right`; `acquireWaterRight` sets
`expiresYearIndex = yearIndex + max(1, years)`; `get_water_status` exposes limit, acres,
expiry and remaining volume from persisted state.

## Evidence matrix

| Check | Exact source | Evidence | Pass |
|---|---|---|---|
| Catalog holds only two sources | `src/farmbench/catalog/data/water/water.json` (`domestic_well`, `river_surface_right`) | source-verified | yes |
| Right id is `WR-<fieldId>` | `engine/water-rights.ts#permitId` (line 175) | source-verified | yes |
| Well id is `WELL-<fieldId>` | `engine/water-rights.ts#wellId` (line 180) | source-verified | yes |
| Expiry written on acquisition | `water-rights.ts#acquireWaterRight` line 332: `expiresYearIndex: yearIndex + Math.max(1, years)` | source-verified | yes |
| Expiry observed | `observe-alerts.ts#fieldDecisionProjection` → `waterService.expiresYearIndex`; `get_water_status` `data.water.rights[].expiresYearIndex` | source-verified | partial (WRA-01) |
| Acres observed | `data.water.rights[].acres` raw; not in `get_water_status` `rights[]` summary | source-verified | partial (WRA-01) |
| Remaining volume observed | `get_water_status` `data.rights[].remainingLitres` = `remainingMlForRight(right) * 1_000_000` | source-verified | yes |
| Right is state, not catalog | `WaterState.rights: WaterAllocationState[]` (`state/water-state.ts`) | source-verified | yes |
| Parcel-capability gate | `water-rights.ts#parcelSupportsIrrigation` (line 185) only consulted during lazy creation | source-verified | partial (WRA-05) |

## Full trace

- **Exposed:** `get_water_status` registered once in
  `src/farmbench/tools/registry/water.ts#waterToolEntries` at order 103, domain `water`,
  phase `*`, handler `invoke`. `buy_water_right` at order 104, phase `M/A/E`.
  Both have no `prerequisite` and no `available` predicate, so
  `availableToolsForState` admits them in every opening state/phase. Provider schema
  for `buy_water_right` is the fallback migration schema narrowed to described keys
  with `REQUIRED_TOOL_ARGS.buy_water_right = [['fieldId','field_id'],['sourceId','source_id','source']]`
  (`tools/registry.ts`), plus `CROSSFIX_HANDLER_ARG_KEYS.buy_water_right = ['sourceId','source_id','source']`.
- **Reachable:** `buy_water_right` needs only a field id, a catalog source id, and cash
  `≥ costCents`. No hidden state, no caller-forged values.
- **Executed:** handler `water-rights.ts#acquireWaterRight` writes one `right` (id
  `WR-<fieldId>`, `acres: field.acres`, `annualLimitMl`, `priorityYear`, `expiresYearIndex`)
  and one `well` (id `WELL-<fieldId>`, `capacityLpm`, `pumpEfficiency: 0.65`,
  `energyKwhPerMl`, `condition: 100`). It is idempotent per field: old right/well entries
  with the same id are filtered before appending.
- **Effective:** `ensureFieldWater` reads `right.expiresYearIndex` and returns
  `undefined` once `right.expiresYearIndex < yearIndex`, so the gate consumes persisted
  expiry (`water-rights.ts` lines 279-282).
- **Observable/recoverable:** raw `data.water.rights[]` on `get_water_status` carries
  `acres`, `annualLimitMl`, `usedMl`, `expiresYearIndex`; `rights[]` summary carries
  `rightId` + `remainingLitres` only; `fieldDecisionProjection.waterService` carries
  `annualLimitMl`, `usedMl`, `remainingMl`, `expiresYearIndex`.
- **Settled/durable:** right survives tick/year; NAV reads
  `scoring.ts#waterRightCapitalCents` (acres × residual per acre, 0 once expired).
- **Repeatable/economical:** a second purchase replaces the right id (one right per
  field, by design); `usedMl` is carried (WRA-02 closed).

## Findings touched

- WRA-01 (Low): expiry/acres omitted from the `get_water_status` `rights[]` summary, the
  `buy_water_right` response, and all alerts.
- WRA-04 (Medium): the `expiresYearIndex < yearIndex` test makes `years=1` valid for two
  crop years.
- WRA-05 (Medium): purchase ignores `parcelSupportsIrrigation`.

## Outcome

Source-verified functional with the stated defects. Runtime not re-probed.

# Gate 5 — Persistent

Verdict: **Partially functional**.

Failed stands, field history, unharvested whole-field markers, pathogen pressure, stored lots and receivables survive ticks, phases and the crop-year boundary. Two prompted persistence claims fail: the zoned unharvested marker (the default path) and free disappearance of an unharvested stand.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action and schema | `harvest_field`, `terminate_crop`, `end_day`/`advance_one_day`, storage actions. |
| Handler | `applyCropStandTick` → `writeCarryOverFieldMarker` at day 365 Night; `withFieldHistory` on harvest; `plowObligationFromHistory`. |
| Engine mutation | `withUnharvestedCarryoverMarker` writes a no-yield `fieldHistory` row for `pumpkin` (`unharvested_pumpkin`) only on the whole-field year-boundary tick (`crop-completion.ts:1937` and `:1239`). A harvest replaces the row with a yielded row. |
| Scheduler / Night caller | `createAgronomySystem` Night pass and `applyCropStandTick`; `carryOverFieldMarkers` reads persisted history. |
| Persisted state | `field.fieldHistory` (4-season bound), `standStatus: 'failed'`, `cropStand`, `inventory[].storageQuality`, `ledger`, `finance`. |
| Observation / alert | `field:unharvested:<field>:pumpkin` alert and `get_field_status` history; `unharvestedCarryoverFitnessFactor` (0.06 per marker, floor 0.82). |
| Recovery action | Harvest before rollover (replaces no-yield row); `terminate_crop` clears the stand but does not erase history; next season modelling. |
| Buyer / disposal gate | Unrelated to persistence; `lotGradeHoldQuarantineBlock`/`refusalReason` persist on lots. |
| Ledger / NAV settlement | Persistent inventory falls in NAV via `computeNav`; no silent reset. |
| Source symbols and evidence class | `engine/field-history.ts#UNHARVESTED_HISTORY_MARKERS`, `#withUnharvestedCarryoverMarker`, `#unharvestedCarryoverFitnessFactor`; `engine/scheduler/carry-over.ts#carryOverFieldMarkers`; `engine/crop-completion.ts#applyCropStandTick`; `engine/crop-zones.ts#advanceZoneTick` (source-verified). |

## Persistence gaps

- **Zoned unharvested stand:** opening fields carry strip zones (`buildOpeningStripZonesForField`), so `harvest_field`/`plant_field` take the zoned paths. `advanceZoneTick` and `crop-zone-commit` do **not** call `writeCarryOverFieldMarker` at day 365 Night, so a zone-only unharvested pumpkin stand is not written into `fieldHistory` and no `unharvested_pumpkin` marker survives (F-12).
- **Year-boundary 730-day check:** `requiredHarvestHorizonDays` returns null for pumpkin (`year_offset` 0), so `harvestHorizonDaysForCrop` returns 365 and no 730-day boundary path applies; the boundary is the day-365 Night marker above.

**Verdict: Partially functional.**

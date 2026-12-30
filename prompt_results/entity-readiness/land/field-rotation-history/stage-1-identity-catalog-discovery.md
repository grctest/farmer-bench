# Stage 1 — Identity, catalog and discovery

**Verdict: Partially functional (source-verified).** The field identity, history read/write helpers and read surfaces exist and are keyed by field/zone id, but the opening state ships no recorded history, and `get_field_status` exposes the history row without the rotation penalty consequence.

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Opening field is catalogued (`home_place_40`, 40 ac, class B, starting lease) | `src/farmbench/catalog/data/parcels.json`; `src/farmbench/engine/scenario.ts` opening builder | source-verified |
| Opening carries realism zones and no pre-seeded `fieldHistory` | `scenario.ts:725-741` (`buildOpeningStripZonesForField`), no `fieldHistory` assignment | source-verified |
| Parcel/field state shapes | `src/farmbench/engine/state/land-state.ts#LandParcelState`; `state/field-state.ts#FieldState` (`fieldHistory`, `zoneHistories`, `zoneSoils`) | source-verified |
| History writer appends dated harvest record (last 4) | `src/farmbench/engine/field-history.ts#withFieldHistory:24-52` | source-verified |
| Readers | `field-history.ts#cropHistorySequence:102-108`, `#yearsSinceHistoryCrop:110-124` | source-verified |
| Zone key is `fieldId:zoneId`, not a caller label | `field-history.ts#zoneHistoryKey` (`${fieldId}:${zoneId}`), `#historyForZone`, `#historyForFieldZone` | source-verified |
| `get_field_status` publishes bounded history | `tools/registry/observability.ts:1155-1162` (cropId/yearIndex/yieldPerAcre, last 4) | source-verified |
| `get_field_status` publishes a rotation consequence | `observability.ts:727-736` publishes `rotationPathogenPressure` only | source-verified |
| Zone rows / observation expose zone history | `observe.ts:6192-6204` (zone `history`), `field-zones.ts#describeFieldZones:552-558` spreads `priorCropHistory` for `get_management_zones` | source-verified |
| No caller-supplied history label accepted | `withFieldHistory` takes `cropId`/`yearIndex`; zone store keyed by ids | source-verified |

## Trace

| Element | Evidence |
|---|---|
| Public read | `get_field_status` (observe, `*`, 15 exported props, no availability predicate) |
| Public read | `get_management_zones` / `get_zone_detail` (observe/management_zones, `*`) |
| Engine | `withFieldHistory`, `cropHistorySequence`, `yearsSinceHistoryCrop`, `historyForFieldZone` |
| Persisted state | `field.fieldHistory`, `field.zoneHistories` |
| Observation | `get_field_status.fieldHistory`, `observation.fields[].zones[].history` |
| Ledger/NAV | No direct posting; history changes rotation quality → harvest yield/revenue |
| Findings | FH-05 (no penalty consequence surfaced), FH-06 (diversity reader has no caller) |

## Notes

- The prompt's persona assumes a field whose past crops are recorded. The canonical opening starts with an empty history, so a recorded history only exists after at least one completed harvest (or a constructed state). To exercise the four-season cap within one audit you need two+ seasons or a state fixture.
- Stage status: identity/catalog/discovery gates pass for source; the "quality consequence" half of `get_field_status` is missing (FH-05).

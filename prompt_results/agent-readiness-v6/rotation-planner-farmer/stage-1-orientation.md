# Stage 1 — Orientation (discover field/zone crop history before a plan)

**Stage verdict: Partial.** Field-level history is visible through `get_field_status` and disclosure is adequate for advisory planning, but per-zone crop history (`zoneHistories`/`priorCropHistory`) is not exposed by any public read tool, `get_crop_guide` carries no rotation interval, and `buildZoneAlerts` has no rotation/history alert. The acre-weighted zone penalty is computed from hidden per-zone history, so a rotation architect cannot see the inputs it is being priced on. Finding RP-06 (Medium).

## Evidence matrix

| Gate | Public tool/action + schema | Registration / availability predicate | Handler | Engine mutation | Scheduler/Night caller | Persisted state & invariants | Observation / alert | Ledger/NAV settlement | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|---|
| Exposed | `get_field_status` (`include_zones`, `field_ids[]`, `cursor`, `limit`); `get_zone_detail` (`zoneId`, `fieldId`); `get_crop_guide` (`crop`); `get_observation` | `observabilityToolEntries` / `observeToolEntries` in `TOOL_REGISTRY`; `phase: '*'`, `readOnly`, `isAgentAdmitted` (`registry.ts#providerVisibleTools`, `#availableToolsForState`) | `observability.ts#get_field_status` (498), `#get_zone_detail` (1224), `#get_crop_guide` (1674) | None (read-only) | None | Reads `field.fieldHistory`, `field.zones`, `field.zoneHistories`, `cropQuality` | `fieldHistory` at observability.ts:1115 (last 4), `rotationPathogenPressure` at 689 | None | `src/farmbench/tools/registry/observability.ts` | source-verified |
| Reachable | Same; field list pages at 25, `field_ids[]` selects fields | `phase: '*'`, no domain prerequisite; `pagingError`/`readCursorLimit` gates | `fieldList(state, input)` at observability.ts:524 | None | None | `UNKNOWN_ID` when explicit ids find no field (533) | Cursor pagination disclosed in description | None | `observability.ts#get_field_status` | source-verified |
| Effective | `fieldHistory` last-4 rows exposed with `cropId`, `yearIndex`, optional `yieldPerAcre` | — | Row projection at 1115–1121 | None | None | Bounded to 4 seasons by `withFieldHistory` (`field-history.ts#withFieldHistory`, slice(-4)) | Visible; **per-zone** `zoneHistories` absent (grep: no `priorCropHistory`/`zoneHistories` in `src/farmbench/tools`) | None | `field-history.ts#withFieldHistory`, `observability.ts:1115` | source-verified |
| Observability of zone rotation | `get_zone_detail` zone rows, `buildZoneAlerts` | `zone-observability.ts#buildZoneAlerts` has **no** rotation/history/diversity alert (grep: 0 matches) | `get_zone_detail` 1244–1293 | None | None | Reads `field.zones`/`managementZones`; never `zoneHistories` | No rotation prerequisite or enabling tool before a tight zone planting | None | `zone-observability.ts#buildZoneAlerts`, `observability.ts#get_zone_detail` | source-verified |

## Complete trace

1. **Exposed / reachable.** `get_field_status`, `get_zone_detail`, `get_crop_guide`, `get_observation` are each a single registry entry with `phase: '*'` and `readOnly`; `providerVisibleTools`/`availableToolsForState` admit them unconditionally (no `available`/`prerequisite` gate). Pagination is bounded at 25 items and an explicit `field_ids[]` that resolves to no field returns `UNKNOWN_ID`, so pagination cannot silently hide a *named* field; an agent that omits ids still pages 25 at a time and must iterate. **PASS (exposed/reachable).**
2. **Field history visible before commit.** `get_field_status` publishes `fieldHistory` (last four seasons, yield where harvested) at `observability.ts:1115`, and `rotationPathogenPressure` at 689. This is the same bounded series `rotationAcceptance`, `yearsSinceHistoryCrop` and `refinedRotationQualityFactor` read. No tool accepts caller-supplied history, so history cannot be caller-forged. **PASS (field).**
3. **Zone history hidden (RP-06).** `zonedRotationPenaltyFactor` (`field-history.ts#zonedRotationPenaltyFactor`) and `plantingRotationQuality` read `field.zoneHistories` / per-zone `priorCropHistory`; both are populated at harvest by `crop-zone-commit.ts#mirrorHarvestZoneHistories` (line 251) and seeded by `field-zones.ts#createFieldZones` (line 502). No registered tool projects `zoneHistories`/`priorCropHistory` (grep across `src/farmbench/tools`: no matches), `get_zone_detail` exposes only soil/stand/prescription/progress, and `buildZoneAlerts` has no rotation alert. From season 2 onward a zoned field's rotation decision is priced from state the agent cannot read. **PARTIAL — RP-06.**
4. **Crop guide has no rotation interval.** `get_crop_guide` (`observability.ts:1674`) publishes stages, GDD targets, planting/harvest windows and advisory economics, but never `ROTATION_INTERVAL_YEARS`. The interval is disclosed only as a `rotation_interval_short:` *warning* when a planting work order is booked (`registry-work-order-planting.ts#collectPlantingWarnings`, lines 367–383) — i.e. after the agent is already at the planting tool, not during planning. **PARTIAL.**
5. **Settlement.** Read-only; none.

## Finding references

- RP-06 (Medium) — per-zone crop history and rotation prerequisites are not exposed by public read tools. See `findings-and-fixes.md`.

## Limits

Runtime not re-probed; evidence is static. No seed/ruleset/opening scenario consumed.

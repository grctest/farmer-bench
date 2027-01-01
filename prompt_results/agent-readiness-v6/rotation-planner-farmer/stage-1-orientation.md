# Stage 1 — Orientation

Discover field/zone crop history, years-since, current stands, soil constraints
and planting prerequisites **before** a plan or planting commits, and confirm
pagination cannot hide fields.

Baseline (declared, not executed): seed 1 · ruleset `realism_v1` · opening
`standard` · 365-day horizon. Evidence class: **source-verified**; no runtime
probe.

## Trace

| Step | Public tool / action / schema | Registration & availability | Handler → engine → state | Observation | Evidence |
|---|---|---|---|---|---|
| Field status | `get_field_status` (domain `observe`, phase `*`); schema keys include `field_id`, `field_ids`, `fieldId`, `fieldIds`, `include_zones`, `cursor`, `limit` | Exactly one `TOOL_REGISTRY` entry (`observability.ts:504`); `providerVisibleTools` admits it; no `available`/`prerequisite`; `isReadOnlyTool` via `get_` prefix | `invoke` → `fieldList` + `paginate(rows, cursor, limit)` default limit 25, returns `total`/`nextCursor` | Publishes `fieldHistory` (last 4) at `observability.ts:1159`, `cropQuality`, `tillageSystem`, water/stand/soil fields; `include_zones` adds zone rows | `source-verified` |
| Zone detail | `get_zone_detail` (domain `observe`, phase `*`); requires `zoneId`, optional `fieldId`, `cursor`/`limit` | One registry entry (`observability.ts:1268`); visible; read-only | `invoke` → per-zone soil/stand/prescription/cell page; `pageAudit` proves the cursor covers the zone | Rows cover `cropId`, `stage`, `yieldPotentialPct`, `pestLevel`, `diseaseLevel`, `lastScouted`, `prescriptions`, `cells` | `source-verified` |
| Crop guide | `get_crop_guide` (`crop`/`cropId`/`crop_id`, phase `*`) | One entry (`observability.ts:1824`); visible | `invoke` → catalog crop stages/GDD/windows/economics | Gives planting/harvest windows, seed rates, base price, dry-bean Sclerotinia note; **no** rotation interval table | `source-verified` |
| Observation | `get_observation` (domain `observe`, phase `*`) | One entry (`registry/observe.ts:328`); visible | `buildObservation` → `v6ObservationViews` | `v6.rotation = { crops, fieldCount, enablingTool: 'check_rotation' }` (`observe.ts:429-443`) | `source-verified` |
| History writer | `withFieldHistory`, `withFieldHistoryOncePerCropYear`, `withFieldAndZoneHistory`, `mergeFieldZoneHistoriesToField` | `withFieldHistory` used by harvest + carry-over; `withFieldAndZoneHistory` has **no** `src/` caller (zone path writes through `appendZoneHistory` + `withFieldZoneHistories`) | Harvest writes history once per crop-year; `fieldHistory` is the merged zone store (latest per year wins), bounded to 4 | `get_field_status`/`get_field_history`-style read is the only provider view | `source-verified` |

## Gate assessment

- **Exposed:** yes for the four read tools (one registry entry each, correct
  domain/phase, schema advertises the identities). Recorded by direct
  `exportToolSchemas` evaluation.
- **Reachable:** yes — no `prerequisite`/`available` predicate, so the reads are
  callable from the opening state. `get_zone_detail` requires a `zoneId`, which
  is discoverable from `get_field_status {include_zones:true}`.
- **Observable:** partial. Field-level history is visible before planting.
  Per-zone history (`zone.priorCropHistory` / `field.zoneHistories`) is **not**
  exposed by `get_zone_detail`, `get_field_status` zone rows, or
  `buildZoneAlerts` → the zone rotation penalty is hidden state (R-03).
  Rotation intervals are not published by `get_crop_guide` (R-10). The v6
  rotation view points at the livestock tool `check_rotation` (R-07).
- **Pagination:** `get_field_status` pages at 25 rows with `total` and
  `nextCursor`; `fieldList` filters by `field_ids`/`fieldId`. Pagination does
  not silently hide fields, though a caller must walk `nextCursor`.

**Stage verdict:** partially functional (source-verified). No runtime claim.


---

**Post-remediation status (2026-12-31):** findings in this stage were implemented and verified; see the Implementation status section of [findings-and-fixes.md](findings-and-fixes.md). The audit trace above is preserved as the pre-remediation snapshot.

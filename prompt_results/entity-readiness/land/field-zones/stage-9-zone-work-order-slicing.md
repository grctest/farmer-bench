# Stage 9 — Zone work-order slicing

## Verdict

**Partially functional.** Plant, spray, harvest, terminate and irrigate orders can be scoped to
`zoneId`/`zones[]`, the zone acres are derived from persisted geometry, and a zoned spray is
refused per zone on `BLOCKING_LABEL_REASONS`. The per-zone annual-rate tracker (`zoneSpray`) is
never written, so a zoned spray cannot be capped from persisted per-zone history.

## Evidence matrix

| Claim | Source symbol | Evidence class | Detail |
|---|---|---|---|
| Zone work-order slice read | `realism/zone-observation.ts#zoneWorkOrderSlice` | source-verified | exposes `zoneId`, `zoneProgress`, `doneAcres`; called by `observe-views.ts:7424` |
| Zone scope resolution | `registry-work-order-zones.ts#resolveZoneRequest` / `#acresForZoneCreate` | source-verified | resolves `zoneId`, `zones[]`, `zoneIds[]`, `zoneAcres`; unknown id → `UNKNOWN_ZONE`, oversize → `CAPACITY_EXCEEDED` |
| Zoned planting | `registry-work-order-planting.ts#createZonedPlantingWorkOrder` | source-verified | fans out via `planPlantFanout`; population derived from booked acres; validation via `validateZonePlant` |
| Zoned harvest | `registry-work-order-harvest.ts` (`planHarvestFanout`) | source-verified | per-zone `ZONE_NOT_MATURE` / `ZONE_PHI_BLOCKED` / `ZONE_FAILED` |
| Zoned spray | `registry-work-orders.ts:2129` (`sprayZones`) | source-verified | reserves zone acres; whole-field path preserved |
| Per-zone spray blocks | `work-order-label-checks.ts#checkZoneSprayBlocks` | source-verified | `BLOCKING_LABEL_REASONS` PHI/REI/PLANT_BACK/BUFFER; non-blocking rate/wind/pollinator cuts stay advisory |
| Whole-field wrapper | `work-order-label-checks.ts#checkStandardSprayBlocks` | source-verified | same check with field id as target |
| Mixed-field notice | `zone-fanout.ts#mixedFieldNotice` | source-verified | whole-field verbs on a heterogeneous field are booked and fanned out, never silently partial |
| Per-zone spray state | `field-state.ts#zoneSpray` | source-verified | read by the label check (`:436`); **no writer in `src/`** |
| No silent whole-field widening | `registry-work-order-zones.ts#planForZoneRequest` | source-verified | zoned requests use `planMultiZoneOperation` on summed zone acres; order keeps `zoneId`/`zones` |

## End-to-end trace

- **Public tools / actions / schemas** — `plant_field`, `spray_field`, `harvest_field`,
  `irrigate_field`, `fertilise_field`, `terminate_crop`; all accept `zoneId`/`zone_id`,
  `zones`/`zoneIds`/`zone_ids` and `zoneAcres` (alias keys normalized by
  `TOOL_ARG_ALIASES`).
- **Registration and availability predicate** — `field-work.ts#fieldWorkToolEntries` (orders
  11–24.9) and the work-order hub; interactive phases, no domain prerequisite.
- **Handler** — `acresForZoneCreate` resolves persisted geometry and rejects bad scopes before
  any booking; a zoned spray calls `checkZoneSprayBlocks` on the target ids and returns
  `LABEL_VIOLATION` with per-zone blocks; a zoned plant calls `createZonedPlantingWorkOrder`.
- **Engine mutation** — the work order persists `zoneId`, `zoneAcres`, `zones[]` and (on
  completion) `zoneProgress`; `crop-zone-commit.ts#applyZoneDECommit` applies the booked zone
  slices; the harvest commit settles one lot per zone.
- **Scheduler / Night caller** — the standard scheduler advances zoned orders; zone progress is
  tracked per zone (`zoneProgressOf`/`isZoneComplete`). Completion commits the zones.
- **Persisted state and invariants** — `workOrders[].zoneId/zoneAcres/zones/zoneProgress`;
  `field.zones[].progress` bounded 0..100 by `assertRealismContracts`.
- **Observation / alert** — `zoneWorkOrderSlice` adds the zone slice to the order observation;
  `mixedFieldNotice` explains skipped zones; `zoneBriefingAlerts` surfaces zone stress.
- **Ledger / NAV settlement** — input inventory and charges scale to zone acres; zoned harvest
  mints one lot per zone (`L-{fieldId}-{zoneId}-{cropId}-Y{yearIndex}`).

## Gate assessment

| Gate | Result |
|---|---|
| Exposed | pass |
| Reachable | pass |
| Executed | pass |
| Effective | pass for binding and per-zone PHI/REI/plant-back/buffer; partial for per-zone annual cap |
| Observable | pass (`zoneProgress`, mixed-field notice, per-zone blocks) |
| Settled / durable | pass (`zoneProgress` and lots persist) |
| Repeatable / economical | not re-probed |

## Findings

- **F-02** (High) — `zoneSpray` is never written; `checkZoneSprayBlocks` therefore falls back to
  the field-level annual applied rate for every zone, so the per-zone annual cap is not enforced.
- **F-10** (Low) — `zoneWorkOrderSlice` is a read projection of existing order fields, not a
  slicing authority; the name overstates its role but the behaviour is correct.


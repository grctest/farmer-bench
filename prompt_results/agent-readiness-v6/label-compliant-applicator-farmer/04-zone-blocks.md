# Stage 4 — Zone blocks (whole-field `standard` vs zoned `realism_v1`)

Evidence basis: seed not drawn (source-only audit; runtime not re-probed) · rulesetId `realism_v1` · opening scenario `standard` · horizon 365 days / 1,460 ticks.

## Evidence matrix

| Element | Public tool/action and exact schema | Registration / availability predicate | Handler | Engine mutation | Scheduler/Night caller | Persisted state and invariants | Observation / alert | Ledger / NAV settlement | Exact source symbol | Evidence class |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Zone scope | `spray_field` with `zones`/`zoneId`/`zoneIds`, `zoneAcres`/`zone_acres` | same single registration, order 15, M/A/E | `acresForZoneCreate(field, input)` resolves target zones and acres | no mutation at resolve | booking | order `zoneProgress` seeded from zone list | `zoneScopeRefusal` on bad scope | none | `src/farmbench/tools/registry-work-orders.ts#createSprayWorkOrder` (2036–2052); `src/farmbench/tools/work-order-planning.ts#acresForZoneCreate` | source-verified |
| Zoned legal mirror | same | same | `checkZoneSprayBlocks` per target zone | returns `ZoneSprayBlock[]` | booking and activation | none | `blocks[]` with `zoneId` | none | `src/farmbench/tools/work-order-label-checks.ts#checkZoneSprayBlocks` | source-verified |
| Whole-field legal mirror | same | same | `checkStandardSprayBlocks` wraps the zone checker with `targetZoneIds:[field.id]` | returns `ZoneSprayBlock[]` | booking and activation | none | `blocks[]` with field id | none | `src/farmbench/tools/work-order-label-checks.ts#checkStandardSprayBlocks` | source-verified |
| Activation re-check | `activate_work_order` (scheduler domain) | `schedulerToolEntries`, phase M/A/E | `activateOperationWorkOrder` rebuilds `sprayLegalContextWithBuffer` and calls `checkStandardSprayBlocks` before binding | binds machine/operator or refuses | activation (agent or dispatch) | order status/resource binding | `LABEL_VIOLATION` blocks | fuel/wear only after dispatch | `src/farmbench/tools/registry-work-order-activation.ts#activateOperationWorkOrder` (697–728) | source-verified |
| Per-zone annual rate | `get_zone_detail` (observe, 1.6) reads `zoneSpray` | observability group, phase `*` | zone effect accumulators | `zone.sprayRateByProduct[product]` added on completion | completion | `field.zoneSpray` map | per-zone spray rate | none | `src/farmbench/engine/spatial-nutrients-spray-health.ts` (853–874); `src/farmbench/tools/work-order-label-checks.ts` (459–460) | source-verified |
| Field-stage fallback | `get_field_status` / `get_crop_protection_label` | see stage 1 | `fieldStage = field.cropStand?.stage` used for every zone | none | booking | none | `stage`, `stageLadder` | none | `src/farmbench/tools/work-order-label-checks.ts` (356, 398–401) | source-verified |

## Trace and current findings

- **Exposed — pass.** Zoned and whole-field bookings share the single `spray_field` tool; no separate registration or placeholder. Zone ids/acres are admitted by the generated schema (source-verified).
- **Reachable — pass.** Opening state materializes zones on every field (`buildOpeningStripZonesForField` per `lat.md/crops.md`); the operator can pick whole-field or zoned scope (source-verified from docs + source registration).
- **Executed — pass.** Creation calls `checkZoneSprayBlocks` when `sprayZones.zones` is present and always calls `checkStandardSprayBlocks`; activation re-runs the same standard check with freshly derived legal context. Creation and activation therefore use the same helper (source-verified).
- **Effective — partial (LAB-01).** Legal-mirror parity is structurally present, but both creation and activation consume the same caller-parameterized `legal` context. `distanceToSensitiveM` falls back to `nearestSensitiveNeighbour`/`field.distanceToWaterM` only when those authorities are absent; caller `bufferM*` can replace the product buffer outright, so a caller can lower the setback on either path. `harvestDay`/`hoursSinceApplication`/`plantBackElapsedDays` likewise fall back to caller numbers before any state stamp exists. No runtime probe was run (source-verified).
- **Field-stage fallback — pass.** The checker deliberately uses the field stand stage for all zones because per-zone stands are not yet a settled seam; the doc says the same ("zone-scoped spray bookings pass through ... field-stage fallback"). No hidden zone stage is trusted (source-verified).
- **Buffer geometry — pass with caveat.** `bufferMet` uses `distanceToSensitiveM >= bufferM` and treats an absent distance as safe; neighbour distance is converted km→m in `sprayLegalContextWithBuffer`; water distance is the no-neighbour fallback. Geometry itself is not caller-forged once a neighbour or water distance exists (source-verified).
- **Observable/recoverable — partial.** Blocks carry `zoneId` and `reason`, but the caller-controlled buffer is not echoed in `ignoredArgs`; the agent cannot see that its `bufferMRequired: 0` was applied to override the label (source-verified).
- **Settled/durable — partial.** Per-zone annual rates accumulate in `zoneSpray` with no year reset (see LAB-05 in [06-consequences.md](06-consequences.md)) (source-verified).

## Gate assessment

| Gate | Verdict | Evidence |
| --- | --- | --- |
| Exposed | Pass | one tool, zone args admitted |
| Reachable | Pass | zones materialized at opening |
| Executed | Pass | creation and activation call the same helper |
| Effective | Partial | LAB-01 caller buffer/timing floor |
| Observable and recoverable | Partial | buffer override not echoed |
| Settled and durable | Partial | annual rate never resets |
| Repeatable and economical | Not verified | no persona run |

No runtime success is claimed; all rows are **source-verified**.

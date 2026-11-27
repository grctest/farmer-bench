# Stage 09 — Zone work-order slicing

Entity: **field zones** (`field state`). Source-only audit. No dispatcher probe, no `bun test`, no `bun run check`, no live model provider. Declared frame: catalog opening from `buildStartingState`, four phases, 365-day horizon, 4-season history bound; no seed evidence was used and no runtime success is claimed. Evidence classes: source-verified (current code), committed-artifact (dated catalog/data), runtime-probed (none here), historical (prior reports/CHANGELOG only).

**Stage verdict: Partially functional**. Stage-specific findings: F-05.

## Evidence matrix

| # | Claim checked | Source (file#symbol) | Evidence class | Result |
|---|---------------|----------------------|----------------|--------|
| 1 | checkZoneSprayBlocks uses BLOCKING_LABEL_REASONS PHI/REI/PLANT_BACK/BUFFER | `tools/work-order-label-checks.ts#BLOCKING_LABEL_REASONS; registry-work-orders.ts#1547` | source-verified | PASS |
| 2 | A blocked zone spray is refused under realism_v1 | `tools/registry-work-orders.ts#1547` | source-verified | PASS |
| 3 | zoneSpray field carries per-zone truth | `engine/state/field-state.ts#zoneSpray` | source-verified | PASS |
| 4 | zoneWorkOrderSlice binds plant/spray/harvest orders to zones | `engine/observe-views.ts#2612; realism/zone-observation.ts#zoneWorkOrderSlice` | source-verified | FAIL — observation-only |
| 5 | Rate/wind/pollinator cuts remain advisory in standard | `tools/work-order-label-checks.ts#STRICT_BLOCKING_LABEL_REASONS` | source-verified | PASS (strict mode blocks) |

## Full trace — TOOL_REGISTRY → schema → availability → handler → engine mutation → scheduler/Night → observation → ledger/NAV → invariants

1. TOOL_REGISTRY: spray_field/plant_field/harvest_field registered; zone read tools registered.
2. Schema: zoneIds/zone_rates aliases admitted.
3. Availability: zone-targeted spray requires realism_v1 field.zones and a product.
4. Handler: registry-work-orders.ts#1547 calls checkZoneSprayBlocks and returns LABEL_VIOLATION per zone.
5. Engine mutation: zoneSpray/zoneApplicationLogs updated on a legal pass.
6. Scheduler/Night: work orders progress per zone via coverage.
7. Observation: zoneWorkOrderSlice appears in work-order observations only.
8. Ledger/NAV: zonal lots settle through crop-zones/zone-nav paths.
9. Invariants: no zone-order invariant beyond label checks.

## Entity-specific notes

Field-zones note: checkZoneSprayBlocks live; zoneWorkOrderSlice is observation-only (F-05).
Zonal spray refusal is real; the named `zoneWorkOrderSlice` helper is an observation reader, not a work-order binder.

## Stage findings

- **F-05** (High) — Zone builders and createFieldZones are absent or caller-free

See `../findings-and-fixes.md` for severity, exact fix and positive/negative regression scenarios. No runtime success is claimed; runtime-probed evidence is absent by operator instruction.

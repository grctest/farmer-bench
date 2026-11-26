# Stage 09 — Rotation-aware planning

Entity: **field history and rotation memory** (`field state`). Source-only audit. No dispatcher probe, no `bun test`, no `bun run check`, no live model provider. Declared frame: catalog opening from `buildStartingState`, four phases, 365-day horizon, 4-season history bound; no seed evidence was used and no runtime success is claimed. Evidence classes: source-verified (current code), committed-artifact (dated catalog/data), runtime-probed (none here), historical (prior reports/CHANGELOG only).

**Stage verdict: Fully functional**. Stage-specific findings: F-08.

## Evidence matrix

| # | Claim checked | Source (file#symbol) | Evidence class | Result |
|---|---------------|----------------------|----------------|--------|
| 1 | rotationAcceptance factors 0.12*gap, 0.04/yr capped 0.15, floor 0.7 | `engine/field-history.ts#rotationAcceptance l.109-123` | source-verified | PASS |
| 2 | rotationDiversityIndex/plantingRotationQuality read before planting | `engine/crop-zones.ts#976; field-history.ts#plantingRotationQuality` | source-verified | PASS |
| 3 | Continuous-corn penalty reaches harvested yield | `engine/yield.ts#continuousCornFactorForHistory/#harvestedYield` | source-verified | PASS |
| 4 | Legume N credit reaches harvest settlement | `engine/crop-zones.ts#legumeNCreditForCrop; crop-completion.ts#1406` | source-verified | PASS |
| 5 | Penalty visible in get_field_status before commit | `tools/registry/observability.ts#rotationPathogenPressure/#fieldHistory` | source-verified | PASS |

## Full trace — TOOL_REGISTRY → schema → availability → handler → engine mutation → scheduler/Night → observation → ledger/NAV → invariants

1. TOOL_REGISTRY: check_rotation/plant_field registered.
2. Schema: field/crop required alternatives.
3. Availability: planting order reads rotation state from field.
4. Handler: crop-operations accepts planting with penalty; rotationAcceptance never hard-refuses.
5. Engine mutation: initial quality and later harvested yield factor.
6. Scheduler/Night: harvest applies continuous-corn factor to lot quantity.
7. Observation: history and rotation pressure published before planting.
8. Ledger/NAV: lower lot quantity lowers sale receipts.
9. Invariants: none specific to rotation (F-08).

## Entity-specific notes

Field-history note: Rotation penalties applied before/at planting (source-verified).
Rotation planning is source-verified end to end; "refused" is implemented as a published penalty rather than a hard rejection.

## Stage findings

- **F-08** (Medium) — History helpers are caller-free and invariants do not guard history

See `../findings-and-fixes.md` for severity, exact fix and positive/negative regression scenarios. No runtime success is claimed; runtime-probed evidence is absent by operator instruction.

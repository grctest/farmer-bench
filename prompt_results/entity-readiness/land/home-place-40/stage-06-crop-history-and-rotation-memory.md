# Stage 06 — Crop history and rotation memory

Entity: **home place 40** (`home_place_40`). Source-only audit. No dispatcher probe, no `bun test`, no `bun run check`, no live model provider. Declared frame: catalog opening from `buildStartingState`, four phases, 365-day horizon, 4-season history bound; no seed evidence was used and no runtime success is claimed. Evidence classes: source-verified (current code), committed-artifact (dated catalog/data), runtime-probed (none here), historical (prior reports/CHANGELOG only).

**Stage verdict: Fully functional**. Stage-specific findings: F-08.

## Evidence matrix

| # | Claim checked | Source (file#symbol) | Evidence class | Result |
|---|---------------|----------------------|----------------|--------|
| 1 | withFieldHistory bounds to last 4 seasons | `engine/field-history.ts#withFieldHistory l.27` | source-verified | PASS |
| 2 | rotationAcceptance formula 0.12*gap, 0.04/yr capped 0.15, floor 0.7 | `engine/field-history.ts#rotationAcceptance l.109-123` | source-verified | PASS |
| 3 | rotationDiversityIndex/plantingRotationQuality live | `engine/field-history.ts (named symbols)` | source-verified | PASS |
| 4 | cropHistorySequence feeds continuous-corn yield factor | `engine/yield.ts#continuousCornFactorForHistory/#harvestedYield; crop-completion.ts#1387` | source-verified | PASS |
| 5 | Legume N credit reaches harvest settlement | `engine/crop-zones.ts#legumeNCreditForCrop; crop-completion.ts#1406` | source-verified | PASS |
| 6 | Zone-history helpers have callers | `engine/field-history.ts#withFieldAndZoneHistory/#withZonedHistory` | source-verified | FAIL — advisory only |

## Full trace — TOOL_REGISTRY → schema → availability → handler → engine mutation → scheduler/Night → observation → ledger/NAV → invariants

1. TOOL_REGISTRY: check_rotation (housing.ts), plant_field, harvest_field.
2. Schema: field/crop aliases and required alternatives for plant_field.
3. Availability: planting work-order path reads rotation acceptance.
4. Handler: crop-operations.ts#1112 writes withFieldHistory at planting; crop-completion.ts writes at harvest.
5. Engine mutation: fieldHistory bounded array and cropQuality initialQuality.
6. Scheduler/Night: harvest completion settles yield with rotation context.
7. Observation: get_field_status publishes fieldHistory slice(-4) and rotationPathogenPressure.
8. Ledger/NAV: rotation penalty changes harvested lot quantity and sale value.
9. Invariants: no history-specific check (F-08).

## Entity-specific notes
buy_land(home_place_40) -> ALREADY_HELD; sell_land -> VALIDATION_ERROR (not owned). home_yard is read by water-rights.ts#parcelSupportsIrrigation; shed/hopper are catalog-only labels.
Rotation math is live and reaches yield; merge helpers cited by the prompt are not wired.

## Stage findings

- **F-08** (Medium) — History helpers are caller-free and invariants do not guard history

See `../findings-and-fixes.md` for severity, exact fix and positive/negative regression scenarios. No runtime success is claimed; runtime-probed evidence is absent by operator instruction.

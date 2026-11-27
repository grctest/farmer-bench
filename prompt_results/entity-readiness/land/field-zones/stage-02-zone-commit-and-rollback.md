# Stage 02 — Zone commit and rollback

Entity: **field zones** (`field state`). Source-only audit. No dispatcher probe, no `bun test`, no `bun run check`, no live model provider. Declared frame: catalog opening from `buildStartingState`, four phases, 365-day horizon, 4-season history bound; no seed evidence was used and no runtime success is claimed. Evidence classes: source-verified (current code), committed-artifact (dated catalog/data), runtime-probed (none here), historical (prior reports/CHANGELOG only).

**Stage verdict: Not functional**. Stage-specific findings: F-05.

## Evidence matrix

| # | Claim checked | Source (file#symbol) | Evidence class | Result |
|---|---------------|----------------------|----------------|--------|
| 1 | assertFieldZones enforces 1-6 zones, yield potential 0-200 and acre tolerance 0.01 | `engine/field-zones.ts#assertFieldZones` | source-verified | PASS |
| 2 | buildFieldZonesFromSamples/FromPlan persist zones+zoneSoils+zoneHistories | `engine/field-zones.ts#buildFieldZonesFromSamples/#buildFieldZonesFromPlan` | source-verified | FAIL — no callers |
| 3 | A public commit tool exists for the agent | `tools/registry.ts#TOOL_REGISTRY` | source-verified | FAIL — only read tools |
| 4 | Invalid zone commit leaves the field unchanged with a specific code | `n/a` | source-verified | FAIL — no commit path to reject |

## Full trace — TOOL_REGISTRY → schema → availability → handler → engine mutation → scheduler/Night → observation → ledger/NAV → invariants

1. TOOL_REGISTRY: get_management_zones/get_zone_detail/get_zone_alerts exist; no set_field_zones commit tool.
2. Schema: zoneId/zoneIds/zone_rates aliases are admitted by read tools.
3. Availability: realism_v1 opening seeds zones via scenario.ts#buildSingleZoneForField/#buildCloneHalfZonesForField.
4. Handler: no handler calls the builders; scenario seeding is the only writer.
5. Engine mutation: opening-only zones/zoneSoils; no runtime commit/rollback.
6. Scheduler/Night: no zone-commit Night path.
7. Observation: get_management_zones and get_field_status include_zones expose seeded zones.
8. Ledger/NAV: no cost or ledger posting for a zone commit exists.
9. Invariants: assertFieldZones validates bounds only at opening.

## Entity-specific notes

Field-zones note: No commit/rollback tool; builders caller-free (F-05).
The advertised agent-side sampling/planning/commit loop is absent; `createFieldZones` does not exist in source.

## Stage findings

- **F-05** (High) — Zone builders and createFieldZones are absent or caller-free

See `../findings-and-fixes.md` for severity, exact fix and positive/negative regression scenarios. No runtime success is claimed; runtime-probed evidence is absent by operator instruction.

# Stage 2 — Zone setup — flower-zone specialist

Verdict: **Functional (source-only, `realism_v1`)**. Evidence: **source-verified**; runtime **not runtime-probed**. Audit control: seed 1 (not executed), `standard` (zones require opt-in `realism_v1`), `standard` scenario, 365 days / 1460 ticks.

## Evidence matrix

| Gate | Public action | Exact source symbol | Current behavior | Evidence |
|---|---|---|---|---|
| Exposed | `createFieldZones`, `buildFieldZonesFromPlan/Samples` | `engine/field-zones.ts#createFieldZones` | single creation path | source-verified |
| Effective | bounds | `FIELD_ZONES_MIN`, `FIELD_ZONES_MAX`, `ZONE_ACRES_TOLERANCE`, `zoneAcresTotal` | bounded zone count and acreage tolerance vs parent field | source-verified |
| Settled | invariants | `engine/field-zones.ts#assertFieldZones` | unique ids, total checked | source-verified |

## Trace

- **Exposed / reachable:** zone creation is available under `realism_v1`.
- **Executed / effective:** bounds and acre tolerance enforced; unique ids asserted.
- **Settled / durable:** zone geometry persisted.
- **Repeatable:** no runtime replay.

## Gaps

- ZO-04 (High): `realism_v1` gate means this stage is unreachable under the recorded `standard` ruleset.

## Verdict rationale

Zone setup is source-complete; "functional" is qualified by the opt-in ruleset and no runtime probe.

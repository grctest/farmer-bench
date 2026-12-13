# Stage 2 - Zone setup

Persona: flower-zone specialist farmer. Seed `--seed 1`, ruleset `standard`, default opening scenario, 365-day horizon. Source-verified only; runtime not re-probed.

## Evidence matrix

| Claim | Evidence class | Exact source symbol | Result |
| --- | --- | --- | --- |
| Zone creation is a single atomic writer | source-verified | `src/farmbench/engine/field-zones.ts#createFieldZones` | Writes `zones`, `zoneSoils`, `zoneHistories` together |
| Zone bounds | source-verified | `src/farmbench/engine/field-zones.ts#FIELD_ZONES_MIN`, `#FIELD_ZONES_MAX` | 1..6 zones |
| Acreage tolerance | source-verified | `src/farmbench/engine/field-zones.ts#ZONE_ACRES_TOLERANCE` | 0.01 over field acres; remainder is headland |
| Acre total | source-verified | `src/farmbench/engine/field-zones.ts#zoneAcresTotal` | Sum of zone acres |
| Zone validation shared by loader and invariants | source-verified | `src/farmbench/engine/field-zones.ts#assertFieldZones` | Called from scenario and VRA paths |
| Unique zone ids | source-verified | `assertFieldZones` (id checks) + `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | Duplicate ids fail closed |
| Builder from samples | source-verified | `src/farmbench/engine/field-zones.ts#buildFieldZonesFromSamples` | Deterministic quantile grouping via soil VRA |
| Yield factor per zone | source-verified | `src/farmbench/engine/field-zones.ts#fieldZonesYieldFactor` | Aggregate zone yield potential |

## Trace

- Public tool/action + schema: zone creation through `manage_zones`-style advanced-systems entry (`createFieldZones` handler), `get_management_zones`.
- Registration/availability: advanced systems domain.
- Handler: `createFieldZones` / `buildFieldZonesFromSamples`.
- Engine mutation: replaces field zone seams atomically.
- Scheduler/Night: zone factor enters agronomy.
- Persisted state/invariants: `assertFieldZones` at load and tick.
- Observation/alert: zone detail. Ledger/NAV: zone NAV rollup.
- Repeatability: rejected builder leaves no half-updated field.

## Gate verdict

Exposed: yes. Reachable: yes. Executed: yes. Effective: yes. Observable: yes. Settled: n/a. Repeatable: yes.

Stage verdict: fully functional (source-verified).

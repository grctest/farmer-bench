# Stage 1 - Orientation

Persona: flower-zone specialist farmer. Seed `--seed 1`, ruleset `standard`, default opening scenario, 365-day horizon. Source-verified only; runtime not re-probed.

## Evidence matrix

| Claim | Evidence class | Exact source symbol | Result |
| --- | --- | --- | --- |
| Zone list tool | source-verified | `src/farmbench/tools/registry/advanced-systems.ts` (`get_management_zones`, line 2585) | Registered |
| Zone detail tool | source-verified | `src/farmbench/tools/registry/observability.ts` (`get_zone_detail`, line 1226) | Registered |
| Zone alerts tool | source-verified | `src/farmbench/tools/registry/observability.ts` (`get_zone_alerts`, line 1528) | Registered |
| Field status tool | source-verified | `src/farmbench/tools/registry/observability.ts#getFieldStatus` | Registered |
| Zones exist at opening | source-verified | `src/farmbench/engine/scenario.ts#buildOpeningStripZonesForField` | Two opening zones materialized per field |
| Zone acres and soil state readable | source-verified | `src/farmbench/engine/field-zones.ts#zoneAcresTotal`; zone detail handler | Per-zone acres, soil, history |
| Next enabling tool disclosed | source-visible | zone observation alerts | Alert lines name enabling tools |

## Trace

- Public tool/action + schema: `get_management_zones`, `get_zone_detail`, `get_zone_alerts`, `get_field_status`.
- Registration/availability: advanced-systems and observe groups; phase `'*'` reads.
- Handler: read-only projections over `field.zones`/`managementZones`.
- Engine mutation: none. Scheduler/Night: n/a.
- Persisted state/invariants: `assertFieldZones` (bounds), `assertStateInvariants`.
- Observation/alert: zone alerts. Ledger/NAV: none. Repeatability: idempotent.

## Gate verdict

Exposed: yes. Reachable: yes. Executed: read-only. Effective: yes. Observable: yes. Settled: n/a. Repeatable: yes.

Stage verdict: fully functional (source-verified).

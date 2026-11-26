# Stage 07 — Observation and alerts — manure lagoon

Gate classification: **Partial (F-09, F-16, F-17)**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: alerts wired into observation | `observe-views.ts:2807` → `observe.ts#buildObservation` |
| source-verified: fill/cured only | `manure-storage.ts#manureAlerts:717-754` |
| source-verified: no manure notice→tool mapping | `observe-alerts.ts#NOTICE_TOOL_BY_CODE:1989-2080` |
| source-verified: status has level/days-to-full | `tools/registry/manure-storage.ts:69-97` |
| source-verified: scouting excludes facility state | grep of `scout_field`, `scout_wildlife` |

## Full implementation trace

Public tool/action: `manage_manure action:status`, `get_mmp_status`, `get_manure_applications`, `get_waste_status`, `get_spill_status`.

Schema/registration: read-only tools registered once; `get_waste_status` takes caller `collectionDay`.

Availability: always; `get_mmp_status` needs catalog.

Handler → engine mutation: none.

Scheduler/Night: penalties posted at Night then read next observation.

Observation/alert: `buildObservation` merges `manureAlerts`, infers enabling tools only from notice map/alert text; none of the manure/waste notice codes are mapped.

Ledger/NAV/settlement: none.

Invariants: notice ids deduped.

Evidence class: source-verified; no runtime probe.

## Conclusion

Fill and cure are observable; the largest fine, due dates and the next enabling action are not disclosed through observation or scouting.

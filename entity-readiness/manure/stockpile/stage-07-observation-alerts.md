# Stage 07 — Observation and alerts — manure stockpile

Gate classification: **Partial (F-09, F-16, F-17)**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: alerts merged into observation | `observe-views.ts:2807` → `observe.ts#buildObservation` |
| source-verified: fill/cured only | `manure-storage.ts#manureAlerts:717-754` |
| source-verified: no manure notice→tool map | `observe-alerts.ts#NOTICE_TOOL_BY_CODE:1989-2080` |
| source-verified: status level/days-to-full | `tools/registry/manure-storage.ts:69-97` |
| source-verified: scouting excludes facility | grep of `scout_field`, `scout_wildlife` |

## Full implementation trace

Public tool/action: `manage_manure action:status`, `get_mmp_status`, `get_manure_applications`, `get_waste_status`, `get_spill_status`.

Schema/registration: one each; `get_waste_status` uses caller `collectionDay`.

Availability: always (catalog needed for MMP status).

Handler → engine mutation: none.

Scheduler/Night: penalties posted then read next observation.

Observation/alert: `buildObservation` merges alerts, infers enabling tools from notice map/text; none of the manure/waste codes mapped.

Ledger/NAV/settlement: none.

Invariants: notice ids deduped.

Evidence class: source-verified; no runtime probe.

## Conclusion

Fill and cure are visible; fines, due dates and the next enabling action are not disclosed through observation or scouting.

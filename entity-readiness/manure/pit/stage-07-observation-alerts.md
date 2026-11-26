# Stage 07 — Observation and alerts — manure pit

Gate classification: **Partial (F-09, F-16, F-17)**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: alerts wired into observation | `engine/observe-views.ts:2807` (`...manureAlerts(state)`) → `engine/observe.ts#buildObservation` |
| source-verified: alert surface covers fill and cure only | `manure-storage.ts#manureAlerts:717-754` |
| source-verified: status surface covers levels, days-to-full, hauls | `tools/registry/manure-storage.ts:69-97` |
| source-verified/absent: no MMP/waste code mapped to an enabling tool | `observe-alerts.ts#NOTICE_TOOL_BY_CODE:1989-2080` (no `MANURE_OVERFLOW`, `MMP_ANNUAL_UPDATE_LATE`, `CONSTRUCTION_REVIEW_OVERDUE`, `COLLECTION_MISSED`, `SPILL_PENALTY`) |
| source-verified/absent: no scouting tool reads `manureStorage` | grep of `tools/registry/observe.ts`, `field-work.ts`, `wildlife.ts` |
| source-verified: status generation readout differs from Night fill estimator | `manure-storage.ts:336-344` vs `:371-377` |

## Full implementation trace

Public tool/action: `manage_manure action:status`, `get_mmp_status`, `get_manure_applications`, `get_waste_status`, `get_spill_status`.

Schema/registration: all read-only tools registered once; `get_waste_status` demands caller `collectionDay` (phase `*`, operations domain).

Availability: always visible; `get_mmp_status` needs animal catalog in context, otherwise registered `VALIDATION_ERROR`.

Handler → engine mutation: none (reads only).

Scheduler/Night: penalty notices are created by `sweepMmpDeadlines` and `advanceManureStorageNight`; observations are the next agent read after those systems run.

Observation/alert: `buildObservation` merges `manureAlerts` with all other domain alerts, infers `enablingTool` only when the alert text or notice map provides one — manure notices provide neither.

Ledger/NAV/settlement: no settlement effect; notices are metadata, not money.

Invariants: notices must have unique ids via `uniqueNoticeId`; `MANURE_OVERFLOW` dedup is per day+facility.

Evidence class: source-verified; no runtime probe.

## Conclusion

An agent can read pit fill, days-to-full, cure readiness and MMP fee status, but cannot read the Night-posted fines or their next enabling tool from the observation surface, and scouting exposes nothing about the facility. The `dailyGenerationKg` readout is a different estimator than the Night delta, so it can disagree after an application.

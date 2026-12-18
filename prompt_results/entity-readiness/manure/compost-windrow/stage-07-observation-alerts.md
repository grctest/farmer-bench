# Stage 7 — Observation and alerts

**Verdict: Partial.** `manureAlerts`, `mmpCadenceView`, `wasteCollectionDue` and `buildObservation` disclose capacity, reconciliation, cadence, turn-due and cure state with `enablingTool` hints, and the alerts are joined into the observation tail. Gaps: no dated turn/cure deadline (CW-03) and no windrow row in the MMP/waste/scouting reads (CW-04). All evidence `source-verified`; no runtime probe.

## Evidence matrix

| Claim | Source symbol | Evidence class |
|---|---|---|
| Capacity/freeboard/reconciliation/cadence/cure/turn alerts | `manure-storage.ts#manureAlerts` `:1169-1269` | source-verified |
| Alerts joined into observation tail | `observe-views.ts:5062` | source-verified |
| MMP cadence/penalty readout with enabling tool | `manure-storage.ts#mmpCadenceView` `:1290-1360`; `observe.ts:3857-3872` | source-verified |
| Collection due disclosed from persisted schedule, caller `day` rejected | `tools/registry/operations.ts#get_waste_status` `:70-159`; `waste-system.ts#wasteCollectionDue` `:135-145` | source-verified |
| Windrow readiness/stage/age disclosed | `observe.ts#manureReadinessObservation` `:3902-3924` | source-verified |
| `manage_manure status` projects windrows, turnDue, mmpCadence | `tools/registry/manure-storage.ts:210-259` | source-verified |
| notice→tool mapping | `observe-alerts.ts#NOTICE_TOOL_BY_CODE` `:4512-4519` | source-verified |
| No windrow row in `get_mmp_status`/`get_waste_status`/`scout_field` | `tools/registry/compliance.ts:777-795`, `operations.ts:70-159`, `field-work.ts:699-737` | source-verified (CW-04) |

## Complete trace

- **Public tool/action + exact schema:** `manage_manure action:status` (`tools/registry/manure-storage.ts:210-259`), `get_mmp_status` (`compliance.ts:777-795`), `get_waste_status` (`operations.ts:70-159`), `scout_field` (`field-work.ts:697-737`), plus `get_observation` built by `buildObservation` (`observe.ts:4013+`). Read tools accept identity/filter/paging keys; `get_waste_status` explicitly rejects caller `day` and derives due from persisted `lastCollectionDay + WASTE_COLLECTION_INTERVAL_DAYS`.
- **Registration and availability predicate:** `get_mmp_status` and `get_waste_status` are phase `'*'`; `manage_manure` is M/A/E; all registered once with no placeholder (`registry.ts:844-917`).
- **Handler:** status reads call `manureAlerts`, `manureReconciliation`, `daysToFull`, `mmpCadenceView`, `haulsForYear` and return derived data without mutation (`tools/registry/manure-storage.ts:210-259`).
- **Engine mutation:** none — all reads. `manureAlerts` builds `manure:full`, `manure:unsafe_freeboard` (via `manureStorageSafe`), `manure:reconciliation`, `manure:mmp_overdue`, `manure:cured` and `manure:turn_due` with severity and `enablingTool` (`manure-storage.ts:1185-1268`). `mmpCadenceView` derives due/overdue years and once-only penalty from stored plan state (`:1290-1360`).
- **Scheduler/Night caller:** notices with `enablingTool` are produced in Night sweeps (`MANURE_OVERFLOW` at `manure-storage.ts:602-616`; `MMP_ANNUAL_UPDATE_LATE` at `compliance.ts:688-699`; `COLLECTION_MISSED`/`NOTICE_FINE` at `waste-system.ts:487+`) and mapped in `observe-alerts.ts#NOTICE_TOOL_BY_CODE`.
- **Persisted state and invariants:** reads derive from `manureStorage`, `compliance.manureManagementPlan`, `waste.lastCollectionDay`, `field` and ledger; no writes. Observation is redacted per mode but windrow readiness is a derived view of persisted records.
- **Observation/alert:** `buildObservation` attaches `observation.manureReadiness` from `manureReadinessObservation` (`observe.ts:3847-3952`); alert tail joins `manureAlerts` (`observe-views.ts:5062`); enabling-tool names are validated against the provider-visible registry (`observe.ts:3858-3862`, `enabling-tool-integrity.ts`).
- **Ledger/NAV settlement:** none from reads; overdue MMP penalty and overflow fine are posted in their respective Night paths and reflected in NAV buckets.
- **Exact source symbol:** `manure-storage.ts#manureAlerts`, `#mmpCadenceView`; `observe.ts#manureReadinessObservation`, `#buildObservation`; `observe-views.ts` alert tail; `observe-alerts.ts#NOTICE_TOOL_BY_CODE`; `tools/registry/operations.ts#get_waste_status`.
- **Findings:** CW-03 (Med — alerts lack a dated deadline), CW-04 (Low — no scout/MMP/waste windrow row).

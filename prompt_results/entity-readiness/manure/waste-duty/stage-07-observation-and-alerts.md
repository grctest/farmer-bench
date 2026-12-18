# Stage 7 — Observation and alerts

**Verdict: Mostly functional** — capacity, MMP cadence, rider, dead-stock deadline and inspection/fine notices are disclosed; the 11-duty catalogue and its regulation/fine table are not agent-facing (Medium disclosure gap).

Evidence frame: seed `1`, `standard`, default opening scenario, 365-day horizon (recorded, not executed). All rows **source-verified**.

## Evidence matrix

| Requirement | Source symbol / line | Class | Result |
|---|---|---|---|
| `manureAlerts` discloses capacity/turn/cure | `manure-storage.ts#manureAlerts :1169-1269` (`manure:full:*`, `manure:unsafe_freeboard:*`, `manure:reconciliation`, `manure:mmp_overdue`, `manure:cured:*`, `manure:turn_due:*`), joined at `observe-views.ts:5062` | source-verified | Pass |
| `mmpCadenceView` discloses penalties/next tool | `manure-storage.ts#mmpCadenceView :1290-1360`; alert `enablingTool: 'file_report'` at `:1236-1243` | source-verified | Pass |
| `wasteCollectionDue` discloses due date | `tools/registry/operations.ts#get_waste_status :92-192` (`due`, `collectionDay`, `collectionDaySource`, `nightSweep`, `enablingTool: 'collect_waste'`) | source-verified | Pass |
| `buildObservation` discloses rider | `observe.ts#buildObservation :4013`, `manureReadiness.pollutionRider :3874-3881` (active/cap/premium), `storageKinds :3882-3886` | source-verified | Pass |
| Inspection/deadline alerts disclose fines + enabling tool | `waste-system.ts:520-536` (`COLLECTION_MISSED → collect_waste`), `:592-615` (`SPILL_PENALTY`/`COMMUNITY_COMPLAINT → contain_spill`), `:657-671` (`NOTICE_FINE → file_report`), `:738-752` (`WASTE_INSPECTION → get_waste_status`); mapping in `observe-alerts.ts:4516-4519` | source-verified | Pass |
| Dead-stock deadline disclosed | `observe-views.ts:1590-1619` (`deadlineHours`, `daysSinceDeath`, `disposed`, `enablingTool: 'manage_livestock'`) | source-verified | Pass |
| Spill reportability disclosed | `tools/registry/operations.ts#get_spill_status :199-220` uses `spillReportStatus` (`waste-system.ts:270-281`) | source-verified | Pass |
| 11 duty kinds / regulations / deadline constants disclosed | no public tool or observation enumerates `WASTE_DUTY_KINDS`, `WASTE_DUTY_REGULATIONS`, `SPILL_RESPONSE_HOURS`, `NOTICE_TO_COMPLY_DAYS`, `NOTICE_TO_COMPLY_DAILY_FINE_CENTS` or the duty cost table | source-verified | **Partial** |

## Complete trace

- **Public tools / schemas:** read-only `get_waste_status` (`operations`, `*`, `collectionDay`), `get_spill_status` (`operations`, `*`), `get_mmp_status` (`compliance`, `*`), `manage_manure action=status` (`field_work`, `M/A/E`), `get_manure_applications`, plus `get_observation`/`get_notices` (`*`, paged). None requires hidden state.
- **Registration / availability:** `observeToolEntries` (`tools/registry/observe.ts`) at order 0 and `*`; operations/compliance/manure groups at `tools/registry.ts:74-166`.
- **Handler → engine mutation:** status reads delegate to `wasteCollectionDue` (`waste-system.ts:135`), `collectionMissed` (`:163`), `mmpCadenceView`, `manureAlerts`, `deadStockDeadlineHours`, `spillReportStatus` and `pollutionRiderFor` — no parallel numbers.
- **Scheduler / Night caller:** notices are written by `advanceWasteNightTick` (Night) and `advanceWasteInspectionNight` (Night); alerts are projected into `buildObservation` through `observe-views.ts#alerts :5050-5080`.
- **Persisted state / invariants:** `notices[]`, `extendedSystems.manureStorage`, `extendedSystems.compliance.manureApplicationRecords`, `pollutionRider`; `assertNoticeStableIdReemission` is gated behind `FARMBENCH_VALIDATE_SUMMARY` (`tick.ts:18-19,110-115`) — the dual inspection notices would only be flagged under that flag, not by default.
- **Observation / alert:** `noticeEnablingTool` (`observe-alerts.ts:4516-4519`, `:4624`) maps notice codes to registered tools; `buildObservation` joins all alerts.
- **Ledger / NAV settlement:** observations are read-only; `get_nav_breakdown` publishes `manureFacilityNavCents`/`complianceLiabilityNavCents` as audit buckets inside `structures`/`obligations` (`scoring.ts:789,835`).

## Notes

- The disclosure gap is not a dead mechanic: the duty authorities are live in settlement (`chargeWasteDuty`, inspection sampling) but never projected to a status/read tool. An agent learns about a missed collection or spill only after a notice fires, not from a pre-flight deadline panel.
- F-WD-01's twin `NOTICE-WASTE-INSPECTION-*` entries are distinguished only by `uniqueNoticeId` suffixing; default notice-dedup validation is off, so this does not fail invariants in a normal run.

## Regression scenarios

- Positive: with a facility at 95% and a windrow due for turning, `get_observation` includes `manure:full:*`, `manure:unsafe_freeboard:*` and `manure:turn_due:*` with `manage_manure`; `get_waste_status.nightSweep` names `collect_waste` as the next tool.
- Negative: with no waste state and no facilities, `get_waste_status` returns `due: false` and `nightSweep.due: false` with no enabling tool, and `buildObservation` contributes no manure alerts.

# Stage 11 — Observation and the next enabling tool

## Verdict

**Partially functional** (source-verified). The 8-week drill quote strip,
booking rows, soil temperature and `allowExternalLabor` are published, and the
enabling rejection names `plant_field`. Seed availability is missing (F-06),
capacity strips diverge (F-04), next-year quotes are misattributed (F-09), and
the `id` cancel alias is absent from the schema (F-10).

## Scope

Verify `buildObservation`/`runTick` and status disclose the 8-week quotes,
booked share, remaining crew-days, booked week/field, locked cost, seed
availability, soil temperature and external-labour flag; that rejections and
alerts name the next action.

## End-to-end trace

| Layer | Source | Detail | Evidence |
|---|---|---|---|
| Observation quotes | `observe-views.ts#contractor` (`drillWeeks`, line ~8275; `quotes.drill` line ~8440) | `firstWeek`, 8 `weeks` (pool, seeded/farm booked, remaining pct, available crew-days, quoted rate), `peakWeek: 6`, `nextAvailableWeek`, `nextAction: 'plant_field'`, `quotedOnDay` | source-verified |
| Observation bookings | `observe-views.ts` lines 8091–8195 | `service`, `fieldId`, `weekIndex`, `weekEndIndex`, `crewDays`, `crewDaysByWeek`, `ratePerAcre`, `lockedCostCents`, `remainingCapacityPct`, `standStage`, `enablingTool`, `nextEnablingTool`, `cancellationPenaltyCents`, `standingOnSettle/Cancel`, `enablingApplied`, `recordedOnly` | source-verified |
| Observation external labour | `observe.ts` line ~6038 | `allowExternalLabor: externalLaborAllowed(state)` | source-verified |
| Soil temperature | `observe.ts` field status `soilTemperatureC` (line ~1443) | Published per field | source-verified |
| Seed availability | **not published**; storage lots carry id/moisture only (`observe.ts` line 443) | Agent must call `get_inventory` | source-verified (gap F-06) |
| Enabling rejection | `hire-contractor.ts` `withContractorRefusalNotice` (line 86) | `ENABLING_TOOL_REQUIRED` notice with `enablingTool: 'plant_field'`; `CONTRACTOR_UNAVAILABLE` with `get_contractor_market` | source-verified |
| Alert | `observe-alerts.ts` `plantAlerts` (~line 3291) | "use plant_field with the booking id before settlement, or cancel_contractor_booking to forfeit …"; hidden once `applied` | source-verified |
| Awaiting-enablement notice | `coop-system.ts#deferAwaitingEnablement` (line 1164) | `CONTRACTOR_BOOKING_AWAITING_ENABLEMENT` names `plant_field` and the booking id | source-verified |
| Notice code map | `observe-alerts.ts` `NOTICE_TOOL_BY_CODE` line ~5568 | `CONTRACTOR_UNAVAILABLE` → `get_contractor_market`, etc. | source-verified |
| runTick | `engine/tick.ts#runTick` runs the `observation` system in `CANONICAL_SYSTEM_ORDER` | Observation refresh follows each phase tick | source-verified |

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| 8-week drill quote strip in `buildObservation` | source-verified | `observe-views.ts` |
| Booked week/field/cost/penalty visible | source-verified | `observe-views.ts` |
| `allowExternalLabor` + `soilTemperatureC` visible | source-verified | `observe.ts` |
| Enabling rejection names `plant_field` | source-verified | `hire-contractor.ts` |
| Alerts point to next action | source-verified | `observe-alerts.ts` |
| Seed availability in observation | **no** | F-06 |
| All capacity strips agree | **no** | F-04 |
| Next-year booking quotes correct week/year | **no** | F-09 |
| Cancel `id` alias in provider schema | **no** | F-10 |

## Findings

- **F-04 (Medium)** — observation quote strips omit NPC share and hire markers.
- **F-06 (Medium)** — no seed availability in observation.
- **F-09 (Low)** — observation per-booking quote ignores `dueYearIndex`.
- **F-10 (Low)** — `id` alias missing from cancel provider schema.

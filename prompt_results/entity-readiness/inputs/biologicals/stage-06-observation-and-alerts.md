# Stage 6 — Observation and alerts

**Stage verdict: fully functional.** Both a dedicated status tool and the main
observation expose inventory-like record state, profile prices, uptake rate,
window-related stage, remaining days, caps and the next enabling tool. Expiry and
over-application alerts are live and non-destructive.

## Gate result

| Gate | Result | Basis |
|------|--------|-------|
| Exposed | pass | `get_amendment_status` order 24.96, `phase: '*'`, `readOnly: true`. |
| Reachable | pass | No prerequisite; unknown field returns a specific `UNKNOWN_FIELD` (registered). |
| Executed | pass | Reads state only; no mutation; ignored args echoed in `ignoredArgs`. |
| Effective | pass | Values are derived by the same helpers settlement uses. |
| Observable and recoverable | pass | Expiry/over-applied alerts name `apply_soil_amendment`; caps and remaining days disclosed. |
| Settled and durable | pass | Read-only; survives tick and year rollover because the underlying records do. |
| Repeatable and economical | pass | Deterministic projection; no caller-provided numbers promoted to settlement. |

## Evidence matrix

| Claim | Source symbol / file | Evidence class |
|-------|----------------------|----------------|
| `get_amendment_status` is a `field_work` read tool at order 24.96, phase `'*'` | `tools/registry/soil-amendments.ts` (lines 82–117) | source-verified |
| Status returns records verbatim plus uptake/water/N factors | `tools/registry/soil-amendments.ts` (lines 103–113) | source-verified |
| Field observation carries `amendmentCount` and `amendmentProfile` | `engine/observe.ts#FieldObservation` (lines 1115–1130) | source-verified |
| Drawer discloses slots, caps, remaining days, active state, penalty stamp, and both profiles | `engine/observe-alerts.ts` (lines 3656–3713) | source-verified |
| Expiry/over-applied alerts with enabling tool | `engine/soil-amendments.ts#amendmentAlerts` (lines 388–431) | source-verified |
| Alerts reach the main observation | `engine/observe-views.ts` (line 5079) → `#buildObservationTail` (4896) → `observe.ts#buildObservation` (4019) | source-verified |
| Basis labels keep advisory/projection values out of settlement | `observe.ts#ObservationBasis`, `#ADVISORY_PROJECTION_BASIS`, `#FORECAST_BASIS` (design `tools.md`) | source-verified (design doc) |
| Status unused args are echoed, not silently dropped | `tools/registry/soil-amendments.ts#AMENDMENT_STATUS_UNMODELLED_ARG_GROUPS` (lines 33–39) | source-verified |

## Complete trace

- **Public tool/action and exact schema.**
  `get_amendment_status(fieldId|field_id, fromDay|from_day, toDay|to_day,
  limit, yearIndex|year_index, zoneId|zone_id)`; `phase: '*'`, `readOnly: true`.
  The five unmodelled paging/zone keys are echoed in `ignoredArgs` when supplied.
- **Registration and availability predicate.** One entry in
  `soilAmendmentToolEntries`; no `available`/`prerequisite`; admitted in every
  phase, including reflection (read-only tools are admitted there).
- **Handler.** Resolves `fieldId`; returns `UNKNOWN_FIELD` if absent, otherwise
  `{ records: field.amendments ?? [], uptakeFactor, waterFactor,
  nitrogenCreditKgHa }`.
- **Engine mutation.** None. `amendmentUptakeFactor`, `amendmentWaterFactor`
  and `amendmentNitrogenCredit` are the same helpers agronomy/settlement read.
- **Scheduler/Night caller.** `buildObservation` is rebuilt per dispatcher round
  and by `get_observation`; `buildObservationTail` fans in `amendmentAlerts`
  alongside the other domain alerts. No Night mutation of observations.
- **Persisted state and invariants.** Drawer rows use
  `amendmentDurationDays(record)` (authored duration) rather than the capped
  `untilDay`, so a 120-day inoculant applied late in the year does not appear to
  expire early. `remainingDays = max(0, durationDays − elapsedDays)`.
- **Observation / alert.** `amendmentAlerts` emits
  `amendment:over_applied:<field>:<record>` (medium) and
  `amendment:expiring:<field>:<record>` (low, within
  `AMENDMENT_EXPIRY_ALERT_DAYS = 30`), each with
  `enablingTool: 'apply_soil_amendment'`. The drawer publishes both
  `slotsUsed/slotsCap (6)` and `maxActivePerId (2)` plus
  `penaltyCentsPerAcre (900)`.
- **Ledger / NAV settlement.** No posting. All numbers are advisory/read-only;
  the drawers carry persisted-state basis, not settlement authority.
- **Exact source symbols.** `soil-amendments.ts#amendmentAlerts`,
  `#amendmentDurationDays`; `soil-amendments.ts#get_amendment_status` (tool
  entry); `observe-alerts.ts` (3656–3713); `observe-views.ts` (5079);
  `observe.ts#buildObservation`.

## Findings

- BIO-9 (Low) — the generated provider schema over-advertises unrelated keys
  (entity ids/paging) that the handlers neither honour nor echo; the four
  unmodelled groups for the apply tool and five for the status tool are echoed,
  but the shared vocabulary is not enforced because the tools have no
  hand-written `inputSchema`. This is agent friction, not a settlement defect.
- No hidden-expiry finding: remaining days are published from the authored
  duration and expiry alerts are live.

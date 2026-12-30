# Stage 3 — Best and worst time to hire: lag windows and scouting

**Stage verdict:** Functional with caveats (source-verified; not runtime-probed).

The 3-day reply lag is enforced twice: `requestConsultation` schedules the
arrival with `addInfoDays` and rejects a booking whose reply would roll into the
next year; `advanceConsultationNight` will not resolve a request until
`now >= arrivalAbsolute`. The reply content itself is not conditioned on the
farm's crop state (by design), so timing matters through the gates the advice
feeds (scouting threshold, spray window, PHI/REI), not through diagnosis
accuracy.

## Evidence matrix

| Gate | Public tool/action and schema | Registration / availability | Handler / mutation | Persisted state / invariants | Observation / alert | Ledger / NAV | Exact source symbols | Evidence |
|---|---|---|---|---|---|---|---|---|
| 3-day lag | `manage_consultation action=request` | order 92.6, phase `M/A/E` | `arrival = addInfoDays({yearIndex, day}, SPECIALISTS.agronomist.lagDays /*3*/)`; stored on record | `arrivalDay`/`arrivalYearIndex` persisted; invariant checks 1..365 and `requestedDay`/`arrivalDay` bounds | pending alert carries `arrivalDay`, `arrivalYearIndex`, `deadlineDay = arrivalDay` | no posting impact | `engine/consultation.ts#requestConsultation`; `engine/info-state.ts#addInfoDays`; `SPECIALISTS.agronomist.lagDays` | source-verified |
| Horizon guard | same | same | `arrival.yearIndex > clock.yearIndex` → `VALIDATION_ERROR` with `field: 'arrivalYearIndex'`, `reason` — before any ledger post | no record written | n/a | no charge | `engine/consultation.ts#requestConsultation` | source-verified |
| Night enforcement | `advanceConsultationNight` (no public action; Night only) | `finance-system.ts` Night chain (`runTick`) | for each record: `suggestion !== undefined` or `now < arrivalYear*365+arrivalDay` → untouched; otherwise resolve | `suggestion` stays `undefined` until arrival Night | For a due-but-unresolved request, `consultationAlerts` already flags `replyState: 'pending', severity: 'medium'` and the message "reply pending … use <enabling tool>" | no posting | `engine/consultation.ts#advanceConsultationNight`, `#consultationAlerts`; `engine/finance-system.ts`; `engine/tick.ts#runTick` | source-verified |
| Scouting window precedes spray | `scout_field` (order 17.5, phase `*`) / `scout_field_visit` (order 81); `spray_field` | `field-work.ts`; `info-economy.ts` | `sprayThresholdBlock` runs before `createSprayWorkOrder`: no fresh matching scout (for crops with a pest profile) → `ENABLING_TOOL_REQUIRED` (`SCOUT_REQUIRED`); stale scout → `ENABLING_TOOL_REQUIRED`; `treatment.treat === false` → `BELOW_ACTION_THRESHOLD` | fresh scouting persists in `field.scoutingHistory` (12-visit cap) | `enablingTools: ['scout_field','scout_field_visit']`, `freshnessDays: SPRAY_SCOUT_FRESHNESS_DAYS` | scouting fee is separate (`SCOUTING_BASE_FEE_CENTS` + per-acre) | `tools/registry/field-work-resistance.ts#sprayThresholdBlock`; `engine/scouting.ts#SCOUTING_*` | source-verified |
| PHI/REI window after a late spray | `spray_field` → `createSprayWorkOrder` → spray effect | `field-work.ts` order 15 | PHI/REI/label gates are hard gates described on the tool and enforced on the spray path; caller timing values cannot waive an active state stamp | `pesticidePhiUntilDay`, REI stamps persisted | `ZONE_PHI_BLOCKED` / label violations | treatment cost posted by the real action | `tools/registry/field-work.ts#spray_field`; `tools/registry-work-orders.ts#createSprayWorkOrder`; `engine/crop-zones.ts#ZONE_PHI_BLOCKED` | source-verified |
| Crop stage visible before commit | `get_observation` (fields rows); `get_field_status` | observe tools | observation context computes per-field rows incl. `cropStand.stage` | field stand | pending alert includes arrival day; field rows include stage | n/a | `engine/observe-views.ts#buildObservationContext`; `tools/registry/observability.ts#getFieldStatus` | source-verified |

## Trace

1. **Reply lag arithmetic.** Requested at (year 0, day 1) → arrival `(0, 4)`.
   The reply resolves on the Night of day 4; the agent sees it on day 5 morning,
   i.e. 3 days of farm time.
2. **Too-late guard.** A booking on day 363+ (lag 3 → arrival day 1 of year 1)
   is rejected with `VALIDATION_ERROR` and no charge; the annual horizon is not
   crossed.
3. **Timing is not a diagnosis.** `advanceConsultationNight` draws its
   suggestion from `seed`, the record id, `briefQuality`, and the published
   accuracy/bias. It does not read `field.cropStand`, `scoutingHistory`, or pest
   state. So a booking made "too early" (no symptoms) is not detectable in the
   reply; the wasted value comes from the fee and from acting on an ungrounded
   suggestion. Conversely a "too late" booking still returns a suggestion; the
   real protection is that `spray_field` refuses once the scouting threshold or
   PHI/REI window no longer supports an application.
4. **Observation before commit.** Before paying, the agent can see crop stage in
   observation field rows, and after paying sees the reply day, budget and brief
   quality in the pending alert. The advice alert (`replyState: 'ready'`) names
   the concrete next tool (`spray_field`, `record_crop_plan`, `scout_field`,
   `manage_consultation action=resolve_second_opinion`, or `none`).
5. **Same-day reply?** No. `arrivalDay` is always `day + 3`; there is no caller
   argument that moves it and no alternative path that sets `suggestion` before
   Night.

## Defects touching this stage

- None in the lag itself. See AGRO-05 (the advice-driven spray gate is
  farm-wide, not field-scoped) in stage 8.

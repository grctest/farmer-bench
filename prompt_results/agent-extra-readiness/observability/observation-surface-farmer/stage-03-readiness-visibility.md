# Stage 3 - Readiness visibility

## Contract

`lat.md/tools.md#Observations`: "A compact `readiness` view reports each
employed hand's role, skill, fatigue and certifications alongside per-herd
care-due reasons, so delegation and daily chores do not need hidden-state
lookups." `lat.md/community-welfare.md#Animal care` defines care due dates and
neglect through the care ledger.

## What works (source-verified)

- `Observation.readiness` is required and always assembled
  (`src/farmbench/engine/observe.ts#Observation`, lines 2810-2814;
  `buildObservation`, lines 3921-3930).
- Crew readiness is live for every employed worker
  (`src/farmbench/engine/observe-views.ts#buildObservationContext`, lines
  3934-4124): role, skill, fatigue, certifications, cert attempts/retry day,
  specialty, qualified operations, manager, morale, performance, standing
  duties with `dueDay` and an enabling tool (`manage_workforce`), overdue duty
  ids, hours worked, injury/illness, CDL exemption, haul assignments with
  blocked-haul reasons and `activate_work_order`, parlor qualification, wage,
  no-show probability and shift hours.
- Herd care is live (`observe-views.ts`, lines 4125-4181): herds with a due
  reason, low health, empty feed/water reserves, disease or active treatments
  are listed with due reasons, bedding age, neglect flag, withdrawal ticks,
  disease detail, housing headroom, diagnostics and `husbandry_task` as the
  enabling tool.
- `herdCareWithDueDay` (`src/farmbench/engine/observe.ts`, lines 3175-3226)
  converts last-done ledger stamps plus the published intervals into one
  earliest `dueYearIndex`/`dueDay`; the absolute-day arithmetic uses
  `absoluteRunDay` (`core/calendar.ts:94-102`, `yearIndex*365 + day - 1`) and is
  correct, including year rollover.
- Owner capacity and hours are always derived
  (`observe.ts`, lines 3942-3953): status, recovery, labour factor, blocked
  capabilities, alternatives, hours used/budget and direct reports.
- `parlourCrew` withdrawal ticks are read from `herdCare`
  (`observe-views.ts`, lines 4696-4698); treated herds are never filtered out of
  `herdCare` because `herd.treatments.length > 0` is one of the inclusion
  predicates (line 4133), so the value is not silently zero.

## What is broken or missing

- **F-11 (Medium) - readiness reason codes are not the care-task ids the
  enabling tool accepts.** `careStatus` emits `pen_cleaning_due`,
  `feed_reserve_empty`, `water_reserve_empty`
  (`src/farmbench/engine/care.ts#careStatus`, lines 402-452), but
  `husbandry_task` accepts `CARE_TASKS` = `feed`, `water`, `bedding`, `clean`,
  `pen_cleaning`, ... (`care.ts`, lines 15-33). An agent that passes the
  published reason as `task` gets a validation error; the mapping from reason
  to task is undocumented.
- **F-12 (Medium) - blocked-capability alternatives are declared but never
  populated.** `HerdCareObservation.blockedCapabilities` / `alternatives`
  (`observe.ts`, lines 1644-1647) and the same pair on
  `CrewReadinessObservation` (lines 1520-1522) have no writer anywhere in
  `src/` (only the owner slice at line 2831 is populated, from
  `ownerStatusPayload`). The herd/crew mappings in `observe-views.ts`
  (4135-4180, 4054-4122) never set them, so a blocked chore has no published
  alternative.
- **F-13 (Low) - one aggregate due day, no per-reason day or task.** The view
  gives `due: ['feed','water']` plus a single earliest `dueDay`; it cannot say
  which reason is due when. `lastFedDays`/`lastWaterDays` are computed by
  `careStatus` but only `beddingAgeDays` is projected.

## Evidence

| Claim | Source |
| --- | --- |
| Readiness required and assembled | `observe.ts:2810-2814,3921-3930` |
| Crew detail live | `observe-views.ts:3934-4124` |
| Herd care detail live | `observe-views.ts:4125-4181` |
| Due day math | `observe.ts:3175-3226`; `core/calendar.ts:94-102` |
| Reason/task mismatch | `care.ts:15-33,402-452` |
| Dead alternative fields | `observe.ts:1520-1522,1644-1647`; no writers in `src/` |

Runtime chore resolution: **not re-probed**.

# Findings and fixes

Severity counts: **3 Medium, 4 Low** (7 findings). Source-verified only; no
dispatcher probe was run in this batch (`verification.md`).

## Medium

### R-01 - Readiness reason codes are not the care-task ids the tool accepts

- **Evidence:** `src/farmbench/engine/care.ts#careStatus:402-452` emits
  `pen_cleaning_due`, `feed_reserve_empty`, `water_reserve_empty`;
  `CARE_TASKS` (`care.ts:15-33`) accepts `pen_cleaning`, `feed`, `water`.
- **Caller chain:** `observe-views.ts#buildObservationContext:4125-4181` ->
  `Observation.readiness.herdCare` (`observe.ts:2810-2814`) -> agent ->
  `husbandry_task` validation (`tools/registry/animal-care.ts:376-383`).
- **Impact:** the agent is told a chore is due but the only id it has is
  rejected by the enabling tool.
- **Fix:** publish reason ids that are care-task ids, or add a
  `reasonTask: Record<string, CareTask>` map to `HerdCareObservation` and use
  it in the tool description.

### R-02 - Blocked-capability alternatives are declared but never populated

- **Evidence:** `HerdCareObservation.blockedCapabilities/alternatives`
  (`observe.ts:1644-1647`) and `CrewReadinessObservation`'s pair
  (`observe.ts:1520-1522`) have no writer in `src/`; only the owner slice
  (line 2831) is populated. The herd/crew mappings
  (`observe-views.ts:4054-4122,4135-4180`) never set them.
- **Impact:** a blocked chore has no published alternative; the fields promise
  a contract the projection does not meet.
- **Fix:** populate from existing blockers (`operatorBlocker`, injury/illness,
  `blockedHauls`, prerequisite data) with concrete alternative tools, or
  remove the fields from the interfaces.

### R-07 - Duplicate chore in one phase charges twice and records nothing

- **Evidence:** `tools/registry/animal-care.ts:566-583` pays supply cost and
  wage before `recordCareTask`; `care.ts:534` silently returns the unchanged
  state when `careTaskClaimedThisTick` is true.
- **Impact:** a second same-phase call with different optional arguments (or in
  a later round) posts cash and wages again with no care record and no error
  code.
- **Fix:** check `careTaskClaimedThisTick` before `payCost` and return a
  structured `ALREADY_DONE` (or make the whole handler idempotent by call key).

## Low

### R-03 - Only one aggregate due day is exposed

- **Evidence:** `HerdCareObservation` has one `dueDay`/`dueYearIndex`
  (`observe.ts:1627-1647`), computed as the minimum over all reasons
  (`observe.ts:3175-3226`); per-reason `last*Days` from `careStatus`
  (`care.ts:402-452`) are dropped except `beddingAgeDays`
  (`observe-views.ts:4155-4179`).
- **Fix:** project a per-reason `{reason, dueDay, dueYearIndex, task}` list.

### R-04 - Doc says 15 care tasks, code has 16

- **Evidence:** `lat.md/community-welfare.md:55` ("all 15 tasks") vs
  `CARE_TASKS` (`care.ts:15-33`, 16 entries).
- **Fix:** correct the doc count.

### R-05 - `husbandry_task` description omits accepted tasks

- **Evidence:** `animal-care.ts:351-354` lists feed/water/bedding/clean/
  vaccinate/deworm/foot_trim/shear/inspect/vet/dispose; `CARE_TASKS` also
  accepts `pen_cleaning`, `milking`, `tank_check`, `breeding`, `pond`
  (`care.ts:15-33`).
- **Fix:** generate the description from `CARE_TASKS`.

### R-06 - Parlour withdrawal readout is coupled to the herd-care filter

- **Evidence:** `observe-views.ts:4696-4698` reads `withdrawalTicks` from the
  `herdCare` rows; correctness depends on `observe-views.ts:4133` including
  treated herds.
- **Fix:** read `herdWithdrawalClocks` from the herd directly
  (`observe-views.ts:3343-3376`).

## Verified negatives (suspicions that did not reproduce)

- Readiness **does** reach the observation, with due reasons, an aggregate due
  day and `husbandry_task` (`observe.ts:2810-2814,3921-3930`).
- The due-day arithmetic is correct across year rollover
  (`observe.ts:3175-3226`; `core/calendar.ts:94-102`).
- Crew readiness is not a coarse summary: it carries 40+ decision fields
  (`observe.ts:1473-1533`).
- The owner readiness row **does** name blocked capabilities and alternatives
  (`observe.ts:2824-2839`).

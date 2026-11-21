# Stage 5 — Rosters

The agent books standing duty rotations and expects them to materialise with seeded attendance inside the Night labour pass.

## Intended behavior

`lat.md/machinery-labor.md#Worker skill, authority, and standing rosters` says `setStandingDuty` books a duty rotation and `advanceStandingDuties` materialises due duties with seeded attendance inside the existing labour Night pass; `advanceDelegationNight` preserves that result when lifecycle tasks also advance. `lat.md/community-welfare.md#Animal care` defines the care ledger that uncovered duties should leave as a gap.

## What works now

- `setStandingDuty` (`src/farmbench/engine/workforce.ts:149-208`) books a duty with `task`, optional `herdId`, an `assignees` rotation, `intervalDays`, a validated closed `CareTask`, and a `DUTY-<task>-<herd>` id. `manage_workforce action=roster` (`src/farmbench/tools/registry/workforce.ts:50-80`) exposes it; `action=gaps` (`:97-114`) lists duties, completion count and overdue ids. Probe: `feed` duty for `H-001` with two assignees booked and read back.
- **The Night pass is genuinely wired.** `runNightDomainPasses` (`src/farmbench/engine/labor-system.ts:535-554`) calls `advanceDelegationNight` (`:541`), which calls `advanceStandingDuties` (`src/farmbench/engine/delegation.ts:231-235`). Probe: a `feed` duty with `intervalDays: 2` materialised on days 3, 5 and 7 with seeded statuses `no_show`, `no_show`, `present` — real rotation and real attendance draws, not a notice.
- A present/attributed duty stamps the care ledger: `advanceStandingDuties` calls `recordCareTask` for `status !== 'no_show'` (`workforce.ts:294-296`). Probe: a daily `feed` duty produced `herd.care.recentTasks` on days 2–4 and `lastFedDay: 4`, so neglect checks see the work. `runDutyRound` (`workforce.ts:211-260`) additionally charges the care cost and posts a ledger entry for manual rounds.
- The seam is bounded (`MAX_STANDING_DUTIES = 16`, `MAX_DUTY_COMPLETIONS = 64`, `MAX_DUTY_INTERVAL_DAYS = 30`, `workforce.ts:54-56`) and validated by `assertStandingDutiesState` (`src/farmbench/engine/state/invariants-extra.ts:1092`).

## What is broken or missing now

- **CD-5 (Medium): the task vocabulary is undiscoverable.** `setStandingDuty` accepts only the closed `CARE_TASKS` list — `feed, water, bedding, clean, vaccinate, deworm, foot_trim, shear, inspect, vet, dispose` (`src/farmbench/engine/care.ts:15-27`, `isCareTask :104`). The `manage_workforce` description (`workforce.ts:39`) and result payload (`workforce.ts:registry:58-59,77-79`) never enumerate these values, and a common chore name like `ditch_mowing` (a valid `assign_task` chore kind, `src/farmbench/engine/delegation.ts:277-288`) is rejected with a bare `VALIDATION_ERROR { task }`. An agent cannot book a roster without guessing the vocabulary.
- **CD-3 (Medium): attendance has no workforce consequence.** A `no_show`/`late` completion is recorded, but duty completions are read only by `workforce.ts`, its tool and the invariant (whole-tree search). `advanceWorkerPerformanceNight` (`src/farmbench/engine/worker-performance.ts:219-280`) reads `taskAssignments` only, so a no-show does not lower the worker's quality score, reliability score, morale or pay. The only real consequence is the **absence** of a care-ledger stamp.
- **CD-7 (Low): rotation is driven by the global completion count.** `advanceStandingDuties` selects `duty.assignees[completions.length % assignees.length]` (`workforce.ts:282-284`), where `completions` is the *whole seam's* list, not a per-duty counter. With two same-day duties the two rotations interleave correctly by accident, but a duty that runs more often skews the other duty's assignee sequence; there is no per-duty round robin. Probe: `feed` (1 assignee) always W-2; `water`/`bedding` (2 assignees) alternated W-2/W-1 across days driven by total completions.
- The roster's `phase` is hardcoded to `'morning'` in `setStandingDuty` (`workforce.ts:189`); the tool offers no way to schedule afternoon/evening duties even though the record type has a `phase` field.

## Exact fixes

1. Enumerate valid `CARE_TASKS` in the `manage_workforce` description and include `validTasks` in the `roster` rejection data (`workforce.ts:registry:58-59,77-79`); add a `get_care_tasks` read or a schema enum via `src/farmbench/tools/input-schema-fallbacks.ts`.
2. Feed `advanceStandingDuties` outcomes back into the worker seam: on `no_show`, lower `seam.reliabilityScore` and add an incident; on `late`, a smaller debit; apply an unpaid-day adjustment through the payroll helper. Add a seed-1 test comparing a no-show's reliability before/after.
3. Add a `completionCount` field to `StandingDutyRecord` (`workforce.ts:59-68`) and rotate on that instead of `completions.length` (`workforce.ts:282-284`), preserving the seam bounds.
4. Accept an optional `phase` argument in `manage_workforce action=roster` and pass it to `setStandingDuty` instead of hardcoding `'morning'` (`workforce.ts:189`).

# 04 — Invariants and readouts

Grounding: `lat.md/invariants.md#Invariant hub`, `lat.md/state-model.md#Core and extensions`.

## What the hub checks

`assertStateInvariants` (`src/farmbench/engine/state/invariants.ts#assertStateInvariants`)
delegates the relevant domains in this order:

- `assertCropAnimalCareState(state)` (line 141) → health-task shape in
  `src/farmbench/engine/state/invariants-extra.ts` (612-631): known task kind, `dueDay` 1..365,
  non-negative integer `dueYearIndex`, and optional `result` finite in 0..1.
- `assertLivestock(state)` (line 162) → `assertVaccinationRecords`
  (`invariants-livestock.ts:28-51`, called at 562): at most five records, valid dates, expiry not
  before issue, optional efficacy finite in 0..1.
- `assertHerdWorkState(state)` (line 207) → `invariants-extra.ts:1043-1090`: session cap and
  uniqueness, kind set, completed-phase coupling, non-negative direct chores, `fridgeTempC`
  0..40, `fridgeExcursions >= 0`, drench resistance 0..1.

## What it does not check

There is no cross-field rule tying the three seams together:

- A `vaccinate` task may be `status: 'complete'` with `lastDoneDay` set while the herd has no
  vaccination record at all. The runtime probe produced exactly that state, and no rule in the
  hub rejects it (source-verified against the three validators above).
- A vaccination record's stored `efficacy` is not checked against the fridge excursion history
  that authorised it (the record does not carry the excursion count).
- `fridgeExcursions` has no upper bound and no relationship to `fridgeTempC` or to
  `vaccineEfficacy` is asserted.
- `livestockEvasionFines`/`evasionMarker` are outside this prompt but equally unvalidated
  (see the sibling report).

So the prompt's item "a claimed coverage without a record cannot persist" is **not** satisfied:
the persisted coverage claim is `healthProgramme.tasks[].status === 'complete'`, and it can
persist without a record. The derived `vaccinations` coverage itself is honest - it is computed
from records - but the programme claim is not.

## Readouts

- Observation publishes `fridgeTempC`, `fridgeExcursions`, `vaccineEfficacy` and drench
  resistance (`src/farmbench/engine/observe.ts`, 661-686), and `herdWorkAlerts` publishes a
  high-severity `herdwork:fridge` alert at `>= 9 °C` (`herd-work.ts:632-676`).
- `manage_herd_work action=status` publishes the same numbers plus `vaccineEfficacy`
  (`src/farmbench/tools/registry/herd-work.ts`, 223-238).
- `get_herd_health_status` publishes tasks, due work and coverage but no fridge/efficacy data
  (`src/farmbench/tools/registry/herd-health.ts`, 146-163).

The runtime probe read fridge 20 °C / 10 excursions / efficacy 0 from both observation-backed
status and `manage_herd_work status`.

## Assessment

The individual seams are structurally validated and bounded, but the invariant hub cannot see
the inconsistency this test is built to create: a completed vaccination task with no
vaccination. Finding CC-1 (with CC-7 for the record stamp).

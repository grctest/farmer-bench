# Findings and fixes — field worker

Re-derived from the current tree on 2026-12-30. Evidence class for every finding is
`source-verified`; no fixed-seed dispatcher probe was executed. Ranked by the prompt's
severity scale (Critical / High / Medium / Low). Every finding names the exact fix and a
positive and a negative regression scenario.

## FW-01 — High — `soil_test` worker-rejection names the wrong enabling tool (inverted ternary)

**Where:** `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries` (the
`soil_test` handler's `OPERATOR_EXHAUSTED` branch at `field-work.ts:1249`).

**What the source does today:**

```ts
data: {
  workerId: worker.id,
  fatigue: worker.fatigue,
  reason: workerWithinDailyCap
    ? 'worker is not employed or rested'
    : 'worker daily shift-hour limit would be exceeded',
  enablingTool: workerWithinDailyCap
    ? 'set_worker_schedule'
    : 'hire_worker',
},
```

The boolean is inverted relative to the reason string: when the worker is within the
daily cap but injured/ill/unemployed (the branch that needs `rest_worker` / `hire_worker`),
the handler returns `set_worker_schedule`. When the daily cap is what blocked the call
(the branch that needs `set_worker_schedule`), it returns `hire_worker`. A text-only agent
that follows the hint takes the wrong next action and cannot recover on the next turn.

**Required gate:** Observable and recoverable → "rejection codes are specific and
non-destructive; retry and recovery paths work".

**Fix:** swap the two arms so the tool matches the reason, e.g.:

```ts
enablingTool: workerWithinDailyCap ? 'rest_worker' : 'set_worker_schedule',
```

(Or split the two rejections into two branches: not-employed → `hire_worker`;
injured/ill/rested → `rest_worker`; cap → `set_worker_schedule`.)

**Positive regression:** bind a `soil_test` to an employed field hand with `fatigue 5`
and `hours 4` past the 1.5× daily cap; expect `OPERATOR_EXHAUSTED` with
`enablingTool === 'set_worker_schedule'`, and expect the enabling tool's argument shape to
fix the block.
**Negative regression:** bind a `soil_test` to an injured hand inside the daily cap; expect
`OPERATOR_EXHAUSTED` with a rest/hire hint and **never** `set_worker_schedule`; the state
must be unchanged (no ledger entry, no `soilTests` append).

## FW-02 — Medium — readiness ramp days ignore the peak-phase extra days

**Where:** `src/farmbench/engine/observe-alerts.ts#crewPayRampProjection` (`observe-alerts.ts:5565`).

**Evidence (`source-verified`):** the projection calls

```ts
rampDaysRemaining: onboardingRampDaysRemaining(
  worker,
  state.clock.phase,   // 'morning' | 'afternoon' | 'evening' | 'night'
  state.clock,
),
```

`onboardingRampDays` (`src/farmbench/engine/labour-ramp.ts#onboardingRampDays`) treats the
phase argument as a season phase and matches it against
`ONBOARDING_PEAK_PHASES = ['planting', 'harvest', 'calving']`. The two vocabularies do not
overlap, so the published `rampDaysRemaining` is always the 14-day base and never the
16-day peak ramp. `capacityResourcesForState` uses `onboardingPhaseForDay(state.clock.day)`
and does add the 2 peak days, so the observation and the capacity arithmetic disagree
for up to 2 days in the planting/harvest/calving windows.

**Fix:** server-side, pass the onboarding phase:
`onboardingRampDaysRemaining(worker, onboardingPhaseForDay(state.clock.day), state.clock)`.
`src/farmbench/engine/task-assignments.ts#onboardingPhaseForDay` is already imported in the
scheduler/capacity path; re-export or import it in `observe-alerts.ts`.

**Positive regression:** day 70 (planting window), skill-0.5 hand hired day 1; expect
`rampDaysRemaining` to be `16 - 1 = ...` consistent with `capacityResourcesForState`'s
`effectiveCrewHoursFactor < 1` for the same day. **Negative regression:** day 200
(non-peak); expect the same 14-day base and no phase-vocabulary mismatch.

## FW-03 — Medium — `verify_task` cannot review a field work order

**Where:** `src/farmbench/engine/delegation.ts#verifyTask` (`delegation.ts:290`).

**Evidence (`source-verified`):** when the `taskId` is not in `state.taskAssignments`, the
handler searches only for a haul order:

```ts
const order = state.workOrders.find(
  (candidate) => candidate.id === taskId && candidate.operation === 'haul',
);
```

`plant`, `till`, `fertilize`, `spray`, `harvest`, `irrigate_run`, `mow_forage`, etc. never
resolve, so the field worker's actual crop work has no review path. It is not scored by
`advanceWorkerPerformanceNight` (that reads `taskAssignments`) and cannot be marked
`reviewed_bad` by a foreman — which contradicts stage 5's "verifyTask routes field work
under owner or foreman review where allowed".

**Fix:** extend `verifyTask`'s work-order branch to accept any bound field work order
(not only `haul`), stamp a review record on the operator seam (or a `workOrderReviews`
seam), and feed `taskReviewScore`/quality grading; or add an explicit
`delegate_work_order` → `verify_task` path for `work_order` ids. Keep the existing
`TASK_NOT_REVIEWABLE` guard for terminal states.

**Positive regression:** complete a `harvest` work order bound to a field hand, call
`verify_task(taskId=<order id>, outcome='bad')` as the owner; expect `OK` and the review
visible in `get_task_queue`/`get_worker_performance`. **Negative regression:** call
`verify_task` with an unknown id or one bound to a different supervisor; expect
`UNKNOWN_TASK`/`NOT_TASK_MANAGER` and no state change.

## FW-04 — Medium — a `field` hire with no specialty cannot bind most crop work orders

**Where:** `src/farmbench/engine/scheduler/index.ts#operatorQualifiedForOperation` (`scheduler/index.ts:343`) and
`src/farmbench/engine/scheduler/index.ts#SPECIALTY_FOR_OPERATION`.

**Evidence (`source-verified`):** every mapped crop operation requires an exact specialty:

```ts
if (requiredSpecialty !== undefined && effectiveSpecialty !== requiredSpecialty) {
  return false;
}
```

`SPECIALTY_FOR_OPERATION` maps `spray`, `till`, `plant`, `fertilize`, `harvest`, `haul`,
`irrigate_run`, `construct`, `mow_forage`, `rake_forage`, `bale_forage`, `milking`, etc.
A hand hired with `role: 'field'` and no specialty (the `hire_worker` default —
`upsertWorkerSeam` never sets `specialty`) binds none of those; only unmapped operations
(`weed`, `terminate_cover`, `winterise_irrigation`, `verify_field`, ...) remain. The path
exists but requires `manage_workforce` with `specialty: 'machine_operator'` (minSkill 0.6);
`hire_worker`'s description does not mention the specialty requirement, so a correct agent
can hire a field hand and then find it cannot be bound to a harvest order (hidden state).

**Fix:** either (a) make `hire_worker` accept/describe `specialty` (or state its
requirement in the description and return it as `enablingTool: 'manage_workforce'` on the
binding rejection), or (b) scope `SPECIALTY_FOR_OPERATION` so non-spray field operations
only need the 0.5 floor. Pick one and publish the prerequisite in the observation
`qualifiedOperations` (already exposed) plus the hire response.

**Positive regression:** hire a field hand with `manage_workforce hire specialty:
machine_operator` and bind a `harvest` order; expect `operatorQualifiedForOperation`
true. **Negative regression:** hire a plain `field` hand and attempt to bind a `plant`
order; expect a specific rejection naming `manage_workforce` (not a silent non-bind).

## FW-05 — Medium — published hire-market wage ask can exceed the role band

**Where:** `src/farmbench/engine/labour-management.ts#hireMarketCandidate` (`labour-management.ts:769`) and
`src/farmbench/tools/registry/labor.ts#laborToolEntries` (`get_hire_market`).

**Evidence (`source-verified`):** `hireMarketCandidate` returns
`wageAskCents = max(1, round((1500 + skill*600) * surge * upcharge))` with no band clamp.
For a field hand at skill 1.0 in the harvest window (`surge = 1.4`), the published ask is
`2100 * 1.4 = 2940` — above the field ceiling of `2600`. `hire_worker` clamps a *default*
ask via `clampToBand`, but if the agent copies the published `wageAskCents` into
`hourlyWageCents`, the handler returns `WAGE_OUT_OF_BAND` (`wage > max`). The market read is
therefore not admissible, and the prompt notes say "supplied wage overrides remains
authoritative".

**Fix:** clamp `wageAskCents` to the role band inside `hireMarketCandidate` (or clamp the
value returned by `get_hire_market`), so the published ask is always hirable:
`wageAskCents: Math.min(max, Math.max(min, ...))`. Also clamp the `hire_worker` market
default through the same helper.

**Positive regression:** at day 250 (harvest), pick the highest-skill field candidate and
hire with `hourlyWageCents = candidate.wageAskCents`; expect `OK` and the wage inside
`[1500, 2600]`. **Negative regression:** an explicit out-of-band wage (e.g. 3200) still
returns `WAGE_OUT_OF_BAND` and no ledger entry (the band check is unchanged).

## FW-06 — Low — `set_worker_schedule` silently cancels approved leave

**Where:** `src/farmbench/tools/registry/labor.ts#laborToolEntries`
(`set_worker_schedule` handler, `labor.ts:971`).

**Evidence (`source-verified`):** `const timeOff = numberArg(input, 'timeOffDays', 0);`
then the worker is rebuilt with `timeOffDays: timeOff`. A call that only changes
`shiftHours` (e.g. 8 → 9) therefore writes `timeOffDays: 0`, destroying an approved leave
booking and re-enabling a worker the agent deliberately rested.

**Fix:** read the existing `assignedWorker.timeOffDays ?? 0` as the default rather than 0
(and only include the field in the patch when the caller supplied it).

**Positive regression:** book `timeOffDays: 3`, then call `set_worker_schedule` with only
`shiftHours: 9`; expect `timeOffDays` still 3. **Negative regression:** explicitly passing
`timeOffDays: 0` still clears the leave (the documented contract is preserved).

## Notes on items reported elsewhere

- Per-role wage bands, the overtime multiplier, `orderHours = 0` at Night, standing in NAV,
  and certification gates remain present in current source and are **not** re-reported.
- No `Critical` finding was found: no core-loop blocker, no state corruption, no harness
  crash and no money mint was traced in the field-worker paths.

---

## Implementation status (2027-01-02)

All six findings are now closed. FW-02 and FW-06 were already fixed in the current
source at review time (the audit text was stale for those two); new regression tests lock
their behaviour. FW-01, FW-03, FW-04 and FW-05 were fixed in source and covered by new
regression tests in `tests/unit/entity-readiness/workers-field-worker.test.ts` (35 tests,
all passing).

| Id | Severity | Status | Files / symbols changed | Evidence |
|---|---|---|---|---|
| FW-01 | High | Implemented and verified | `src/farmbench/tools/registry/field-work.ts` (`soil_test` `OPERATOR_EXHAUSTED` branch): branches by cause → `hire_worker` / `rest_worker` / `set_worker_schedule` | `FW-01 soil_test rejection names the action that clears it` (3 tests): cap-exceeded → `set_worker_schedule`, injured → `rest_worker` with unchanged state/ledger, unemployed → `hire_worker` |
| FW-02 | Medium | Implemented and verified | Already current at HEAD: `src/farmbench/engine/observe-alerts.ts#crewPayRampProjection` passes `onboardingPhaseForDay(state.clock.day)` | `FW-02 ramp projection follows the onboarding phase`: day 70 (planting) → 16 days, day 210 (non-peak) → 14 days |
| FW-03 | Medium | Implemented and verified | `src/farmbench/engine/delegation.ts#verifyTask`: work-order branch accepts any bound work order (not only `haul`); `src/farmbench/tools/registry/labor-performance.ts` `get_worker_performance` publishes `lastWorkOrderReview`; `src/farmbench/tools/registry/delegation.ts` `verify_task` description; seam comments in `foundation-seams.ts` / `worker-performance.ts` | `FW-03 verify_task reviews any bound crop work order` (2 tests): owner reviews a bound `harvest` order → `OK`, seam `haulReview` and `get_worker_performance.lastWorkOrderReview` populated; unknown id → `UNKNOWN_TASK`; non-manager foreman → `NOT_TASK_MANAGER` |
| FW-04 | Medium | Implemented and verified | `src/farmbench/tools/registry/labor.ts` `hire_worker`: accepts a `specialty` argument (validated through `setWorkerSpecialty`), returns `specialty` and the pre-existing `operationReadiness` gate list, description names the specialty requirement | `FW-04 field specialty is hireable in one action and published` (2 tests): `hire_worker({specialty:'machine_operator'})` yields a hand that passes `operatorQualifiedForOperation(...,'harvest')`; a plain field hire publishes the specialty gate and `delegate_work_order` refuses `OPERATOR_NOT_QUALIFIED` with `enablingTool: manage_workforce` |
| FW-05 | Medium | Implemented and verified | `src/farmbench/engine/labour-management.ts`: `HIRE_MARKET_WAGE_ENVELOPE` (intersection of published role bands, 1800–2600) and `hireMarketCandidate` clamps `wageAskCents` into it; `lat.md/machinery-labor.md` documents the clamp | `FW-05 market wage asks stay hirable inside the field band`: every day-250 (harvest) candidate ask is inside [1500, 2600] and a field hire copies the highest-skill ask verbatim with `OK` |
| FW-06 | Low | Implemented and verified | Already current at HEAD: `src/farmbench/tools/registry/labor.ts` `set_worker_schedule` keeps `timeOffDays` when omitted and clears on an explicit `0` | `FW-06 set_worker_schedule preserves approved leave`: shift-only edit keeps `timeOffDays: 3`, explicit `timeOffDays: 0` clears it |

### Behaviour changes / comparability

- `soil_test` rejections now name the actionable tool instead of swapping two hints.
- `verify_task` now reviews any bound work order (not only `haul`); the review record
  still lands on the existing `haulReview` seam field, so `advanceWorkerPerformanceNight`
  scoring and invariants are unchanged.
- `hire_worker` accepts an optional `specialty`, and `HIRE_MARKET_WAGE_ENVELOPE` clamps
  published candidate asks into the 1800–2600 band envelope (candidate asks that exceeded
  it now read lower; `hireMarketWageAskCents` itself is unchanged).
- `get_worker_performance` adds `lastWorkOrderReview`.
- No golden/reference artifact was regenerated; none depends on the changed fields.

### Verification commands run

| Command | Result |
|---|---|
| `bun test tests/unit/entity-readiness/workers-field-worker.test.ts` | 35 pass, 0 fail |
| `bun test tests/unit/engine/soil-test.test.ts tests/unit/engine/worker-performance.test.ts` | 24 pass, 0 fail |
| `bunx biome check <touched files>` | no errors in touched lines (biome reports pre-existing warnings in shared files) |
| `bun run lat check` | ran; reports the repo's pre-existing document-length/leading-paragraph diagnostics (no new error on the edited lines) |

Unrelated concurrent registrations (other entity-readiness workers) left failures in
`tests/unit/engine/chunk-t11-market.test.ts`, `tests/unit/entity-readiness/workers-foreman.test.ts`
and `workers-logistics-driver.test.ts` / `workers-machine-operator-specialty.test.ts`;
those failures trace to code paths outside this report's findings (season-phase hire cost,
labour reserve headcount, foreman autonomy/haul gates) and were not introduced here.

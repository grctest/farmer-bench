# Findings and fixes — field worker (`field` role)

All findings below were re-derived from current source. Evidence class: **source-verified** unless marked otherwise. No runtime probe was performed.

## Ranked summary

| ID | Severity | Finding | Status |
|---|---|---|---|
| FW-01 | **High** | Inverted enabling tool on the `soil_test` worker-availability refusal: the reason and the `enablingTool` are paired to opposite branches | Open (re-confirmed in current source) |
| FW-02 | **Medium** | `get_action_capacity` never publishes `effectiveCrewHoursFactor` — the 1.25× ramp / 1.5× vague capacity throttle is consumed but hidden | Open |
| FW-03 | **Medium** | `buildObservation` omits pending soil-test results and their `availableAt` due day; the latency is only visible through a separate read tool | Open |
| FW-04 | **Low** | Per-assignment results expose `requestedHours`/`effectiveHours` but not the explicit 1.25× ramp and 1.5× vague multipliers | Open |
| FW-05 | **Low** | `soil_test` result is precomputed at sampling and date-gated at read time; no Night pass "resolves" a pending result as the prompt wording implies | Open (design/disclosure nuance, not a loop blocker) |

Severity rubric: Critical = core-loop blocker / state corruption / harness crash / money mint; High = advertised capability dead, materially misleading, economically exploitable or major compliance gap; Medium = partial mechanic, hidden state or material agent friction; Low = localized schema/document/helper drift. No Critical or money-mint defect was found in the field-worker path.

---

## FW-01 — High — inverted `soil_test` enabling tool

**Evidence (source-verified).** `src/farmbench/tools/registry/field-work.ts#soil_test.invoke`, the worker-binding refusal at ~lines 1194–1213:

```ts
if (worker !== undefined && (!worker.employed || !workerAvailable(worker, workerHours) || !workerWithinDailyCap)) {
  return {
    state,
    code: 'OPERATOR_EXHAUSTED',
    data: {
      workerId: worker.id,
      fatigue: worker.fatigue,
      reason: workerWithinDailyCap
        ? 'worker is not employed or rested'
        : 'worker daily shift-hour limit would be exceeded',
      enablingTool: workerWithinDailyCap ? 'set_worker_schedule' : 'hire_worker',
    },
  };
}
```

`workerWithinDailyCap` is true when the daily 1.5× shift cap is NOT breached, so that branch is the "not employed / injured / ill / fatigued(≥90) / on leave" case. Its enabling tool is `set_worker_schedule`, which only changes `shiftHours`/`timeOffDays` (`src/farmbench/tools/registry/labor.ts#set_worker_schedule`) and cannot restore employment or clear an injury; the correct recovery is `rest_worker` (fatigue — `src/farmbench/tools/registry/labor.ts#rest_worker`, which books `timeOffDays`) or `hire_worker` (not employed). Conversely, when the daily cap IS breached the refusal names `hire_worker`, which does not lift the exhausted hand's cap; the correct hint is `set_worker_schedule` (raise shift within the published 12 h ceiling) or reassignment. The two hints are swapped relative to their own `reason` strings. This is the defect the prompt records as historical FW-01; it is present in current source.

**Impact.** The agent is actively misdirected on the one field action whose result latency it must plan around. A ramping/fatigued hand blocks the test and the refusal sends the agent to a tool that cannot unblock it. Materially misleading recovery on a headline capability (High), not a money mint.

**Exact fix.** In `src/farmbench/tools/registry/field-work.ts#soil_test.invoke`, replace the single `enablingTool` expression with a reason-derived mapping:
- `!worker.employed` → `enablingTool: 'hire_worker'` (and `reason: 'worker is not employed'`),
- `worker.injury !== undefined || worker.illness !== undefined || (worker.timeOffDays ?? 0) > 0` → `reason: 'worker is unavailable (injury/illness/leave)'`, `enablingTool: 'reassign'`-style guidance via `delegate_work_order` after recovery,
- `worker.fatigue >= 90` → `enablingTool: 'rest_worker'` (reason `'worker is exhausted'`),
- `!workerWithinDailyCap` → `enablingTool: 'set_worker_schedule'` (or a reassign hint), reason `'worker daily shift-hour limit would be exceeded'`.

Keep the non-destructive `{state, code:'OPERATOR_EXHAUSTED', data}` shape and add a `recoveryTools` list where multiple paths exist. Do not change the wage/hours settlement — the refusal must move no cash and book no hours.

**Positive regression.** With seed `farmbench-audit-field-01` (standard, opening no hands, 365 days), hire a `field` hand, drive `fatigue` to ≥90 (e.g. repeated 12 h `assign_task` cycles), then call `soil_test` with `workerId`: expect `OPERATOR_EXHAUSTED`, `data.reason` containing `exhausted`, `data.enablingTool === 'rest_worker'`. Call `rest_worker`, advance one night (12-point recovery branch) and retry: expect `code === 'OK'`, one `soilTests` record with `availableAt` 1–3 business days out.

**Negative regression.** Hire a `field` hand with `shiftHours = 8`, book 12 h of other work the same day, then `soil_test` with `workerId` requiring more hours than remain under the 1.5× cap: expect `OPERATOR_EXHAUSTED`, `data.enablingTool === 'set_worker_schedule'`, no ledger entry, no fatigue/pay change, no `soilTests` row. An untested-but-cash-rich field still books a test with no `workerId` as before.

---

## FW-02 — Medium — ramp/vague capacity throttle is consumed but not disclosed

**Evidence (source-verified).** `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState` computes `effectiveCrewHoursFactor = (effectiveWorkerCrew/employed) × clarityFactor` (lines 353–371), where `effectiveWorkerCrew` uses `1/onboardingHoursFactorForWorker` (the 1.25× ramp reciprocal, `src/farmbench/engine/labour-ramp.ts#onboardingHoursFactorForWorker`) and `clarityFactor = 1/(1 + vagueShare × (VAGUE_HOURS_MULTIPLIER−1))`. `phaseCapacity` consumes the factor at `capacity.ts:479`. But `src/farmbench/tools/registry/scheduler.ts#get_action_capacity` publishes `crewHours`, `availableCrewHours`, `schedulableCrew`, `choreHoursReserved`, etc. and **omits** `effectiveCrewHoursFactor` (the symbol appears only in `capacity.ts`). The agent sees a visibly short capacity (the prompt's "visibly short" gate passes) but not the cause, so a plan that ignores the ramp cannot be corrected from the readout.

**Impact.** Hidden state / material planning friction (Medium): the mechanic is real and charged, but the agent cannot attribute the shortfall to onboarding or vague instructions.

**Exact fix.** In `src/farmbench/tools/registry/scheduler.ts#get_action_capacity` result `data`, add:
```ts
rampCrewHoursFactor: 1 / (resources.effectiveCrewHoursFactor ?? 1) ... // or publish the components
effectiveCrewHoursFactor: resources.effectiveCrewHoursFactor ?? 1,
vagueClarityFactor: 1 / (1 + vagueShare * (VAGUE_HOURS_MULTIPLIER - 1)),
vagueInstructionShareToday: vagueShare,
```
Better: export a single `crewCapacityFactors(state)` helper from `src/farmbench/engine/scheduler/capacity.ts` returning `{ onboardingFactor, clarityFactor, effectiveCrewHoursFactor }` and have both `capacityResourcesForState` and the tool call it, so there is one authority.

**Positive regression.** Hire one `field` hand inside the 14-day ramp and call `get_action_capacity`: expect `effectiveCrewHoursFactor < 1`, `rampCrewHoursFactor ≈ 1.25`, and `crewHours` reduced accordingly. After skill ≥ 0.8 (ramp ended) or day 15, expect `effectiveCrewHoursFactor === 1`.

**Negative regression.** Post a vague `assign_task` instruction (vague per `scoreTaskInstruction`) and expect `vagueInstructionShareToday > 0` and `clarityFactor < 1` on the same day; with only specific instructions expect both neutral. Owner-only farm (no hands) expects all factors `1`.

---

## FW-03 — Medium — pending soil tests absent from the consolidated observation

**Evidence (source-verified).** `src/farmbench/engine/observe.ts#buildObservation` (and its `CrewReadinessObservation` / context builders at ~lines 1766–1861 and 4013+) contains no `soilTest`/`soilTests` reference at all (grep: no matches in that file). Pending/complete soil-test state is published only by `src/farmbench/tools/registry/observe.ts#get_soil_report` (~lines 945–1050), which exposes `status: 'pending'|'complete'`, `availableAt`, `ageDays`, `turnaroundBusinessDays`. The alert layer names `get_soil_report` only for compaction/water-stress reasons (`src/farmbench/engine/observe-alerts.ts:1620,2809,4601`), never for a newly filed pending test. So the main observation the agent reads every turn does not disclose the 1–3 day latency or the next enabling read; the agent must already know to call `get_soil_report`.

**Impact.** Material agent friction against the prompt's stage-9/11 requirement that the observation disclose pending soil-test results and the next enabling tool so the agent can plan around the latency (Medium).

**Exact fix.** In `src/farmbench/engine/observe.ts#buildObservationContext` (or `buildObservationTail`), add a bounded `pendingSoilTests` block derived from `state.fields[*].soilTests` filtered by `!soilTestResultAvailable(test, state.clock)` via `src/farmbench/engine/soil-test.ts#soilTestResultAvailable`, each row `{ fieldId, testId, sampledAt, availableAt, turnaroundBusinessDays, enablingTool: 'get_soil_report' }`, capped (e.g. 8 rows). Import the helper from `soil-test.ts` (the engine already imports many soil helpers). Mirror one row into `FieldObservation` for the requested field. Do not compute analyte values there — only availability metadata.

**Positive regression.** Call `soil_test` on field F-1, then `get_observation`/`runTick` on the same day: expect a `pendingSoilTests` row with `fieldId='F-1'`, `availableAt` 1–3 business days later and `enablingTool='get_soil_report'`. On the due day expect the row drops and `get_soil_report` returns `status:'complete'`.

**Negative regression.** A run with no tests publishes an empty/omitted `pendingSoilTests`; a matured test is never re-listed as pending; the block never leaks the modeled analytes before `availableAt`.

---

## FW-04 — Low — per-assignment result omits explicit ramp/vague multipliers

**Evidence (source-verified).** `src/farmbench/engine/task-assignments.ts#planChore` applies `VAGUE_HOURS_MULTIPLIER = 1.5` at line 1049 and `rampFactor = onboardingHoursFactorForWorker(...)` (1.25 while ramping) at line 1050, then returns `requestedHours`, `effectiveHours`, `onboarding`, `rampDaysRemaining`, `instructionQuality`, `vagueReasons` in `PlannedChore` (lines 1087–1118). It never emits `rampHoursMultiplier` or `vagueMultiplier`. This re-confirms the prior pack's FW-A1 (historical lead) at source level: the inefficiency is inferable from `effectiveHours/requestedHours` but not labeled.

**Impact.** Localized disclosure drift (Low): the agent must compute the multiplier itself to budget the ramp.

**Exact fix.** Extend `PlannedChore` (`src/farmbench/engine/task-assignments.ts:842+`) with `rampHoursMultiplier: rampFactor`, `vagueMultiplier: vague ? VAGUE_HOURS_MULTIPLIER : 1`, and `effectiveHoursFactor: rampFactor × (vague ? VAGUE_HOURS_MULTIPLIER : 1) × (attendance === 'late' ? 1 - LATE_ARRIVAL_HOURS_LOSS : 1)`. Populate them on every success branch including the `no_show` plan (factors 1, hours 0). Surface them in the `assign_task` tool's result data.

**Positive regression.** A ramping `field` hand assigned a vague chore returns `rampHoursMultiplier: 1.25`, `vagueMultiplier: 1.5`, and `effectiveHours === requestedHours × 1.5 × 1.25`.

**Negative regression.** A skilled post-ramp hand with a specific instruction returns all three factors `1`; a `no_show` plan returns `effectiveHours: 0` and neutral factors.

---

## FW-05 — Low — soil-test result is date-gated, not Night-resolved

**Evidence (source-verified).** `src/farmbench/engine/soil-test.ts#createSoilTestRecord` computes the seeded analytes (`measureComposite`, lines 391–415) at submission and stores `availableAt` (1–3 business days via `soilTestTurnaroundDays`/`addSoilTestBusinessDays`). `soilTestResultAvailable` (lines 441–449) is a pure date comparison, and no Night system mutates a `SoilTestRecord` to "resolve" it; `runNightDomainPasses` (`src/farmbench/engine/labor-system.ts#runNightDomainPasses`) has no soil-test step. The observable effect matches the prompt (no instant answer), but the literal "pending result resolved by the night pass" mechanic is absent.

**Impact.** Localized implementation/document drift (Low), not a functional blocker — the date gate cannot be bypassed by a caller and the pending state persists across the year boundary through `availableAt.yearIndex`.

**Exact fix.** Either (a) document the actual design in `lat.md/precision-agronomy.md` and the `soil_test` tool description as "lab-analytes precomputed from sampled soil, released by a persisted availability date", or (b) if a Night resolution step is required, add `advanceSoilTestResultsNight(state, clock)` to `runNightDomainPasses` that stamps `resultResolvedAt` once when `soilTestResultAvailable` first turns true, and have reads consume that stamp (keeping `availableAt` as the authority). Option (a) is preferred; do not fabricate a second result authority.

**Positive regression.** A test filed on day 10 with 2 business days turnaround reads `status:'pending'` before `availableAt` and `status:'complete'` on/after it; the analytes are identical across the boundary (same seed coordinate).

**Negative regression.** Calling `get_soil_report` before `availableAt` never returns analyte values; re-reading after the due day does not change them; no extra ledger posting occurs at the due day.

---

## Resolved since prior audit

Re-derived from current source; not re-reported as open.

| Prior item | Current status | Evidence |
|---|---|---|
| FW-A2 / prior caveat "soil-test latency not surfaced" | **Resolved** | `src/farmbench/tools/registry/field-work.ts#soil_test.invoke` result now includes `availableAt`, `turnaroundBusinessDays`, `resultAvailable` (lines 1350–1354); `src/farmbench/tools/registry/observe.ts#get_soil_report` publishes `status:'pending'|'complete'`, `availableAt`, `ageDays`, `turnaroundBusinessDays` (lines 980–1000). |
| FW-A3 "FW-01 not re-confirmed (historical)" | **Re-opened as FW-01 (High)** | Inverted enabling tool is present at `field-work.ts:1209–1211` in current source; see FW-01 above. |
| Per-role wage bands (`field` 1500–2600; machinery 1800–3200; livestock 1600–2800; logistics 1700–3000) | **Resolved / confirmed** | `src/farmbench/catalog/data/labour/labour.json`; `ROLE_WAGE_BAND` at `labour-management.ts:133–139`; `WAGE_OUT_OF_BAND` at `tools/registry/labor.ts:480–486`. |
| Overtime multiplier | **Resolved / confirmed** | `labour.json#owner_operator.overtime_multiplier = 1.5`; `updateWorkerDay` (`labor.ts:178–198`) and `planChore` (`task-assignments.ts:1066–1075`). |
| `orderHours = 0` at Night | **Resolved / confirmed** | `src/farmbench/engine/labor-system.ts:756–758`. |
| Named-lessor standing in NAV | **Resolved / confirmed (out of entity scope; carried from prompt note)** | Listed as fixed in prompt §"Current implementation notes"; not re-derived because it is not a field-worker dependency. |
| Supplier/buyer standing, certification gates | **Resolved / confirmed where field-relevant** | `CERT_EXAM_IDS`/`attemptCertification` (`workforce.ts:1032,1180`); spray cert gate at `task-assignments.ts:987–1005` and `scheduler/index.ts:328–355`. |
| `MAX_SPEND_AUTHORITY_CENTS` bounds delegated spend | **Resolved / confirmed for the delegated path** | `workforce.ts#setSpendLimit` caps a foreman's limit at 10,000,000¢ (`:891`); `withinSpendAuthority` (`:977–988`) is checked by `delegateWorkOrder` (`delegation.ts:862–868`). The owner is intentionally unbounded. |
| `regulatorStandingView` publishes standing on observation path | **Resolved / confirmed** | `reputation.ts#regulatorStandingView:492`, projected at `observe-views.ts:6055`. |

No Critical finding and no money-mint path was found. The loop is technically supported end to end; economic viability remains unverified because no runtime season was run.

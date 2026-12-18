# Findings and fixes — qualification / fatigue / daylight gate (re-run)

**Verdict: READY-WITH-GAPS.** The suspected advisory seam is **not** present: skill, specialty,
certification, authority, fatigue and the daylight `fieldHours` budget are enforced on the live
dispatch path and at booking, and the gate result is published through `get_observation`. Six
defects remain: **0 critical, 0 high, 2 medium, 4 low**.

Every finding below cites a file/symbol pair **and its live-caller chain**. No fixed-seed probe or
test was executed (operator constraint); runtime behavior was not re-probed.

---

## F1 [Medium] Owner continuation check drops the wellbeing test used by booking

- **Where:** `src/farmbench/engine/scheduler/index.ts#operatorQualifiedForOperation` owner branch
  (:282-283, `fatigue >= 90` only) and `src/farmbench/engine/scheduler/index.ts#runScheduler`
  active-order exhaustion (:853-855, `fatigue >= 90` only).
- **Divergent peer:** `src/farmbench/tools/registry-work-order-activation.ts#activateOperationWorkOrder`
  (:285-300) refuses an owner at `wellbeing.fatigue >= 90 || ownerWellbeingScore(...) < 30`.
- **Live-caller chain:** `engine/systems.ts#createStandardSystems:161` →
  `createSchedulerSystem:2282` → `runScheduler:2528` → active loop `:824-962` / queue loop
  `:1209-1402`; booking via `tools/registry/scheduler.ts#activate_work_order:388,442` →
  `activateOperationWorkOrder:285-301`.
- **Why broken:** `ownerWellbeingScore` (`engine/wellbeing-system.ts#wellbeingScore:112-118`) =
  `100 - 0.4*fatigue - 0.4*stress - 0.2*sleepDebt`. An owner with fatigue 80, stress 80,
  sleepDebt 40 scores 28 and is refused by a fresh booking yet is selected and allowed to continue
  an active order at dispatch. The "non-fatigued operator" guarantee is therefore not uniform.
- **Exact fix:** add one shared `ownerExhausted(state)` in `engine/wellbeing-system.ts` returning
  `(state.extendedSystems?.wellbeing?.fatigue ?? 0) >= 90 || ownerWellbeingScore(wellbeing) < 30`.
  Call it from `operatorQualifiedForOperation` (:283), `runScheduler` active loop (:853-855),
  `activateOperationWorkOrder` (:294), night `ownerUnavailable` (:2348) and
  `createSchedulerSystem` resume context (:2481).
- **Evidence:** source-verified.

## F2 [Medium] Resume decisions are fed a hard-coded `operatorAvailable: true`

- **Where:** `src/farmbench/engine/scheduler/index.ts#runScheduler` in-tick resume passes at
  `:1841` and `:1943`; `src/farmbench/tools/registry/scheduler.ts#resumeContextFor:1557`.
- **Live-caller chain:** `createSchedulerSystem:2282` → `runScheduler:2528` → resume passes
  `:1804-1844` and `:1902-1947`, both calling `carry-over.ts#autoResumeDecision:638`; the guard
  `NO_OPERATOR` at `carry-over.ts:735-741` is unreachable. `resumeContextFor:1545-1567` is consumed
  by `activate_work_order:407`, `resume_work_order:1388` and `get_work_order_resume:1225` in
  `tools/registry/scheduler.ts`. Correct pattern already exists at `createSchedulerSystem:2479-2481`.
- **Why broken:** a qualified `operatorId` is resolved just above each call (:1804-1808,
  :1902-1915), but the decision record claims an operator is available regardless. The functional
  gate survives via outer guards (:1809-1820, :1916-1922), but `autoResumeDecision`'s own
  `NO_OPERATOR` branch is dead on these paths and `get_work_order_resume` can report "allowed"
  when no qualified hand is free. The decision truth a 365-day run would show is wrong.
- **Exact fix:** replace `:1841` and `:1943` with `operatorId !== undefined` and add the owner
  clause from `:2481`; in `resumeContextFor` derive `operatorAvailable` from a qualified free
  candidate (or make the `resume_work_order`/`activate_work_order` callers pass it), so the
  read-only `get_work_order_resume` path is truthful too.
- **Evidence:** source-verified.

## F3 [Low] `operatorQualifiedForOperation` returns a bare boolean

- **Where:** `src/farmbench/engine/scheduler/index.ts#operatorQualifiedForOperation:275-280`
  (signature `: boolean`).
- **Live-caller chain:** activation `registry-work-order-activation.ts:461` re-derives the reason
  at `:463-487` to pick `SPECIALTY_REQUIRED` vs `INSUFFICIENT_SKILL`; dispatch uses the boolean at
  `scheduler/index.ts:1283,1296,1318,1358,1368,1807,1909,1919,2256`; observation publishes it at
  `observe-views.ts:2106`.
- **Why broken:** neither the agent nor the refusal payload learns which rule failed (skill vs
  specialty vs cert vs fatigue vs spend authority vs spray duty).
- **Exact fix:** return `{ ok: boolean; reason?: OperatorDisqualification }`; add `reason` to the
  `OPERATOR_EXHAUSTED`/`INSUFFICIENT_SKILL`/`SPECIALTY_REQUIRED` payloads and a
  `disqualifiers: string[]` field to `CrewReadinessObservation`
  (`engine/observe.ts:1767`) and `WorkOrderObservation` (`engine/observe.ts:1990`).
- **Evidence:** source-verified.

## F4 [Low] Two qualification authorities can drift

- **Where:** `src/farmbench/tools/registry-work-order-activation.ts#activateOperationWorkOrder`
  inline checks `:285-416` versus `operatorQualifiedForOperation`
  (`src/farmbench/engine/scheduler/index.ts:275-389`); the tool calls the shared helper only at
  `:461`.
- **Live-caller chain:** `tools/registry/scheduler.ts#activate_work_order:388,442` →
  `activateOperationWorkOrder:285-461` → shared helper.
- **Why broken:** fatigue/injury/specialty/cert/shift-cap rules are implemented twice. They agree
  today, but a future change to one path can silently desync booking from dispatch.
- **Exact fix:** delete the duplicated worker-side checks from activation and drive refusals from
  the structured reason of F3; retain only booking-specific checks there (owner wellbeing, owner
  hours, PPE, spray standing duty), which have no dispatch analogue.
- **Evidence:** source-verified.

## F5 [Low] `get_action_capacity` omits the daylight field-hour block

- **Where:** `src/farmbench/tools/registry/scheduler.ts#get_action_capacity:194`, returned `data`
  block `:268-334` — no `daylightHours`, `fieldHours`, `nightLights`, `bindingAllowed`.
- **Live-caller chain:** `capacity.ts#phaseCapacity:457-504` computes all four;
  `createSchedulerSystem:2306,2530` dispatches against `capacity.fieldHours`; the tool is registered
  via `schedulerToolEntries:190` spread into `tools/registry.ts:152` and called by the agent before
  binding. `get_observation` does publish `date.daylightHours` (`observe-alerts.ts:341`,
  `observe.ts:4336`) and `daylightLegal` (`observe-views.ts:2114`), so the rule is not hidden — the
  capacity tool simply misleads.
- **Why broken:** at Night without lights `crewHours` is positive while `fieldHours = 0`, so the
  natural planning call shows hours that cannot be bound.
- **Exact fix:** in `get_action_capacity` add `daylightHours: capacity.daylightHours`,
  `fieldHours: capacity.fieldHours`, `nightLights: resources.nightLights === true`, and
  `bindingAllowed: capacity.fieldHours > 0`, sourced from the `capacity` computed at
  `registry/scheduler.ts:213`.
- **Evidence:** source-verified.

## F6 [Low] Queue skips are silent

- **Where:** `src/farmbench/engine/scheduler/index.ts#runScheduler` queued loop `:1240-1402` —
  `continue` at `:1252` (field missing/untrafficable/infrastructure-blocked) and `:1261` (truck
  slots full) emit no notice; only capacity shortfall emits `CAPACITY_SHORTFALL` at `:1393-1400`.
- **Live-caller chain:** `work-orders.ts#selectNextQueuedOrder:1731` called at
  `scheduler/index.ts:1241`; the observation publishes `fairness` (`observe-views.ts:4834-4840`)
  but no skip reason.
- **Why broken:** the agent cannot see that its queued order was passed over or why; it must infer
  from status and `operatorQualified`.
- **Exact fix:** emit a once-per-order-per-day `WORK_ORDER_DISPATCH_SKIPPED` notice with a coded
  reason (`field_missing`, `field_not_trafficable`, `infrastructure_blocked`, `truck_slots_full`)
  and an `enablingTool` at `:1252` and `:1261`.
- **Evidence:** source-verified.

---

## Verified working (source-verified)

- `operatorQualifiedForOperation` (`scheduler/index.ts:275-389`) enforces employed/foreman/
  fatigue/injury/illness/shift-cap/spray-duty/skill/specialty/minSkill/spend-authority/cert/CDL
  with live callers at `:941,1283-1373,1807,1909,1919,2256` and at booking (`activation.ts:461`).
- Fatigue: hands refused/paused at `fatigue >= 90` on both paths (`labor.ts#workerAvailable:499`,
  `scheduler/index.ts:852-868`; `activation.ts:323-333`).
- Daylight: `fieldHours` (`capacity.ts:457-504,1085-1099`) gates queued bind (`scheduler/index.ts:1209`)
  and active progress (`:838-841,1093-1105`) with zero-progress branch; no Night work without lights.
- Queue selection: starvation-aware `selectNextQueuedOrder` (`work-orders.ts:1731-1753`) advances to
  the next order; ineligible orders remain queued and are retried later.
- Wiring: `createSchedulerSystem` (`scheduler/index.ts:2282-2711`) is a live TickSystem wired by
  `systems.ts:161`, dispatches against `capacity.fieldHours` (`:2530`) and settles only progressed
  orders (`:2538-2707`).
- Observation: `get_observation` (`tools/registry/observe.ts:316`) → `buildObservation`
  (`observe.ts:4013`) publishes `operatorQualified`, `operatorFatigue`, `daylightLegal`, `fairness`,
  `pausedReason`, `CrewReadinessObservation` and `date.daylightHours`.
- Named helpers are live: `evaluateWorkSafety`, `workerCommittedToSprayDuty`, `withinSpendAuthority`,
  `workerSkillFactor`, `nightLightsForState`, `fatigueCapacityMultiplier`, `capacitySlipRisk`,
  `ownerHoursAfterBinding`, `fatigueGainForHours`, `safetyInspectionDue` all have engine/tool callers
  (grep-verified).

## Resolved since prior audit

The prior report in this folder (dated 2026-12-16) is a historical lead only. Re-reading current
source shows **none of its six findings were fixed**; all persist with shifted line numbers:

| Prior id | Status now | Current location |
|---|---|---|
| F1 owner continuation weaker | **Still present** | `scheduler/index.ts:283, 853-855` vs `activation.ts:294` |
| F2 `operatorAvailable: true` | **Still present** (plus a third site) | `scheduler/index.ts:1841, 1943`; `registry/scheduler.ts:1557` |
| F3 bare boolean | **Still present** | `scheduler/index.ts:275-280` |
| F4 two authorities | **Still present** | `activation.ts:285-416` vs `scheduler/index.ts:275-389` (shared call at `activation.ts:461` partially mitigates) |
| F5 capacity daylight gap | **Still present, narrowed** — `get_observation.date.daylightHours` and per-order `daylightLegal` do surface daylight, so the gap is confined to `get_action_capacity` | `registry/scheduler.ts:268-334` |
| F6 silent skips | **Still present** | `scheduler/index.ts:1252, 1261` |

No new high/critical defect was found; the additional `operatorAvailable: true` site in
`resumeContextFor` and the narrowing of F5 are refinements, not new severity classes.

## Evidence labels

- **source-verified** — read in this checkout with file/symbol and live-caller chain.
- **committed-artifact** — `lat.md` docs and committed test files referenced as design intent;
  tests were not executed.
- **runtime-probed** — none; no tests, no fixed-seed dispatcher probe (operator constraint).
- **historical** — the prior report in this folder.

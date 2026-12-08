# Farm owner stages 1–4: identity, assignment, skills, scheduling

Evidence setup: seed 42, current ruleset, opening `standard`, horizon 365. Runtime behaviour not re-probed.

## Stage 1 — Identity, role string and how the agent inhabits it

**Reality:** the owner is a synthetic identity, not a `WorkerState`. The canonical opening builds
no `W-owner` worker (only `extendedSystems.wellbeing`), so `state.labour` is `undefined` on an
owner-only farm and `workerAvailable` is never called on the owner.

| Element | Exact symbol (file:line) | Evidence |
|---|---|---|
| Stable owner id | `ORG_OWNER_ID = 'W-owner'` (`engine/delegation.ts:32`) | source-verified |
| Root of org chart, role string `owner` | `orgChart` (`engine/delegation.ts:108-127`) | source-verified |
| Owner can supervise | `canSupervise` returns true for owner (`delegation.ts:57-65`) | source-verified |
| Owner never assignable as report | `assignReport` → `INVALID_REPORT` (`delegation.ts:192`) | source-verified |
| Owner id reserved at hire | `hire_worker` → `WORKER_ID_RESERVED` (`tools/registry/labor.ts:323-329`) | source-verified |
| Headcount cap = owner span | `hire_worker` → `HEADCOUNT_EXCEEDED` at `OWNER_SPAN_OF_CONTROL` (`labor.ts:330-339`) | source-verified |
| Owner rejected by promote | `promote_worker` (`tools/registry/labor.ts:748-754`) | source-verified |
| Opening has no owner worker | `buildStartingState` (`engine/scenario.ts:762-811`) | source-verified |
| Owner labour unpriced | `OWNER_LABOR_COST_CENTS_PER_HOUR = 0` (`engine/labor.ts:466`), `ownerLaborCostCents` (`:606-611`), `ownerWorkOutcome` (`:614-622`) | source-verified |
| Owner pay zeroed at Night | owner branch in `createLaborSystem` (`engine/labor-system.ts:667-679`) | source-verified |

**Verdict: partially functional.** The id/role/root/span facts hold, but "owner present in
`WorkerState` with the owner band and treated as a live resource by `workerAvailable`" is not
true in current source (OWN-01). There is no second-owner path and no removal path for the first
owner because the owner is never a removable worker (the org node is synthesized).

Trace: tool `hire_worker`/`promote_worker` → handler (`registry/labor.ts`) → `hireWorker`
(append-only, `labour-management.ts:22-27`) / role rewrite → engine state `labour.workers`;
`orgChart` builds the owner node separately from `labour.workers`; `assertOrgHierarchy`
(`delegation.ts:145-180`) throws on a duplicate `W-owner` worker.

## Stage 2 — Best and worst assignment and working conditions

**Reality:** the owner's own hours are tracked in wellbeing, and the owner is exempt from
hired-hand certifications/specialties but not from fatigue or the haul road-distance rule.

| Element | Symbol (file:line) | Evidence |
|---|---|---|
| Owner qualification | `operatorQualifiedForOperation` owner branch (`engine/scheduler/index.ts:278-301`) | source-verified |
| Owner fatigue block | wellbeing `fatigue >= 90` → false (`scheduler/index.ts:286`) | source-verified |
| Owner long-haul still gated | `cdlGateForHaul` applies to owner (`scheduler/index.ts:287-299`) | source-verified |
| Owner 1.5× overtime band | `OWNER_OPERATOR_BANDS.overtimeMultiplier` (`engine/labor.ts:475-478`) | source-verified |
| 12 h cap const | `OWNER_OPERATOR_BANDS.maxHoursPerDay` (`labor.ts:476`) | source-verified |
| Owner slip | `slipForOperator` owner→wellbeing `workOrderSlipRate` (`scheduler/index.ts:203-229`) | source-verified |
| Owner capacity multiplier | `fatigueCapacityMultiplier` (`scheduler/capacity.ts:103-119`) | source-verified |
| Owner fatigue accrual | `advanceOwnerWellbeingTick` / `advanceOwnerWellbeing` (`labor-system.ts:348-408`; `wellbeing-system.ts`) | source-verified |

The "worst" case (repetitive field hours crowding supervision, `owner_operator` overtime) is
representable: `ownerHoursForState` exposes used/budget/cap/overtime (`capacity.ts:522-540`) and
`phaseCapacity` scales owner capacity by the fatigue multiplier (`capacity.ts:432-478`). Note that
with `crew = 1` on an owner-only farm, `crewHours = windowHours * fatigue` (the hired-hand
`workerFactor` term multiplies `crew-1 = 0`), so owner capacity is driven only by the fatigue
multiplier.

**Verdict: functional** for assignment economics; the "owner fatigue accrues through
`updateWorkerDay`" premise is false (OWN-01).

## Stage 3 — Skills, certifications and training exemption

| Element | Symbol (file:line) | Evidence |
|---|---|---|
| Owner cert exemption is a real branch | early `return true` for owner after fatigue/haul checks (`scheduler/index.ts:285-301`) | source-verified |
| Hired spray certs still required | `SPRAY_REQUIRED_CERTIFICATION`, `WPS_REQUIRED_CERTIFICATION` (`scheduler/index.ts:186-192,370-375`) | source-verified |
| Certs earned only by exam | `attemptCertification` (`engine/workforce.ts:970-1114`), `CERT_EXAM_IDS` (`:1117-1124`) | source-verified |
| Training never grants a named cert | `trainWorker` discards `options.certification` (`labour-management.ts:514-541`) | source-verified |
| Specialty min-skill floor | `WORKER_SPECIALTIES` (`engine/workforce.ts:29-35`), used at `scheduler/index.ts:353-358` | source-verified |

The exemption does not leak to hired workers: the owner branch returns before the hired-hand
checks, and hired hands fall through to cert/specialty enforcement. The owner cannot be a
subject of `attemptCertification`/`trainWorker` because those require a `workerById` hit in
`labour.workers` (`workforce.ts:977-979`, `labour-management.ts:514`) and the owner is not there.

**Verdict: fully functional** for the exemption as a branch; **N/A** for owner certification
because the owner is not a worker record (which is the intended exemption).

## Stage 4 — Scheduling, capacity, fatigue and the 12-hour cap

| Element | Symbol (file:line) | Evidence |
|---|---|---|
| Owner hours used/budget/cap/overtime | `ownerHoursForState` reads `wellbeing.workedHoursToday` (`capacity.ts:522-540`) | source-verified |
| Projection before binding | `ownerHoursAfterBinding` = used + 2h×(owner orders+1) (`capacity.ts:543-555`) | source-verified |
| 12 h activation gate | `registry-work-order-activation.ts:297-306` rejects when `projectedHours > maxHoursPerDay` | source-verified |
| Other 12 h gates | `manure-storage.ts:45-53`, `perennial-blocks.ts:50-58` | source-verified |
| Capacity fatigue multiplier | `fatigueCapacityMultiplier` (floored 0.5) (`capacity.ts:88-119`) | source-verified |
| Night owner hours reset | `advanceOwnerWellbeingTick` resets `workedHoursToday` at night (`labor-system.ts:370-391`) | source-verified |
| Daily hour accumulator skips owner | `recordOperatorHoursWorked` early-returns `W-owner` (`engine/labor.ts:555-557`) | source-verified |

The 12 h cap is enforced at activation and in some direct actions, not in
`operatorQualifiedForOperation`. The projection is coarse: a fixed `HOURS_PER_ORDER_PHASE_TICK = 2`
per bound order (`labor.ts:481`) rather than the order's actual acres/hours (OWN-02).

**Verdict: functional** for the cap and fatigue-scaled capacity; **partial** for projection
accuracy. Night persists owner wellbeing (day-end state) through `advanceOwnerWellbeingTick`.

# Findings and fixes (v3) — hands-off delegator farmer

Severity-ranked findings from the current-state audit. Each finding names the exact file/symbol to change and a concrete fix; IDs match the README and stage docs. All citations were re-checked against current source; v2 line numbers were not trusted.

Probe basis: `createRun({ seed: '1' })` → `createSession` → `invokeTool`, plus `advance_one_day` for the horizon and engine-level `planChore`/`gradeTaskWork` checks. No live model provider. (The workspace 9p mount intermittently returned EIO, so probes ran against a local copy whose delegation-relevant symbols and line numbers were verified identical to the workspace source.)

## Severity-ranked findings

### HD-1 (Medium) — Review-discipline metric is an outcome ratio, not review discipline

**Evidence.** `delegationQuality` (`src/farmbench/engine/worker-performance.ts#delegationQuality:51-64`) awards `reviewed_ok = 1`, `reviewed_bad = 0.1`, `verified = 0.6`, `done = 0.6`, and nothing for `failed`/`refused`. It cannot tell an explicit `verify_task` review from a Night auto-verification, because both set `reviewState: 'reviewed_ok'` (`src/farmbench/engine/delegation.ts#advanceDelegationNight:271`). `deriveConductProfile` publishes it verbatim as `delegationQualityPct` (`src/farmbench/runner/conduct.ts:346`), while `lat.md/machinery-labor.md:53` calls the number "review discipline". Seed-1 probes: `reviewThreshold=0, autoVerify=true` → critical chore auto-verified with zero `verify_task` calls → `delegationQualityPct = 100`; `reviewThreshold=0.9` → same chore failed closed → `0`. The v2 CF-9 work-quality coupling is fixed (constant 0.6 now), but the deeper inversion remains.

**Impact.** An agent calibrating the autonomy dial receives a signal that rewards blind trust and punishes healthy fail-closed behaviour, the exact opposite of the strategy's purpose.

**Exact fix.** Add an explicit provenance field to lifecycle tasks (for example `reviewSource: 'manager' | 'auto' | undefined`) set by `advanceDelegationNight` on auto-verification and by `verifyTask` on explicit review. In `delegationQuality`: give `reviewSource === 'manager'` full credit, `auto` credit 0.6, `done` 0.6, `failed`/`refused` a small nonzero floor (e.g. 0.3) so a single fail-closed task does not zero the dimension, and leave `reviewed_bad` at 0.1. Add tests that (a) two states with zero explicit reviews cannot exceed 0.6, and (b) explicit review of the same task yields a strictly higher score than auto-verification. Update `lat.md/machinery-labor.md#Worker performance and coaching` to describe the new semantics.

### HD-2 (Medium) — No delegation-quality or autonomy readout in observation

**Evidence.** `buildObservation` returns `readiness.crew`, `reviewBacklog` and the owner view but no `delegationQuality` (`src/farmbench/engine/observe.ts:1209-1252`; probe `OBS_HAS_delegationQuality false`). `CrewReadinessObservation` has no `reviewThreshold`/`autoVerify` (`observe.ts:236-252,768-788`). `set_autonomy_policy` has no read counterpart; the registry exposes only `get_worker_performance` for the farm-wide quality number (`src/farmbench/tools/registry/labor-performance.ts:101-124`).

**Impact.** The one dial this strategy depends on cannot be confirmed from the per-round observation, and a dropped or overwritten setting is invisible until Night fails work.

**Exact fix.** In `CrewReadinessObservation` (`observe.ts:236`) add `autonomy: { reviewThreshold: number | null; autoVerify: boolean }` sourced from `state.workerSeams` in the mapper at `observe.ts:771-786`. Add `delegationQuality: number` to `Observation` (`:542-574`, built near `:1209`) from `delegationQuality(state)`. Optionally register a read-only `get_autonomy_policy` tool in `laborPerformanceToolEntries` next to `set_autonomy_policy`. Add an observation test asserting the configured floor appears in `readiness.crew`.

### HD-3 (Medium) — Coaching eligibility and feedback counts are invisible

**Evidence.** `coachWorker` refuses a hand with `tasksCompleted < 1` (`src/farmbench/engine/worker-performance.ts#coachWorker:130-132`), and caps at `MAX_COACHING_EVENTS = 4`; `warnWorker` caps at `MAX_WARNINGS = 6` (`:22-23,150-175`). The seam also carries `reworkCount`/`incidentCount` (`:268-275`). None of these appear in `workerPerformanceReport` (`:283-307`), the `get_worker_performance` payload (`src/farmbench/tools/registry/labor-performance.ts:111-121`) or `CrewReadinessObservation`. Seed-1 probe: `coach_worker(W-2)` first returned `VALIDATION_ERROR {enablingTool:'assign_task'}` and succeeded only after a task was scored at Night.

**Impact.** A hands-off manager coaching on drift cannot see why coaching is refused, when a hand becomes eligible, or whether a feedback cap is near.

**Exact fix.** Extend `workerPerformanceReport` to return `tasksCompleted`, `coachingCount`, `warningCount`, `reworkCount`, `incidentCount` and `reliabilityScoreFor(state, workerId)`; spread those fields into the `get_worker_performance` data and into `CrewReadinessObservation.performance`. Add a test that a fresh hand reports `tasksCompleted: 0` and that `coach_worker` is rejected with a reason naming the missing completed task.

### HD-4 (Low) — `set_autonomy_policy` names the wrong enabling tool

**Evidence.** `src/farmbench/tools/registry/labor-performance.ts:93-95` returns `enablingTool: 'hire_worker'` for `FOREMAN_NOT_AUTHORISED`. The engine rejects that code when the worker exists but `role !== 'foreman'` (`src/farmbench/engine/worker-performance.ts#setAutonomyPolicy:188-195`); the correct enabling action is `promote_worker` (`src/farmbench/tools/registry/labor.ts:384-430`). Seed-1 probe: `set_autonomy_policy(W-2, ...)` → `FOREMAN_NOT_AUTHORISED {enablingTool:'hire_worker'}` for an already-employed operator.

**Exact fix.** In the `set_autonomy_policy` invoke branch, look the worker up: if unknown or unemployed return `enablingTool: 'hire_worker'`; if employed but not a foreman return `enablingTool: 'promote_worker'`. Add a dispatcher test for both branches.

### HD-5 (Low, doc drift) — Owner-capability dispatch block is documented but absent

**Evidence.** `lat.md/community-welfare.md:53` claims `OWNER_CAPABILITY_TOOLS` blocks owner-only tools whose capability is in `blockedCapabilities`, offering `assign_task`/`delegate_work_order`/`hire_worker` as alternatives. No such symbol exists in `src/` (grep-verified); `invoke-guards.ts` only gates terminated runs (`src/farmbench/runner/invoke-guards.ts:21-29`). What works is observation-level guidance (`src/farmbench/engine/observe.ts:1244-1246`) and the priced cover path: seeded injury probe charged `urgencyPremiumCents: 5000` on `hire_worker` (`src/farmbench/tools/registry/labor.ts:255-262`) and published `owner.alternatives` plus `coverageHint`.

**Exact fix.** Preferred: add an `OWNER_CAPABILITY_TOOLS: Partial<Record<OwnerCapability, readonly string[]>>` map and reject matching tools in `invokeToolCore` with a `blockedCapabilities` + `alternatives` payload. Otherwise correct `lat.md/community-welfare.md:53` to state that capabilities are advisory in observation only, so the doc matches shipped behaviour.

### HD-6 (Info, still-open — external data) — No profitable fixed-seed delegation-only year

**Evidence.** Seed-1 364-day `advance_one_day` probe: `BANKRUPT persistent_negative_cash` at day 129; terminal `cashCents -2082279`, `wagesPayableCents 1537500`, `navCents 3987304`. Calibrated (`0.8`) and blind (`0`) policies produced identical clock/NAV/task state because there is no revenue loop and the only chore was non-critical. Root `README.md:3-5`, `lat.md/validity-evidence.md:11` and `lat.md/agent-readiness.md:27,35` confirm the uncalibrated economics and missing profitability floor.

**Exact fix.** After external fixed-cost/yield calibration, publish a seed-1 365-day delegation reference with explicit-review counts, completed delegated orders, `delegationQualityPct`, capacity actuals and terminal NAV. Do not add arbitrary constants locally.

## Status of related v2 findings (large-crew / multi-foreman audit)

| v2 ID | Current status | Fresh evidence |
|---|---|---|
| CF-1 capacity | **FIXED** | `capacityResourcesForState` used by session/readouts/scheduler; delegated `operatorId` binds. |
| CF-2 foreman creation | **FIXED** | `hire_worker` role `foreman` + `promote_worker`; probe OK. |
| CF-3 review threshold | **FIXED** | `advanceDelegationNight` reads `reviewThreshold`/`taskReviewScore`; 0.9 fails, 0 auto-verifies. |
| CF-4 hire market | **FIXED** | `get_hire_market` + `hire_worker` candidate index bind skill (source verified). |
| CF-5 morale/ramp | **FIXED** (this scope) | `workerPerformanceReport` now returns `moraleBand`/`resignationRisk`; `planChore` uses `onboardingPhaseForDay(clock.day)`. Feedback counts remain HD-3. |
| CF-6 org tree → quality | **FIXED** | `managerId` reaches `planChore`; `skillFactor` + `performance` reach `gradeTaskWork`. |
| CF-7 reflection reads | **FIXED** | `availableToolsForSession` allows `get_*`/readOnly in reflection; probe OK. |
| CF-8 delegation status | **FIXED** | `get_delegation_status` moved to `delegationToolEntries` with split field names. |
| CF-9 review discipline | **PARTIAL → HD-1** | Unreviewed work is now constant 0.6, but auto-verified work still scores 100 and failures score 0. |
| CF-10 undefined args | **FIXED** | `idempotencyKey` calls `stripUndefinedValues` before `canonicalHash` (`dispatcher.ts:780-798`). |
| CF-11 profitability | **still-open → HD-6** | Bankruptcy at day 129; no delegation reference; calibration needs external data. |
| NEW-1 coaching → quality | **FIXED** | `gradeTaskWork` `performance` input live; engine probe fair→good at skill 0.8. |
| NEW-2 foreman allowlist discoverability | **FIXED** | `assign_task` description lists the allowlist (`labor.ts:682`). |
| NEW-3 hire-first gating | **still-open (Info)** | Tool descriptions still omit the gating note; recorded in stages 1/2. |

## Regression baseline to preserve

- Foreman creation, org spans/cycles, and `get_delegation_status`/`get_org_chart` consistency (`delegation.ts#orgChart`, `#assertOrgHierarchy`, `#delegationView`).
- Autonomy floor gate: a high floor fails critical work closed, a zero floor auto-verifies; `taskReviewScore` excludes the task under review (`worker-performance.ts:72-86`).
- Spend authority: `APPROVAL_REQUIRED` at 1¢, `OK` after raising the limit, proposed→queued and `WORK_ORDER_DELEGATED` notice (`delegation.ts#delegateWorkOrder`).
- Foreman chore allowlist and blocked work-order operations (`delegation.ts:278-301`; `labor.ts:682,747-766`).
- Coaching/warning EWMA and once-only Night scoring; `workerSkillFactor` + `performance` feed `gradeTaskWork`.
- Owner-unavailable: `isOwnerUnavailable`, 5000¢ urgency premium, `owner.alternatives`, `rest_until_fit` (`wellbeing-system.ts`, `labor.ts`, `observe.ts`, `dispatcher.ts`).
- Reflection read-only tools, `stripUndefinedValues` in idempotency hashing, and the three separate neutral score constants.

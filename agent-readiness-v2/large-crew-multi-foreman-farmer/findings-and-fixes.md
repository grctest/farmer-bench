# Findings and fixes (v2) — large crew / multiple foremen

Severity-ranked findings from the current-state audit. Each finding names the exact file/symbol to change and a concrete fix. IDs match the stage docs and the README index. For every v1 finding, the current status and fresh evidence are stated explicitly. All line citations were re-checked against current source; v1 line numbers were not trusted.

Probe basis: `createRun({ seed: '1' })`, `createSession`, `invokeTool`, three interactive phases + `end_day` per day. No live model provider.

## Status summary of v1 findings

| v1 ID | v2 status | One-line evidence |
|---|---|---|
| CF-1 | **FIXED** | `capacityResourcesForState` used by session, readout and scheduler; probe crew 5 → 4 schedulable. |
| CF-2 | **FIXED** | `promote_worker` tool + `foreman` in `hire_worker` description/`validRoles`; probe promoted W-3. |
| CF-3 | **FIXED** | `advanceDelegationNight` reads `reviewThreshold` via `taskReviewScore`; 0.9 floor failed a critical task at Night. |
| CF-4 | **FIXED** | `get_hire_market` + `hire_worker` candidate index bind skill; probe index 0 → 0.95, index 1 → 0.62. |
| CF-5 | still-open (partial) | Morale observed, but `resignationRisk`/`moraleBand` unwired; onboarding phase still `'field'`. |
| CF-6 | **FIXED** | `planChore` takes `managerId`; `assign_task` resolves standing foreman into work grading. (Coaching→quality nuance remains thin — NEW-1.) |
| CF-7 | still-open (partial) | `managerId`/morale/`reviewBacklog` now observed; reflection still blocks `get_*` reads. |
| CF-8 | still-open | `get_delegation_status` still in `advanced-systems.ts`, mixes two seams. |
| CF-9 | still-open | `delegationQuality` still scores unreviewed work by `workQuality`. |
| CF-10 | still-open | Stale payroll due markers on full payment; `undefined` arg still crashes hashing. |
| CF-11 | still-open | No profitable crew reference; whole-farm economics uncalibrated. |

---

## FIXED since v1 (verified, with current evidence)

### CF-1 — Hired hands now increase schedulable capacity (High, FIXED)

**v1 claim:** scheduler used static `resources.crew = 2` while `get_action_capacity` advertised the larger crew.

**Current evidence:** `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState` (`:49-69`) returns `crew: Math.max(base.crew, 1 + employed)` and machine slots from the serviceable fleet. It is used as the `createSession` default (`src/farmbench/runner/dispatcher.ts:282-289`), by `get_action_capacity` (`src/farmbench/tools/registry/scheduler.ts:106-108,167`), and inside `runScheduler`, whose `effectiveResources` feed every slot count (`src/farmbench/engine/scheduler/index.ts:260,322-328,489-493,547-551`). The docs were updated (`lat.md/scheduler.md#Crew capacity caveat`). Seed-1 probe: before hires `{crew:2, schedulableCrew:1}`; after four hires `{crew:5, schedulableCrew:4}`. Regression: `tests/unit/runner/wave-b-capacity-workorders.test.ts`.

**Residual fix (none required):** keep all capacity readers on `capacityResourcesForState`; do not reintroduce a raw `DEFAULT_CAPACITY_RESOURCES` fallback in a readout.

### CF-2 — Foremen are now discoverable (High, FIXED)

**v1 claim:** no way to create a foreman; role undocumented.

**Current evidence:** `src/farmbench/tools/registry/labor.ts:380-430` registers `promote_worker` (sets `worker.role = 'foreman'`, returns `canSupervise` and `enablingTool: 'assign_report'`). `hire_worker`'s description now lists `foreman` (`:71-75`) and `validRoles` includes it (`:79-91`). `canSupervise` still gates on the role (`src/farmbench/engine/delegation.ts:46-54`). Seed-1 probe: `promote_worker(W-3)` → OK, `assign_report(W-3 → W-1)` → OK. Regression: `tests/unit/tools/wave-c-crew.test.ts:30`.

### CF-3 — `reviewThreshold` is now read (High, FIXED)

**v1 claim:** written but never read; every critical task auto-verified.

**Current evidence:** `src/farmbench/engine/delegation.ts#advanceDelegationNight:257-263` reads `managerSeam?.reviewThreshold` and requires `taskReviewScore(seeded, task) >= reviewFloor` before `autoVerified`; `src/farmbench/engine/worker-performance.ts#taskReviewScore:78-92` returns `min(delegationQuality(prior tasks), performanceScore(worker))`. Seed-1 probe with `reviewThreshold: 0.9, autoVerify: true` drove a critical `ditch_mowing` chore to `status: 'failed'` at Night. Regression: `tests/unit/tools/wave-c-crew.test.ts:93`.

### CF-4 — Hire-market depth now binds (High, FIXED)

**v1 claim:** `hireMarketPoolSize`/`hireMarketCandidate` were dead code, only re-exported.

**Current evidence:** `get_hire_market` tool at `src/farmbench/tools/registry/labor.ts:436-480`; `hire_worker` imports and calls `hireMarketPoolSize` (`:113`) and `hireMarketCandidate` (`:125`) and uses `marketCandidate.skill` when no explicit skill is given (`:131-134`). Engine functions at `src/farmbench/engine/labour-management.ts:551,556,654`; cost at `:614`. Seed-1 probe: pool 12; `index:0` → skill 0.95, `index:1` → 0.62. Regression: `tests/unit/tools/wave-c-crew.test.ts:144`.

### CF-6 — Org tree now reaches work quality (Medium, FIXED)

**v1 claim:** `managerId` recorded on the ticket but `planChore` never saw it.

**Current evidence:** `planChore` accepts `managerId` and includes `input.managerId !== undefined` in its `supervised` computation (`src/farmbench/engine/task-assignments.ts:559-569,689-693`), feeding `gradeTaskWork` (`:710-715`). `assign_task` resolves a standing foreman from the worker seam even when the caller names the owner (`src/farmbench/tools/registry/labor.ts:700-714`). Result data now includes `marketSkill`/`managerId`. The separate "coaching feeds settlement" nuance is only partly addressed (see NEW-1).

### CF-7 (observation half) — Crew hierarchy, morale and review backlog now observed (Medium, FIXED)

**Current evidence:** `CrewReadinessObservation` carries `managerId` and `morale` (`src/farmbench/engine/observe.ts:167-178,545-562`); `buildObservation` emits a `crew:review_backlog` alert (`:667-677`) and a `reviewBacklog` readout with `criticalUnreviewed`/`taskIds` (`:874-881`). Regression: `tests/unit/tools/wave-c-crew.test.ts:208`. The reflection-read half remains open (see CF-7 below).

### Cross-cutting — duplicate notices in labor fixed (bonus verification)

`uniqueNoticeId` (`src/farmbench/core/ids.ts`) is applied at every labor notice builder (`src/farmbench/tools/registry/labor.ts:1256`; `src/farmbench/engine/labor-system.ts:337,395,425,520,937`), closing the Tier-0 duplicate-notice invariant crash described in `agent-readiness/implementation-status.md:73-76`.

---

## STILL OPEN

### CF-7 (Medium) — Read-only tools blocked during reflection

**Evidence:** `availableToolsForSession` filters reflection to `memory`/`end_day`/`reflect` (`src/farmbench/runner/dispatcher.ts:388-397`); the night-phase guard at `:821-845` allows `get_*`/`readOnly` but is overridden by the reflection filter at the availability check (`:902-905`). Seed-1 probe: after entering reflection, `get_org_chart` and `get_task_queue` both returned `PHASE_NOT_ALLOWED`.

**Impact:** a manager that falls behind on review is alerted but cannot inspect or act until the next interactive phase; the task-review feedback loop is broken between days.

**Exact fix:** in `availableToolsForSession` (`dispatcher.ts:388-397`), extend the reflection filter to
`(tool) => tool.domain === 'memory' || tool.readOnly === true || tool.name.startsWith('get_') || tool.name === 'end_day' || tool.name === 'reflect'`.
Keep `verify_task` and other mutations phase-gated (the `:821-845` guard already blocks them at Night). Add a dispatcher test asserting `get_org_chart` succeeds and `assign_report` stays `PHASE_NOT_ALLOWED` during reflection.

### CF-8 (Medium) — `get_delegation_status` mislocated and mixes seams

**Evidence:** registered in `advancedSystemsToolEntries` at `src/farmbench/tools/registry/advanced-systems.ts:105-144` with `domain: 'delegation'`; payload combines `state.delegation.records` (`:118`) with `delegationView`'s `supervisors`/`tasks` (`:123-144`). Both status tools do correctly share `delegationView` (the v1 docs-claim), so this is discoverability/cohesion, not correctness. Seed-1 probe: `{"records":[],"supervisors":["W-owner","W-1","W-2"],"tasks":[]}`.

**Exact fix:** move the `delegationTool` entry into `src/farmbench/tools/registry/delegation.ts#delegationToolEntries` (or add a `labor`-domain alias) and rename payload fields to `runnerDelegationRecords`, `orgSupervisors`, `lifecycleTasks`. Update `lat.md/tool-catalog.md#Machinery and labor` accordingly.

### CF-9 (Medium) — `delegationQuality` still reflects work quality

**Evidence:** unreviewed `done` tasks earn 1 / 0.7 / 0.4 by `workQuality` in `src/farmbench/engine/worker-performance.ts:60-67`; `workQuality` comes from `gradeTaskWork` (`src/farmbench/engine/task-assignments.ts:420-429,710-715`); `deriveConductProfile` publishes it as `delegationQualityPct` (`src/farmbench/runner/conduct.ts:346`).

**Impact:** the conduct dimension the docs call "review discipline" moves with skill and supervision even when the manager reviews nothing; conceptually entangled with `performanceScore`.

**Exact fix:** in `delegationQuality` (`worker-performance.ts:56-68`), replace the `done`-task `workQuality` tiering with a constant `points += 0.6`. If quality reporting is wanted, add a `workQualityPct` field in `deriveConductProfile` sourced from a separate helper. Add a test that two states differing only in task `workQuality` produce equal `delegationQuality`.

### CF-10 (Medium) — two robustness traps

**(a) Stale payroll due markers.** `pay_payroll` preserves `payrollDueDay`/`payrollDueYearIndex`/`payrollOverdueDays` only when `remaining > 0` and writes none when `remaining === 0` (`src/farmbench/tools/registry/labor-payroll.ts:104-133`); Night resets them only on a later tick where `wagesPayable === 0` (`src/farmbench/engine/labor-system.ts:842-860`). Same-day pay-then-accrue inherits an overdue counter.
**Fix:** on `remaining === 0`, set `payrollDueDay: undefined`, `payrollDueYearIndex: undefined`, `payrollOverdueDays: 0` in the `labour` patch (`labor-payroll.ts:110-125`). Add a same-day pay-then-accrue regression test.

**(b) `undefined` args crash idempotency hashing.** `idempotencyKey` passes raw `args` to `canonicalHash` (`src/farmbench/runner/dispatcher.ts:635-652`); `canonicalHash` throws on `undefined` (`src/farmbench/core/canonical.ts:89-92`). Seed-1 probe: `invokeTool(session, 'get_worker_performance', { workerId: undefined })` threw `Canonical JSON does not allow values of type undefined` instead of returning `VALIDATION_ERROR`.
**Fix:** strip `undefined` values recursively in `normalizeToolArgKeys` (`src/farmbench/tools/registry-types.ts#normalizeToolArgKeys`) or immediately before `canonicalHash` in `idempotencyKey`. Add a dispatcher test that such a call returns `VALIDATION_ERROR`.

### CF-5 (Medium) — Resignation/morale helpers unwired; onboarding phase hardcoded

**Evidence:** `resignationRisk` (`src/farmbench/engine/labour-management.ts:40`) and `moraleBand` (`:121`) have no engine callers (only `src/farmbench/public/engine.ts:764`, `engine-operations.ts:93`). The quit roll uses fixed `QUIT_MORALE_FLOOR = 15` / `QUIT_PROBABILITY = 0.05` (`src/farmbench/engine/labor-system.ts:71-73,722-734`). `onboardingRampDays(input.worker, 'field')` is hardcoded (`src/farmbench/engine/task-assignments.ts:671`). Morale itself is now observed (`src/farmbench/engine/observe.ts:178,562`) and `moraleBand` is published in `lat.md/machinery-labor.md:29`, so this is partial, not total.
**Exact fix:** in the Night quit roll (`labor-system.ts:722-734`), compute `const risk = resignationRisk(worker.fatigue, payrollOverdueDays > 0)` and use `draw < risk` combined with the morale-floor check; add `moraleBand(morale)` to `workerPerformanceReport` (`worker-performance.ts:288-299`) and `readiness.crew`; pass `state.clock.seasonPhase` (or the calendar-derived phase) into `planChore` in place of `'field'`. Add a test that late pay raises the quit draw.

### CF-11 (Info) — No profitable fixed-seed crew result

**Evidence:** `README.md:3-5`; `lat.md/validity-evidence.md:11`; `docs/reference/scripted-year-baseline.json` unprofitable on all three seeds after the machinery-NAV fix; `agent-readiness/implementation-status.md:180-183` confirms no profitability floor and that fixed-cost/yield calibration needs external data. No `crew-multi-foreman` reference exists.
**Exact fix:** after economics calibration, add a seed-1, 365-day crew reference result with delegated-order completion counts, `delegationQualityPct`, `get_action_capacity` actuals and terminal NAV; publish it as evidence, not a profitability claim, until a defensible floor exists. This is a benchmark gap, not a crew-management defect.

---

## NEW findings (not in v1)

### NEW-1 (Medium) — Coaching barely changes chore work quality

`workerSkillFactor` reads `performanceScore` only for skill-sensitive care settlement (`src/farmbench/engine/workforce.ts:511-522`), but `gradeTaskWork` inside `planChore` uses raw `worker.skill` and seam reliability (`src/farmbench/engine/task-assignments.ts:710-715`). A coached foreman-led hand moves `performanceScore` yet earns the same chore `workQuality`. **Fix:** pass `workerSkillFactor(state, worker.id)` scaled into the `skill` argument of `gradeTaskWork` in `planChore` (`:710-715`), or add a `performance` input to `gradeTaskWork`. Add a test that a coached hand outranks an identical uncoached hand on work quality.

### NEW-2 (Info) — Foreman chore allowlist blocks most critical chores

`FOREMAN_TASK_ALLOWLIST` (`src/farmbench/engine/delegation.ts:278-293`) excludes most `critical: true` chores (`night_check`, `lambing_watch`, `scouting_transect`, `spray_guard`, `harvest_support`; `src/farmbench/engine/task-assignments.ts:40-127`). A seed-1 probe assigning `scouting_transect` under a foreman returned `FOREMAN_NOT_AUTHORISED`; only allowlisted chores such as `ditch_mowing` (critical but allowlisted) can be re-delegated. This matches `lat.md/scheduler.md:55` but is not stated in the `assign_task` description, so an agent may waste rounds discovering it. **Fix:** list the allowlist codes in the `assign_task` description (or add a `foremanCanAssign` preflight read tool).

### NEW-3 (Info) — Delegation tools are state-gated until first hire

`availableToolsForState` hides `assign_report`, `delegate_work_order` and `verify_task` until an employed worker exists. Seed-1 probe: all three MISSING pre-hire, PRESENT post-hire. This is the documented design (`lat.md/scheduler.md:53`), and the observation's `crewHint` points at `hire_worker` (`lat.md/machinery-labor.md:23`), so it is not a block — but a text-only agent that introspects tools before hiring will not see the crew-management surface. **Fix:** mention the hire-first gating in the `get_org_chart`/`get_task_queue` tool descriptions and the prompt cheat-sheet.

---

## Regression baseline to preserve (what now works)

- All crew tools registered exactly once, closed schemas; delegation tools appear once a hand is employed (`src/farmbench/tools/registry/delegation.ts`, `labor.ts`).
- Org spans, cycles, non-foreman managers and over-span validated every tick (`src/farmbench/engine/delegation.ts:27-30,125-183`).
- Hire market, promotion, capacity, review floor and foreman work-quality grading are live with tests (`tests/unit/tools/wave-c-crew.test.ts`, `tests/unit/runner/wave-b-capacity-workorders.test.ts`).
- `APPROVAL_REQUIRED`, foreman chore allowlist, `FOREMAN_BLOCKED_OPERATIONS`, proposed→queued conversion, `WORK_ORDER_DELEGATED` notice and operator qualification functional (`src/farmbench/engine/delegation.ts:296-300,435-495`).
- Terminal-task guards, blocker/clarify/refuse/reinstruct, Night fail-closed and per-task performance scoring functional (`delegation.ts:186-275,303-432`; `worker-performance.ts:225-286`).
- Payroll deadline/penalty, comp premium/claims, filings, PPE hazard factor and standing-duty Night attendance are real state mutations and ledger postings (`src/farmbench/tools/registry/labor-payroll.ts`; `src/farmbench/engine/labor-system.ts:789-928`; `src/farmbench/engine/labour-compliance.ts`).
- Duplicate labor notices and owner-only night passes are fixed (`src/farmbench/core/ids.ts#uniqueNoticeId`; `src/farmbench/engine/labor-system.ts#runNightDomainPasses`).
- Full suite is green (2,791 pass, `agent-readiness/implementation-status.md:178`); only the unrelated `file-size` gate remains failing (`:183`).

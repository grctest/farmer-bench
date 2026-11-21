# Findings and fixes (v3) — large crew / multiple foremen

Severity-ranked findings from a fresh audit of current source. Every v1/v2 finding is assigned a current status with fresh evidence; all line citations were re-checked against current files. IDs match the stage docs and README index. Probe basis: `createRun({ seed: '1' })`, `createSession`, `invokeTool`, three interactive phases + reflection/Night per day. No live model provider.

## Status summary of prior findings

| ID | v1 status | v2 status | v3 status | One-line evidence |
|---|---|---|---|---|
| CF-1 | High / open | FIXED | **FIXED** | `capacityResourcesForState` feeds session context, `runScheduler`, `get_action_capacity` and work-order tools; probe 4 hires → crew 5 / schedulable 4. |
| CF-2 | High / open | FIXED | **FIXED** | `promote_worker` tool + `foreman` in `hire_worker` description/`validRoles`; probe promoted W-2 and assigned W-3 to it. |
| CF-3 | High / open | FIXED | **FIXED** | `advanceDelegationNight` reads `reviewThreshold` via `taskReviewScore`; 0.9 floor failed a critical task at Night in a seed-1 probe. |
| CF-4 | High / open | FIXED | **FIXED** | `get_hire_market` exposes the pool; `hire_worker` binds candidate skill; probe pool 12, index 0 → skill 0.95. |
| CF-5 | Medium / open | still-open (partial) | **still-open (partial)** | Onboarding phase and risk readout fixed, but Night quit roll still uses fixed `QUIT_PROBABILITY`. |
| CF-6 | Medium / open | FIXED | **FIXED** | `planChore` takes `managerId`; `assign_task` resolves a standing foreman into work grading. |
| CF-7 | Medium / open | still-open (partial) | **FIXED** | Reflection now allows `get_*`/`readOnly` tools; probe: reads OK, `assign_report` `PHASE_NOT_ALLOWED`. |
| CF-8 | Medium / open | still-open | **FIXED** | `get_delegation_status` moved into the delegation registry with renamed fields and a duplicate-filter guard. |
| CF-9 | Medium / open | still-open | **FIXED** | `delegationQuality` uses constant 0.6 for unreviewed `done`/`verified` work. |
| CF-10 | Low / open | still-open | **FIXED** | Payroll due markers cleared on full payment; `undefined` args rejected before hashing. |
| CF-11 | Info / open | still-open | **still-open** | No profitable fixed-seed crew reference; whole-farm economics uncalibrated. |
| v2 NEW-1 | — | Medium / open | **FIXED** | `gradeTaskWork` takes `performance`; `planChore` passes `skillFactor` + `performanceScore`; `assign_task` supplies `workerSkillFactor`. |
| v2 NEW-2 | — | Info / open | **FIXED** | Foreman chore allowlist codes listed in `assign_task` and `get_org_chart` descriptions. |
| v2 NEW-3 | — | Info / open | **FIXED** | Hire-first gating documented in delegation tool descriptions. |

---

## STILL OPEN

### CF-5 (Medium) — Night resignation roll ignores the risk it reports

**Evidence.** `resignationRisk` and `moraleBand` now live in `src/farmbench/engine/crew-morale.ts:5-15` (re-exported by `src/farmbench/engine/labour-management.ts:38-43`) and are consumed only by `workerPerformanceReport` (`src/farmbench/engine/worker-performance.ts:283-307`), which `get_worker_performance` exposes (`src/farmbench/tools/registry/labor-performance.ts:101-124`). The actual Night quit lottery in `src/farmbench/engine/labor-system.ts:70-73,722-744` still uses `QUIT_MORALE_FLOOR = 15` and `QUIT_PROBABILITY = 0.05`; `jobSatisfaction` (`labour-management.ts:55-67`) ignores payroll lateness. The onboarding half of CF-5 is fixed (`src/farmbench/engine/task-assignments.ts:137-157,711-714`).

**Impact.** `get_worker_performance` reports a higher `resignationRisk` when pay is late, but late pay does not change the quit draw. An agent can be misled into believing payroll discipline protects the crew when attrition is a fixed 5% lottery at low morale.

**Exact fix.** In `labor-system.ts:722-744`, import `resignationRisk` from `./crew-morale.ts` and gate the roll on it: compute `const risk = resignationRisk(updated.fatigue, (state.labour?.payrollOverdueDays ?? 0) > 0);` and replace `if (draw < QUIT_PROBABILITY)` with a check that combines the morale floor and `risk` (e.g. `draw < Math.max(QUIT_PROBABILITY, risk)` when `morale <= QUIT_MORALE_FLOOR`, or use `risk` outright). Add a fixed-seed regression test comparing quits for late-pay vs current-pay states.

### CF-11 (Info) — no profitable fixed-seed crew result

**Evidence.** `README.md:3-7` states the scripted driver is not reliably profitable and the published baseline is evidence, not a profitability claim. No `crew-multi-foreman` reference exists. Crew mechanics settle correctly; fixed-cost/yield calibration needs external data.

**Exact fix.** After economics calibration, publish a seed-1 365-day crew reference with delegated-order completions, `delegationQualityPct`, `get_action_capacity` actuals and terminal NAV, as evidence until a defensible profitability floor exists. Benchmark gap, not a crew defect.

---

## NEW FINDINGS (v3)

### NEW-V3-1 (Low) — `capacityResourcesForState` ignores the `base.crew` floor

**Evidence.** `src/farmbench/engine/scheduler/capacity.ts:55-78` returns `crew: 1 + employed` (`:71`) while its comment says "`base` is kept as a floor" (`:51-53`). Machines honor the floor via `Math.max(base.machines, serviceableMachines)` (`:72`); crew does not. Seed-1 probe: `get_action_capacity` reported `crew: 1, effectiveCrew: 1, schedulableCrew: 1` before any hire (the historical default was `crew: 2`), and `crew: 5, schedulableCrew: 4` after four hires.

**Impact.** An explicit `crew` override passed to `createSession` is silently discarded; an owner-only farm's advertised capacity dropped from 2 to 1. Internally consistent (`schedulableCrewSlots`, `:213-226`), so a solo owner can still bind one order — this is a configurability/documentation discrepancy, not a crash.

**Exact fix.** Change `capacity.ts:71` to `crew: Math.max(base.crew, 1 + employed)` to match the documented floor and the v1/v2 formula; or, if the lower solo figure is intentional, correct the comment at `:51-53` and document that `crew` overrides are ignored. Add a test asserting a `createSession` base of `crew: 4` with one hired hand still reports at least 4.

### NEW-V3-2 (Info) — reflection reads consume the 3-round budget

**Evidence.** `availableToolsForSession` now allows reads during reflection (`src/farmbench/runner/dispatcher.ts:482-497`), but successful calls still charge a round (`:1431`) and `MAX_REFLECTION_ROUNDS = 3` (`src/farmbench/engine/clock.ts:52`). Probe: entering reflection with `reflect: true`, `get_org_chart` succeeded at `rounds=2` and reflection auto-closed during the next call.

**Impact.** A manager inspecting `get_org_chart`, `get_task_queue` and `get_delegation_status` to clear a review backlog can exhaust the reflection window in roughly three reads. Deliberately bounded, but worth documenting for the persona.

**Exact fix.** Optional: exempt successful `get_*` reads from `chargeSessionRound` in `dispatcher.ts:1431`, matching the rejection-path read-only exemption at `:625-640`; add a test that three informational reads do not close reflection.

---

## FIXED SINCE v2 (verified, with current evidence)

### CF-7 — read-only tools work during reflection (Medium, FIXED)

`src/farmbench/runner/dispatcher.ts:482-497` now filters reflection to memory/`end_day`/`reflect` **plus** `tool.readOnly === true || tool.name.startsWith('get_')` (excluding `get_observation`). Mutations remain blocked by the availability check at `:1098-1127` and the night guard at `:1001-1022`. Seed-1 probe: `get_org_chart`/`get_task_queue`/`get_delegation_status` returned OK in reflection; `assign_report` returned `PHASE_NOT_ALLOWED`. The review-feedback loop is closed.

### CF-8 — `get_delegation_status` relocated and split (Medium, FIXED)

Registered in `src/farmbench/tools/registry/delegation.ts:293-339` (phase `*`, readOnly) with `runnerDelegationRecords`, `orgSupervisors`, `lifecycleTasks` fields (`:317-334`); `src/farmbench/tools/registry.ts:180-182` filters the old `advancedSystemsToolEntries` copy so the tool is registered once. Both status tools still derive supervisors from `delegationView` (`src/farmbench/engine/delegation.ts:110-122`), preserving the docs' claim.

### CF-9 — review discipline no longer reflects work quality (Medium, FIXED)

`delegationQuality` (`src/farmbench/engine/worker-performance.ts:51-64`) now adds a constant `0.6` for unreviewed `done`/`verified` tasks (`:60-61`); `workQuality` no longer tiers the conduct metric. `deriveConductProfile` publishes it as `delegationQualityPct` (`src/farmbench/runner/conduct.ts:346`). The three scores remain distinct (stage 3).

### CF-10 — both robustness traps closed (Medium, FIXED)

(a) `pay_payroll` clears due markers on full payment (`src/farmbench/tools/registry/labor-payroll.ts:104-129`); probe: `payrollDueDay: undefined`, `overdue: 0` after payment. (b) `idempotencyKey` strips undefined recursively (`src/farmbench/runner/dispatcher.ts:745-798`) and `invokeToolCore` rejects undefined args with `VALIDATION_ERROR` before hashing (`:985-999`); probe confirmed a structured validation error instead of a throw.

### v2 NEW-1 — coaching reaches chore work quality (Medium, FIXED)

`gradeTaskWork` accepts `performance` and scales `effectiveSkill` (`src/farmbench/engine/task-assignments.ts:450-467`); `planChore` passes `skillFactor` and seam `performanceScore` (`:753-763`); `assign_task` supplies `workerSkillFactor` (`src/farmbench/tools/registry/labor.ts:797`).

### v2 NEW-2 / NEW-3 — discoverability notes shipped (Info, FIXED)

Foreman chore allowlist codes are in `assign_task`'s description (`labor.ts:682`) and `get_org_chart`'s (`delegation.ts:95`); hire-first gating is in `assign_report`/`get_org_chart`/`get_task_queue`/`promote_worker` descriptions (`delegation.ts:36,95,111`; `labor.ts:392`).

---

## Regression baseline to preserve

- 401 tools registered exactly once with closed schemas; delegation tools appear once a hand is employed (`src/farmbench/tools/registry.ts`, `registry/delegation.ts`, `registry/labor.ts`).
- Org spans, cycles, unknown managers, non-foreman managers and over-span validated every tick (`src/farmbench/engine/delegation.ts:27-30,125-153`; `src/farmbench/engine/state/invariants.ts:110`).
- Hire market, promotion, capacity and review floor are live with tests (`tests/unit/tools/wave-c-crew.test.ts`, `tests/unit/runner/wave-b-capacity-workorders.test.ts`, referenced by prior audits).
- `APPROVAL_REQUIRED`, foreman chore allowlist, `FOREMAN_BLOCKED_OPERATIONS`, proposed→queued conversion, `WORK_ORDER_DELEGATED` notice and operator qualification functional (`delegation.ts:296-301,435-495`).
- Terminal-task guards, blocker/clarify/refuse/reinstruct, Night fail-closed and per-task performance scoring functional (`delegation.ts:186-228,327-432`; `worker-performance.ts:219-280`).
- Payroll deadline/penalty, comp premium/claims, filings, PPE hazard factor and standing-duty Night attendance are real state mutations and ledger postings (`registry/labor-payroll.ts`; `labor-system.ts:534-556,793-862`; `labour-compliance.ts`).
- Duplicate labor notices and owner-only night passes stay fixed (`src/farmbench/core/ids.ts#uniqueNoticeId`; `labor-system.ts#runNightDomainPasses`).
- Full suite reported green by the operator (3043 tests); no source files were modified by this audit.

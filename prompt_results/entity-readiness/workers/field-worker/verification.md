# Verification — field worker (`field` role)

## Run context

| Field | Value |
|---|---|
| Seed label | `farmbench-audit-field-01` — **historical label only**; not executed |
| Ruleset | `standard` (design assumption, not probed) |
| Opening scenario | no hired hands / solo opening (prompt persona) |
| Horizon | 365 crop-year days, 4 phases/day (1,460 ticks) |
| Method | source-first static trace: `TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `validateToolArgs`/`normalizeToolArgKeys` → `invokeTool` → handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants |
| Evidence classes used | **source-verified** (all current claims), **historical** (prior report labels/prompt caveat), **committed-artifact** (none relied on for status), **runtime-probed** (none) |

## What was checked (source-verified)

- **Role & wage:** `ROLE_WAGE_BAND.field = 'field'` (`labour-management.ts:133–139`), catalog `field` band 1500–2600¢/hr distinct from machinery/livestock/logistics (`catalog/data/labour/labour.json`), `WAGE_OUT_OF_BAND` refusal (`tools/registry/labor.ts:480–486`), role preserved verbatim on the constructed `WorkerState` (`:622–636`). No silent role upgrade in `hire_worker`/`hireMarketCandidate`.
- **Skill & training:** `FIELD_WORK_MIN_SKILL = 0.5` (`labour-ramp.ts:14`), enforced at chore binding (`task-assignments.ts#planChore:915`) and work-order binding (`scheduler/index.ts:323`); `workerSkillFactor` (`workforce.ts#1190`); `trainWorker` +0.1 skill with 12,500¢ posted cost (`labour-management.ts#508`, `tools/registry/labor-training.ts#115–150`).
- **Ramp & capacity:** `ONBOARDING_RAMP_DAYS = 14`, `ONBOARDING_HOURS_MULTIPLIER = 1.25`, `FIELD_WORK_MIN_SKILL = 0.5` (`labour-ramp.ts`); `VAGUE_HOURS_MULTIPLIER = 1.5` (`task-assignments.ts:197`) applied at `:1049`; reciprocal ramp factor + clarity factor in `capacityResourcesForState` (`scheduler/capacity.ts:353–371`) and consumed at `:479`.
- **Fatigue & night recovery:** `fatigueGainForHours = min(100, 5 × max(0, hours−8))` (`labor.ts:170–175`); `NIGHT_FATIGUE_RECOVERY_POINTS = 12` (`labor.ts:371`, applied via `nightFatigueAfterRecovery` at `labor-system.ts:104–114,937–941`); `orderHours = 0` at Night (`labor-system.ts:756–758`).
- **Assignment/review/delegation:** `TASK_KIND_SPECS` field kinds with 0.5 floor (`task-assignments.ts:54–164`); `delegateWorkOrder` with `APPROVAL_REQUIRED`/`OPERATOR_NOT_QUALIFIED` non-mutating refusals and `MAX_SPEND_AUTHORITY_CENTS`-bounded `withinSpendAuthority` (`delegation.ts:823–884`, `workforce.ts:881–991`); `verifyTask` owner/foreman paths with `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE = 0.9` and `FOREMAN_TASK_ALLOWLIST` (scouting/harvest support not delegable; fence/water/ditch-style are) (`delegation.ts:266–394,659–688`).
- **Payroll/morale/retention:** `settleWorkerPay` single writer with review withholding (`labor.ts:399–441`); Night accrues `wagesPayableCents` once (`labor-system.ts:963–967`); `pay_payroll` single cash debit + comp premium and accrual draw-down (`labor-payroll.ts:113–168`); `payrollPenaltyCents` compounding and `workersCompPremiumCents` (`labour-management.ts:770–791`); `moraleBand`/`resignationRisk` (`crew-morale.ts:6–16`); unpaid wages in NAV (`scoring.ts:1583`).
- **Safety:** `rollInjury` fatigue/cert/PPE coupled (`labor-system.ts:245–296`), `workerAvailable` gates injured/ill/exhausted/time-off (`labor.ts:499–509`), night recovery only for surviving employed hands (`labor-system.ts:933–955`).
- **Performance/autonomy:** `workerPerformanceTier`, `coachWorker`, `warnWorker`, `setAutonomyPolicy`, `taskReviewScore`, `advanceWorkerPerformanceNight` all live (`worker-performance.ts`, `labor-system.ts:530`).
- **Duties/state:** scouting writes `field.scoutingHistory` (`field-work.ts:915–955`); irrigation adds only pumpable/permitted mm to soil water (`water-rights.ts#applyIrrigateCompletion:1726–1877`); `soil_test` is a direct action with a persisted record and 1–3 business-day `availableAt` (`field-work.ts:1033+`, `soil-test.ts#createSoilTestRecord:353–437`).
- **Persistence/invariants:** `runTick` runs systems in canonical order then `assertStateInvariants` (`tick.ts:102–117`); invariants validate soil-test records and worker-id uniqueness (`state/invariants.ts:682–696,1436–1439`).
- **Registry exposure:** duplicate tool names rejected at construction (`tools/registry.ts:907–917`); `isAgentAdmitted`/`providerVisibleTools` (`:962–969`); `availableToolsForState` phase/domain/availability gates (`:1054–1088`); `soil_test` registered once with a closed schema built from fallback keys plus `samplingConditions` (`field-work.ts:1030–1067`, `schema-extras.ts#schemaWithExtraArgs`).

## What was NOT run / not verified

- `bun test`, `npm test`, any test harness, CI or the full check chain — **operator-forbidden**.
- Live model provider / LLM API — **operator-forbidden**.
- Fixed-seed public-dispatcher probe — **skipped per operator instruction**; runtime behavior was not re-probed. No claim of runtime success, no second-season replay, no measured profitability, no fixed-seed 365-day terminal-state result.
- No source, test, catalog, config or `lat.md/` file was modified; only the report folder was written.

## Finding disposition

- **FW-01 (High)** — inverted `soil_test` enabling tool — re-confirmed open in current source.
- **FW-02 (Medium)** — hidden `effectiveCrewHoursFactor` in capacity readout — open.
- **FW-03 (Medium)** — pending soil tests absent from `buildObservation` — open.
- **FW-04 (Low)** — ramp/vague multipliers not explicit on assignment results — open.
- **FW-05 (Low)** — soil-test result date-gated rather than Night-resolved — open (documentation/design nuance).
- Prior FW-A2 (latency not surfaced) is **resolved**; prior FW-A3 (historical FW-01) is now re-opened as FW-01. See `findings-and-fixes.md#Resolved-since-prior-audit`.

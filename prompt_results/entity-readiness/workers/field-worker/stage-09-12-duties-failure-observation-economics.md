# Field worker stages 9–12: duties, failures, observation, economics

Evidence setup: seed 42, current ruleset, opening `standard`, horizon 365. Runtime not re-probed.

## Stage 9 — Field-worker duties and interactions with systems

| Element | Symbol (file:line) | Evidence |
|---|---|---|
| Chores mutate crop/soil via handlers | `planChore` → chore effects (`task-assignments.ts:764-1006`) | source-verified |
| Irrigation reads `land-water` | irrigation work orders in scheduler (`scheduler/index.ts`) | source-verified (path) |
| `soil_test` turnaround 1–3 days | `soilTestTurnaroundDays` (`engine/soil-test.ts:318`) | source-verified |
| Pending result until available | `soilTestResultAvailable` (`soil-test.ts:440`), pending tests on `field.soilTests` (`field-state.ts:51`) | source-verified |
| Pending test not worker-scoped | `field.soilTests` (field state), not `WorkerState` | source-verified |
| Observation of soil tests | `observe.ts:943-1009` (tests, availability, age, error model) | source-verified |

`soil_test` writes a pending test to field state and the result becomes readable only after the seeded 1–3 day turnaround; because the record lives on the field (not the worker), a pending test is not lost if the worker quits (positive for FLD-02's negative scenario). Observations report test availability/age.

**Verdict: fully functional.**

## Stage 10 — Failure modes: no-show, injury, quit, failed review, gate rejection

| Element | Symbol (file:line) | Evidence |
|---|---|---|
| No-show | `noShowProbFor` (`task-assignments.ts:438-445`), `rollTaskAttendance` (`:531-568`) | source-verified |
| Injury / quit | `labor-system.ts:211-276,856-888` | source-verified |
| Sub-skill | `INSUFFICIENT_SKILL` (`task-assignments.ts:801-811`) | source-verified |
| Daily-cap / fatigue | `OPERATOR_EXHAUSTED` (`task-assignments.ts:939-950`) | source-verified |
| Pending soil test survives quit | field-scoped (`field-state.ts:51`) | source-verified |

Each rejection is specific and non-destructive; a pending soil test is field-scoped and survives a worker quit.

**Verdict: fully functional.**

## Stage 11 — Observation, status and next enabling tool

| Element | Symbol (file:line) | Evidence |
|---|---|---|
| Capacity readout | `capacityTruthView` (`capacity.ts:707-722`) | source-verified |
| Soil test readouts | `observe.ts:943-1009` | source-verified |
| Performance report | `workerPerformanceReport` (`worker-performance.ts:329-365`) | source-verified |
| Rejection enabling tools | `train_worker`, `rest_worker`, `manage_workforce` in payloads | source-verified |

An agent can see pending vs available soil tests (to plan around latency), skill, fatigue and blocked work, and rejections name an enabling tool.

**Verdict: functional.**

## Stage 12 — Economics, invariants and repeatability

| Element | Symbol (file:line) | Evidence |
|---|---|---|
| Field-band wages | `labour.json:9-13`, `settleWorkerPay` | source-verified |
| Onboarding inefficiency | 1.25× ramp × 1.5× vague (`task-assignments.ts:934-938`) | source-verified |
| Fatigue-driven lost capacity | `capacityResourcesForState`, `fatigueCapacityMultiplier` | source-verified |
| Penalties / comp | `labour-management.ts:776-797` | source-verified |

The economic chain (band wage, ramp inefficiency, fatigue capacity loss, penalties, comp) is
real. A second-season durability run and a fixed-seed 365-day field-worker run were **not
re-probed**, so no profitability claim is made.

**Verdict: partially functional** (technical support real; repeatability unprobed).

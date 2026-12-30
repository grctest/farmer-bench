# Stage 09 — Field-worker duties and interactions with crops, herds, machines and stakeholders

## Scope

Verify the specific duties reach real state: crop work orders change crop/soil state,
scouting updates crop observations, irrigation changes soil moisture through `land-water`,
and `soil_test` is a direct action that writes a pending result resolved 1–3 days later by
the night pass. Check `buildObservation` reports skill, ramp day, fatigue, hours, pending
soil-test results and the next enabling tool.

## Evidence matrix

| Duty | Path | Result | Evidence |
|---|---|---|---|
| crop work order changes crop/soil state | `createSchedulerSystem` → `applyCropWorkOrderCompletion` / `applyFieldOperationCompletion` | pass | source-verified |
| scouting updates observations | `assign_task` `scouting_transect` → `applyWorkerScoutingEffect`; also `scout_field` read | pass | source-verified |
| irrigation changes soil water | `irrigate_field` → `land-water` (`waterMm`, zones) | pass | source-verified |
| `soil_test` direct action | `field-work.ts` order 18 | pass | source-verified |
| soil_test latency 1–3 business days | `soilTestTurnaroundDays` 1/2/3; `addSoilTestBusinessDays`; `availableAt` | pass | source-verified |
| soil_test pending opaque read | `soilTestResultAvailable` false until `availableAt`; `pendingSoilTest` published, prescriptions withheld (`prescriptionsPending`) | pass | source-verified |
| soil_test resolved at Night | `settleSoilTestNitrateCredits` via `finance-system` Night (`settleStripTrialsNight`) | pass | source-verified |
| worker-bound soil test charges hours + fatigue | `updateWorkerDay` + `recordOperatorHoursWorked` (`workerId`) | pass | source-verified |
| soil-test cost $15/composite debited once | `postLedgerEntry` professional_fees/cash | pass | source-verified |
| observation: skill, fatigue, hours, ramp | `crewReadiness` | pass | source-verified |
| observation: pending soil test | `field.pendingSoilTest` | pass | source-verified |
| observation: next enabling tool | alerts/opportunities via `noticeEnablingTool` | pass | source-verified |

## Trace

- **Exposed:** `soil_test` (18), `scout_field` (17), `irrigate_field`, `harvest_field`,
  work-order tools; `assign_task` chore kinds.
- **Reachable:** needs field, seed in context, cash for the fee; optional `workerId`
  validated against employed/available/cap.
- **Executed:** handler writes `field.soilTests`, `finance.cashCents`, `ledger`;
  `updateWorkerDay` when a worker is bound.
- **Effective:** the read gate `soilTestResultAvailable` keeps results opaque; at Night the
  nitrate credit is applied (once, stamped `nitrateCreditSettlement`).
- **Observable:** `pendingSoilTest` (`testId`, `availableDay`, `daysUntilAvailable`),
  `get_field_status` pending list, `get_soil_report`.
- **Settled:** cost once; credit once via stamp.
- **Recoverable:** pending result survives a worker quit (it lives on the field, not the
  worker).

## Findings

- **FW-01** (High): the `soil_test` `OPERATOR_EXHAUSTED` branch returns an inverted
  `enablingTool` (sends the agent to `set_worker_schedule` when the worker is unavailable,
  and to `hire_worker` when the cap is what blocked it).
- (FW-02 / FW-03 / FW-04 are cross-cutting; see stage 4/5/11.)

## Verdict

**pass** with FW-01 caveat (source-verified).

## Metadata

Seed none; ruleset standard; opening `standard`; horizon 365 days (source only).

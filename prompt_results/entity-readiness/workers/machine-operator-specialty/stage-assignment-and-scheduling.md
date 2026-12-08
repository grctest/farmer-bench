# Stages 2, 4 and 5 — Conditions/assignment, scheduling/capacity/fatigue, task assignment

## Verdict
- Stage 2 (conditions/assignment): **Fully functional** at the source level (corrected in the
  enhancement pass: grounding below condition 40 is enforced).
- Stage 4 (scheduling/capacity/fatigue): **Partially functional**.
- Stage 5 (task assignment/review/delegation): **Fully functional** at the source level.

## Evidence matrix
| Stage | Public tool / schema | Registration / availability | Handler | Engine mutation | Night / scheduler | Persisted state | Observation / alert | Ledger / NAV | Exact symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| 2 | work order activation | `machineCapabilityGate` | scheduler | reject with code | pre-bind/activation | machine state | `COLD_START_REFUSED`, `MACHINE_LAID_UP`, `FUEL_EMPTY` | none | `scheduler/machine-capability.ts:275` | source-verified |
| 2 | grounding | `machineGrounded` (condition < `GROUNDED_CONDITION` 40) or `outOfService` | scheduler | blocks binding | per tick | `machine.condition` | `grounded_until_serviced` | none | `machinery.ts:636,705-706`; `machine-capability.ts:185`; `scheduler/index.ts:1631,1711` | source-verified |
| 4 | duty roster | `setStandingDuty` (care tasks) | workforce | `standingDuties` | `advanceStandingDuties` | roster/completions | `DUTY_*` notices | unpaid portion | `workforce.ts:302,644` | source-verified |
| 4 | availability | `workerAvailable` | qualification | rejects | per tick | injury/illness/timeOff/fatigue | generic | none | `labor.ts:452` | source-verified |
| 4 | fatigue injury | `heatInjuryFactor` in Night roll | labor-system | injury | Night | `worker.injury` | injury notice | comp cost | `labor-system.ts:798`, `safety-system.ts:73` | source-verified |
| 5 | task kinds | `TASK_KIND_SPECS` | assignment validator | binds | scheduler | task assignment | critical review | payroll | `task-assignments.ts:59` | source-verified |
| 5 | delegation | `ORG_OWNER_ID='W-owner'` | delegation | authority check | — | — | rejection | none | `delegation.ts:32` | source-verified |

## Trace
Machine binding passes through the shared capability gate, which returns explicit
`COLD_START_REFUSED`/`MACHINE_LAID_UP`/`FUEL_EMPTY` codes with enabling tools
(`scheduler/machine-capability.ts:275`). The scheduler re-validates the machine on every tick and
refuses grounded/out-of-service machines (`scheduler/index.ts:949,1629,1709`). Availability and the
daily shift cap bound the operator (`labor.ts:452-542`), and heat injury is rolled at Night
(`labor-system.ts:798`).

## Defect (INVALIDATED in enhancement pass)
The premise (stage 2 and section 2) says "a grounded machine below condition 40". The scheduler's
grounding test is `machine.condition <= 0 || machine.outOfService === true`
(`machine-capability.ts:122`; also `scheduler/index.ts:949`). Condition 40 is enforced only by the
loader-safety gate (`labor.ts:684`). A machine at condition 1–39 is therefore still dispatchable by
the general scheduler. See MO-01.

**Correction:** this claim is false in current source. `machineGrounded` returns
`machine.condition < GROUNDED_CONDITION` with `GROUNDED_CONDITION = 40`
(`machinery.ts:636,705-706`), and it is called at `machine-capability.ts:185` before binding and at
`scheduler/index.ts:1631,1711` for queued/bound dispatch (also `capacity.ts:405`). The
`condition <= 0` checks are an additional breakdown short-circuit, not the grounding threshold; a
machine at condition 1–39 is refused. MO-01 is invalidated; the loader gate at `labor.ts:684` is a
stricter special case, not the only 40-floor.

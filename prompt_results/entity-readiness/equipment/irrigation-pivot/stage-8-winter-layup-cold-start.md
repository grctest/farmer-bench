# Stage 8 — Winter lay-up and cold start

**Stage verdict: Partially functional.** Machine lay-up (8,500¢, Night-invoked) and cold-start/exposure helpers are live, and the field winterisation deadline is observable; but the two systems are disconnected, and a missed field winterisation never produces the persisted burst state that the advertised physical gate depends on [S].

## Evidence matrix

| Claim | Evidence class | Source / symbol | Result |
|---|---|---|---|
| `lay_up_machine` posts 8,500¢ and stamps year | source-verified | `tools/registry/machinery-logistics.ts#layUpToolEntry:704-810`; `MACHINE_LAY_UP_COST_CENTS = 8_500` (`machinery-system.ts:968`) | Pass |
| `applyMachineLayUp` invoked at Night before freeze | source-verified | `machinery-system.ts#createMachinerySystem:305-309`, `#applyMachineLayUp:990-1057` (standard requires `layUpRequested`; realism auto at freeze) | Pass |
| Deadline observable before it closes | source-verified | `observe-alerts.ts:814-831` high-severity alert; `get_winterisation_status` (`infrastructure.ts:309-360`) with `daysUntil`; `WINTERISATION_DEADLINE_DAY=280` (`water-rights.ts:565`) | Pass |
| Missed winterisation bursts pipes as a real state consequence | source-verified | Night: `agronomy-field-weather.ts:200-240` posts `BURST_PIPE` notice + `burstRepairs` charge via `agronomy-charges.ts:24-53`; `applyBurstToField` unreferenced, so no `burstUntilDay` stamp and `pipeBurstIrrigationGate` never blocks | **Fail (IP-02)** |
| Cold-start `coldStartFailureRisk` 0.25 with summer diesel in freeze | source-verified | `machinery.ts#coldStartFailureRisk:998-1004`; used in `machinery.ts:279-281`, `machinery-system.ts:182-185,1097` | Pass (conditional on fuel regime) |
| `machineColdExposureLossPct` up to 8%/night, max 6 exposures/yr | source-verified | `machinery.ts#machineColdExposureLossPct:1011-1028`; `machinery-system.ts:1098-1103` (`exposureCount >= 6 ? 0`) | Pass (conditional on `fuelTankL !== undefined`, `:1087`) |
| `winterise_irrigation` and `lay_up_machine` are one deadline | source-verified | Field stamp `applyWinteriseCompletion` (`water-rights.ts:741-763`, no cost, can complete without a machine: `registry-work-orders.ts:1385-1408`) vs machine stamp `layUpToolEntry` (8,500¢) | **Fail (IP-06)** |

## Full trace

- **Public tool/action + schema.** `winterise_irrigation` (`field_work`, `winterise`, `M/A/E`, `field-work.ts:251-261`), schema `#tools.winterise_irrigation` (`field_id`, `machine_id`, `operator_id`). `lay_up_machine` (`machinery`, `lay_up_machine`, `M/A/E`, `machinery-logistics.ts:705-721`), **hand-written** schema `{machineId:string}` with `additionalProperties:false`. `get_winterisation_status` (`operations`, `*`, `infrastructure.ts:306-315`). `repair_burst_pipe` (stage 7).
- **Registration/availability.** `layUpToolEntry` at `registry/machinery.ts:1507` once; `winterise_irrigation` once in field work; unique names.
- **Handler.** `winterise_irrigation`: `NO_IRRIGATION_SYSTEM` guard via `hasIrrigationSystem` (`registry-work-orders.ts:1322-1337`), order creation (`:1338-1344`), status/overdue view (`:1347-1368`), activation if machine+operator (`:1369-1384`) **or direct synchronous completion stamping `winterisedYearIndex/Day`** (`:1385-1408`). `lay_up_machine`: cash check, ledger, `laidUp/layUpRequested/layUpYearIndex/layUpDay` stamp, notice (`:744-807`).
- **Engine mutation.** Field `winterisedYearIndex/winterisedDay` (or none); machine `laidUp` seams; Night burst charge + notice; cold exposure decrements condition/resale when in fuel regime and not laid up.
- **Scheduler/Night caller.** `agronomy-field-weather.ts` Night pass calls `burstPipeOutcome` (`:220-224`) → `burstRepairs`; `settleAgronomyCharges` posts the bill; `machinery-system.ts:305-309` calls lay-up/cold-exposure. `water-rights.ts#applyWinteriseCompletion` is called from `crop-completion.ts:1425-1426` and `registry-work-orders.ts:1394`.
- **Persisted state + invariants.** `FieldState.winterisedYearIndex/winterisedDay`, `burstUntilDay` (`field-state.ts:210`, never written by Night); `MachineState.laidUp/layUpYearIndex/layUpDay` (`land-state.ts:78-80`); `assertStateInvariants` checks `winterise_irrigation` operation/effect coupling (`invariants.ts:476-490`).
- **Observation/alert.** Overdue winterisation high alert with `enablingTool:'winterise_irrigation'` (`observe-alerts.ts:824-831`); `MACHINE_LAID_UP` notice, cold-start alert `enablingTool:'refuel'` (`observe-alerts.ts:921-930`); `get_machinery_status` `laidUp`/`layUpYearIndex`, `coldStartRiskPct`.
- **Ledger/NAV settlement.** Lay-up 8,500¢ `repairs`/`cash` once (`machinery-logistics.ts:751-767`); missed field winterisation 65,000¢ `repairs`/`cash` via `agronomy-charges.ts:34-53` (and repair-burst tool posts again if invoked: `infrastructure.ts:408-424`); cold exposure reduces resale directly (`machinery-system.ts:1111-1113`).
- **Exact source symbols.** `engine/water-rights.ts#WINTERISATION_DEADLINE_DAY#BURST_PIPE_REPAIR_COST_CENTS#winterisationStatus#burstPipeOutcome#applyBurstToField#burstActive#pipeBurstIrrigationGate#applyWinteriseCompletion`; `engine/machinery-system.ts#MACHINE_LAY_UP_COST_CENTS#applyMachineLayUp#applyMachineColdExposure`; `engine/machinery.ts#coldStartFailureRisk#machineColdExposureLossPct`; `tools/registry/machinery-logistics.ts#layUpToolEntry`; `tools/registry-work-orders.ts#createWinteriseIrrigationWorkOrder`; `engine/agronomy-field-weather.ts#...#burstRepairs`.

## Gate assessment

Exposed Pass · Reachable Pass · Executed Pass · Effective **Partial** · Observable Pass · Settled **Partial** (duplicate/never-stamped burst) · Repeatable Pass.

## Finding links

`IP-02`, `IP-06`, `IP-07`, `IP-09`. All **source-verified**.

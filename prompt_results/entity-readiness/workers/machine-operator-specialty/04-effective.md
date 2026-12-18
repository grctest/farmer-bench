# Gate 4 — Effective

**Gate:** the intended production, quality, risk, compliance or economic variable changes; dependent reads and settlement consume persisted truth rather than caller labels; every sale outlet enforces the same gates.

## Evidence matrix

| Check | Evidence (file / symbol) | Class |
|---|---|---|
| Field operation changes crop/field state | `engine/crop-completion.ts#applyCropWorkOrderCompletion`, `#applyFieldOperationCompletion`; `crop-completion-harvest.ts#applyHarvestCompletion` | source-verified |
| Machine hours/condition/fuel actually change | `machinery.ts#applyMachineWear` (265) accrues engine hours and condition; `#fuelBurnAgainstReserve` (1504) enforces the 5 L floor; `machinery-system.ts#createMachinerySystem` runs the pass | source-verified |
| Harvest settings/loss persisted on lot | `crop-completion-harvest.ts:1047–1071` calls `combineLossFromSettings`; `harvest.ts#hasCombineLossApplied` single-writer stamp; `machinery-system.ts#applyCombineLoss` (1498) | source-verified |
| Skill/fatigue affects a priced outcome | `workforce.ts#workerSkillFactor` (1190) consumed at `crop-completion-harvest.ts:1379` — modulates settled lot *value*, not loss percentage | source-verified |
| Skill does not affect breakdown/wear | `machinery.ts#breakdownHazard` (301) depends on condition+hours; `machineBreakdownProbability` (317) adds neglect+cold; `machinery-system.ts:423–437` adds PPE hazard factor — no operator skill or fatigue input | source-verified (MO-01) |
| PPE changes breakdown risk but is not a binding gate | `labour-compliance.ts#ppeHazardFactor` (185) consumed at `machinery-system.ts:425/426` and `registry-work-order-activation.ts:496`; only `sprayPPEStocked` gates a work order | source-verified (MO-11) |
| Filings have a priced consequence | `labour-compliance.ts#LABOUR_FILING_REQUIREMENTS` consumed by `finance/payroll-night.ts#...` and `observe-alerts.ts:894–897` | source-verified |
| Heat injury has a real caller | `safety-system.ts#heatInjuryFactor` consumed by `labor-system.ts:824–836` Night injury roll and `registry/observe.ts:1475` | source-verified |
| Sale outlets read persisted lot truth | `market-sale-paths.ts#settledLotPriceCents`, `#effectiveGradeForLot` in `drying.ts`, `saleRefusalFor` | source-verified |

## Complete trace

- **Public tool/action + schema:** field-work verbs (`plant_field`, `harvest_field`, `till_field`, etc.), `hire_contractor`, `manage_workforce`, `repair_machine`, `refuel`.
- **Registration / availability:** field_work tools registered at orders 11–24.9; work-order lifecycle verbs in `registry/scheduler.ts`.
- **Handler:** field-work handlers build work orders and annotate via `withActivationView`; completion handlers in `crop-completion.ts`/`crop-completion-harvest.ts`.
- **Engine mutation:** crop state, `machine.engineHours`, `machine.condition`, `machine.fuelTankL`, `inventory` lots, `ledger`.
- **Scheduler/Night caller:** `createSchedulerSystem` posts costs; `createMachinerySystem` applies wear/breakdown/cold exposure; `createLaborSystem` settles pay and duty hours.
- **Persisted state/invariants:** all changes keyed by order id / once-keys; `assertStateInvariants` after ticks and commits.
- **Observation/alert:** `buildObservation` field `explain` block, machine status (`get_machine_status` publishes `hoursUntilService`, `fuelReserveL`), `CrewReadinessObservation`.
- **Ledger/NAV:** crop lots graded by persisted quality; costs posted as balanced entries read by `scoreFarmRun#computeNav`.
- **Exact source symbols:** `applyCropWorkOrderCompletion`, `applyHarvestCompletion`, `applyMachineWear`, `combineLossFromSettings`, `workerSkillFactor`, `ppeHazardFactor`, `heatInjuryFactor`, `settledLotPriceCents`.

## Assessment

**Partial.** The production/quality/economic variables do move and settlement reads persisted truth. The two effectiveness gaps: operator skill/fatigue changes harvest lot *value* but not breakdown or wear (MO-01), and machinery PPE is a stock-based hazard discount rather than a work-order check/consume (MO-11).

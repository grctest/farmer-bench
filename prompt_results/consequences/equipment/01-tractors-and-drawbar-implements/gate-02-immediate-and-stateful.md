# Gate 2 - Immediate and stateful

| Trace field | Evidence |
|---|---|
| Public tool/action | `start_work_order`/`activate_work_order` (till, transport), `configure_machine`, `repair_machine`, `schedule_maintenance` |
| Handler | scheduler verbs + machinery tool groups |
| Engine mutation | `machinery.ts#applyMachineWear`: condition drops (`Math.min(5, baseWear*weather*(1+overload))`), `engineHours` rises, `withRecomputedResale` rewrites resale, `mudWorkHours`/`weatherWearDeltaPct` stamped on wet/frozen work; `machinery-system.ts` fuel draw via `machinery.ts#fuelBurnAgainstReserve` writes `fuelTankL`; breakdown writes `outOfService`, `readyTick`, `partsStatus`, `workshopJobId`. |
| Persisted state | Machine condition/hours/tank/out-of-service, work-order `status`/`progressPct`/`lastProgress*`, field `compaction`/`deepCompaction`/`rootingDepthCm`/`seedbedQuality`/`residueKgHa`/`weedSeedbank`. |
| Observation | immediate notices from the same tick (`MACHINE_GROUNDED`, `IMPLEMENT_STRUCTURAL_BREAK`, `FUEL_RESERVE_LOW`). |
| Recovery | `repair_machine` at the quote; `activate_work_order` after `readyTick`. |
| Buyer/disposal | machine sale/settlement reads post-mutation condition. |
| Ledger/NAV | wear changes NAV through resale; fuel/repair post to the ledger. |
| Exact source symbol | `machinery.ts#applyMachineWear`; `machinery-system.ts#createMachinerySystem`; `crop-operations.ts#applyFieldOperationCompletion`. |
| Evidence class | source-verified |

**Verdict: PASS.** The first material effect is a persisted machine/field/
work-order mutation, not a notice alone. A helper or constant by itself was not
counted as a consequence.

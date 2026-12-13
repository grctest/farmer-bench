# Stage 2 - What it actually does versus what it only records

**Claim under test:** paying for `combine_harvest` settles a real harvest of a mature stand through a synthetic `WO-CONTRACTOR-HARVEST` reaching `applyCropWorkOrderCompletion`, and a non-mature stand is refused or deferred rather than silently settled.

**Verdict: Partially functional.** The mature gate and real completion are live on both paths, but the booked path loses combine and grain-handling parity (`CH-01`) and the immediate path can charge without harvesting when the crops catalog is absent (`CH-03`).

## Evidence matrix

| Aspect | Source symbol (file:line) | Evidence class | Result |
|---|---|---|---|
| Immediate path refuses immature stand | `src/farmbench/tools/registry/machinery/hire-contractor.ts:833-847` (`CROP_NOT_MATURE`, `enablingTool: advance_one_day`) | source-verified | Pass - refusal before cash |
| Immediate path builds `WO-CONTRACTOR-HARVEST` | `src/farmbench/tools/registry/machinery/hire-contractor.ts:951-972` | source-verified | Pass |
| Immediate path reaches `applyCropWorkOrderCompletion` | `src/farmbench/tools/registry/machinery/hire-contractor.ts:973-980` -> `src/farmbench/engine/crop-completion.ts:1681-1788` | source-verified | Pass (when `crops` is present) |
| Immediate path with no crops catalog | `src/farmbench/tools/registry/machinery/hire-contractor.ts:854-983` (branch skipped) then `:1088-1100` (charge) | source-verified | Fail - cost posted, `effectNote` stays `recorded` (`CH-03`) |
| Booked path maturity gate | `src/farmbench/engine/coop-system.ts:1140-1157` -> `deferUnharvestedContractorBooking` `:890-915` | source-verified | Pass - defers with `CONTRACTOR_CROP_NOT_MATURE`, no charge |
| Booked path real completion | `src/farmbench/engine/coop-system.ts:831-849` -> `applyCropWorkOrderCompletion` | source-verified | Pass - harvest applied |
| Booked path combine flag | `src/farmbench/engine/coop-system.ts:835-841` builds only `{ kind: 'harvest_crop', cropId }` | source-verified | Fail - no `contractorCombine` (`CH-01`) |
| Booked path grain handling | `src/farmbench/engine/coop-system.ts:842-849` passes `undefined`; `src/farmbench/engine/labor-system.ts:456-475,563-568` supplies only crops | source-verified | Fail - moisture estimate is `null` (`CH-01`) |
| Mature stand is the only gate in immediate path | `src/farmbench/tools/registry/machinery/hire-contractor.ts:833-847` | source-verified | Pass - no path settles an immature stand |
| Cash charge follows the effect | `src/farmbench/tools/registry/machinery/hire-contractor.ts:1088-1100` | source-verified | Pass except `CH-03` |

## Trace

- **Public tool/action.** `hire_contractor` with `service: combine_harvest`, a real `fieldId`, and either immediate use or a booked window (`startDay`/`bookOnly`).
- **Registration and availability.** As stage 1; the maturity gate is inside the handler, not in the registry predicate.
- **Handler.** Immediate: header resolution (`:863-910`), combine setting capture (`:911-950`), synthetic order (`:951-972`), engine call (`:973-980`), ledger and standing (`:1088-1153`). Booked: the window is persisted (`:633-665`); Night settles it.
- **Engine mutation.** `applyHarvestCompletion` (`src/farmbench/engine/crop-completion-harvest.ts:358+`) validates `operation === 'harvest'`, whole-field acres and stand crop id (`:370-376`), refuses a non-mature stand (`:416-419`), then clears the stand and writes grain inventory.
- **Scheduler/Night caller.** `settleDueContractorBookings` is called from `runNightDomainPasses` (`src/farmbench/engine/labor-system.ts:563-568`) with `contractorBookingEffectInput(next, crops)`.
- **Persisted state and invariants.** Field stand cleared, inventory lot written, booking item removed, ledger posted. `CH-10` notes that no work order is persisted for the booked job.
- **Observation and alerts.** `CONTRACTOR_CROP_NOT_MATURE` maps to `advance_one_day` (`src/farmbench/engine/observe-alerts.ts:3813`).
- **Ledger/NAV.** Immediate: one `contractor_expense`/`cash` entry. Booked: one entry at settlement.
- **Evidence class.** Source-verified; no runtime probe.

## Findings

- `CH-01` (High): see [findings-and-fixes.md](findings-and-fixes.md).
- `CH-03` (Low): see [findings-and-fixes.md](findings-and-fixes.md).

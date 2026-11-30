# Gate 02 — Immediate and stateful (canola)

Gate statement: The first material effect of each canola omission changes persisted stand, pollination, field/pest, work-order, or lot state — never a phantom credit.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action | Early plant into cloddy seedbed persists crust loss | Planting work-order handler |
| Registration | Planting tool registered | `src/farmbench/tools/registry-work-order-planting.ts` |
| Availability predicate | Frost-fail predicate evaluated | `src/farmbench/tools/work-order-planning.ts#plantingFrostStandFails` |
| Handler | Completion applies stand/pollination effects | `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` |
| Engine mutation | No legume N credit banked for canola | `src/farmbench/engine/crop-zones.ts#legumeNCreditForCrop` |
| Scheduler/Night caller | Shatter accrues with delay + wet nights | `src/farmbench/engine/crop-quality.ts#canolaShatterPct` |
| Persisted state | Oilseed lot `cropId = canola` persisted | `src/farmbench/engine/harvest.ts#harvestToInventory` |
| Observation/alert | First crust/pollination readout | `src/farmbench/engine/observe.ts#buildObservation` |
| Recovery action | Replant restores stand at seed cost | `src/farmbench/engine/timing-curves.ts#replantEconomics` |
| Ledger/settlement | Seed/N (no credit) post at plant | `src/farmbench/engine/ledger.ts#postLedgerEntry` |

Verdict: Pass — first effects persisted; legume credit correctly absent.
Evidence class: source-verified.

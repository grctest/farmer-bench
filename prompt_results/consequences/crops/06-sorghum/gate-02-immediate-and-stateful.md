# Gate 02 — Immediate and stateful (sorghum)

Gate statement: The first material effect of each sorghum omission changes persisted stand, stress, work-order, or lot state graded from sorghum's own moisture profile.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action | Late plant persists immature-risk stand | Planting work-order handler |
| Registration | Planting tool registered | `src/farmbench/tools/registry-work-order-planting.ts` |
| Availability predicate | Frost-fail predicate evaluated at plant | `src/farmbench/tools/work-order-planning.ts#plantingFrostStandFails` |
| Handler | Completion applies stand effects | `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` |
| Engine mutation | Harvest mints lot via sorghum profile | `src/farmbench/engine/drying.ts#grainHandlingCropIdFor` |
| Scheduler/Night caller | Wet-holding clock starts on damp binning | `src/farmbench/engine/storage-logistics.ts#advanceWetHoldingClocks` |
| Persisted state | Grain lot `cropId = sorghum`; no straw lot | `src/farmbench/engine/harvest.ts#harvestToInventory` |
| Observation/alert | First drought readout via diagnostics | `src/farmbench/engine/agronomy.ts#waterStressKyDiagnostics` |
| Recovery action | Replant re-debits seed | `src/farmbench/engine/timing-curves.ts#replantEconomics` |
| Ledger/settlement | Seed/N post at plant | `src/farmbench/engine/ledger.ts#postLedgerEntry` |

Verdict: Pass — first effects are persisted on sorghum's own profile.
Evidence class: source-verified.

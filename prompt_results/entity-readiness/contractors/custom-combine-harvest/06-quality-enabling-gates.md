# Stage 6 - Quality of service and enabling-tool gates

**Gate (Effective):** header-to-crop compatibility, combine setting windows, moisture and grade checks stay live inside `applyCropWorkOrderCompletion` for the synthetic order; the observation names the next enabling tool when the stand is not mature; the hired operation faces the same loss/dock math as an owned combine; a caller cannot declare a perfect harvest with a quality label.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Header compatibility (immediate) | A named header must exist and `headerCoversCrop`; otherwise a catalog header scoped to the crop is chosen (`hire-contractor.ts:874-922`) | source-verified |
| Header compatibility (Night) | Not checked: the Night order carries only `{kind:'harvest_crop', cropId}` (`coop-system.ts:1005-1019`) | source-verified |
| Combine settings | Immediate reads caller settings into `effectData` (`hire-contractor.ts:923-962`); no `combineSettingsInBounds` validation; Night passes none | source-verified |
| Moisture and grade | Shared `applyHarvestCompletion` estimates moisture, grade, dockage, test weight, PHI and disease for both paths (`crop-completion-harvest.ts:738-1574`) | source-verified |
| Maturity observation | `CROP_NOT_MATURE` carries `enablingTool: 'advance_one_day'` and `nextCheckDay` (`hire-contractor.ts:846-860`); booking rows map the not-mature notice to `enablingTool` (`observe-views.ts:5436-5444`) | source-verified |
| Same loss/dock math | Both call `applyHarvestCompletion`; differences: contractor always sets `contractorCombine: true`, there is no header-mismatch outcome, no frost risk, and Night omits `grainHandling` | source-verified |
| **Harvest gates bypassed** | `harvest_field` gates trafficability (`registry-work-order-harvest.ts:298`) and frost with a persisted quality risk (`:533-570`); `hire_contractor` checks neither for harvest (`hire-contractor.ts:866-994`) | source-verified |
| **`contractorCombine` forces combine physics on every crop** | `isCombine = contractorCombine || (harvestMachine...)` (`crop-completion-harvest.ts:1015-1022`); the immediate path sets `contractorCombine: true` for every harvest service (`hire-contractor.ts:952-962`), so root and produce crops get the 2% base rotor loss (`crop-completion-harvest.ts:1023-1031`) and caller combine settings | source-verified |
| **Rock damage charged to the farm** | With `machineId: 'CONTRACTOR'` there is no machine and no rock trap, so `rockIngestionOutcome` returns 25,000c damage on a stony field and `postHarvestLedger` debits `repairs`/`cash` (`crop-completion-harvest.ts:553-573`, `:1072-1079`; `src/farmbench/engine/harvest.ts:516-527`) | source-verified |
| **Harvest summary omits the contractor cost** | `costCents` is stand harvest cost plus repair delta, not the locked contractor rate (`crop-completion-harvest.ts:1723-1731`) | source-verified |
| Caller quality labels | `effectData` has no caller grade/quality field; grade is engine-derived (`crop-completion-harvest.ts:1407-1469`) | source-verified |

## Trace

- **Tool/schema:** `hire_contractor` harvest branch; `harvest_field` as the reference path.
- **Registration/availability predicate:** as stage 1.
- **Handler:** `hireContractorToolEntry.invoke` -> `applyCropWorkOrderCompletion` -> `applyHarvestCompletion`.
- **Engine mutation:** stand, inventory, grade/moisture, soil nutrients, harvest summary, ledger.
- **Scheduler/Night caller:** immediate in-tool; booked in `settleDueContractorBookings`.
- **Persisted state/invariants:** lot quality fields; harvest summary; unique lot ids.
- **Observation:** field status explain block (`harvestExplainView`) and contractor booking rows.
- **Ledger/NAV settlement:** harvest ledger plus contractor expense; lot value into inventory.
- **Exact source symbols:** `applyHarvestCompletion`, `combineLossFromSettings`, `rockIngestionOutcome`, `postHarvestLedger`, `effectHeaderMismatch`, `combineSettingsInBounds`, `frostHarvestGate`.
- **Evidence class:** source-verified.

## Assessment

Partial. Moisture, grade, dockage, PHI, disease and the maturity observation are shared and live, and no caller label can declare quality. But the synthetic order does not inherit the `harvest_field` gates (trafficability, frost risk, dated windows) (CCH-H6); the combine flag is unconditional, so a root-crop contractor lift pays grain-combine rotor loss and accepts combine settings (CCH-M1); a stony field books a 25,000c repair to the farm for a machine it does not own (CCH-M13); and the harvest summary reports a stand-derived cost that omits the contractor's locked cost (CCH-M14). The Night path additionally loses the grain-handling profile (CCH-H3).

# Gate 2 — Immediate and stateful (pumpkin)

Verdict: **Fully functional** (source-verified; not re-probed).

Every pumpkin trigger changes persisted state on its first material effect: a stand, a work order, a lot quality record, a contract, or a cash/ledger balance. No trigger was found that only emits a notice.

## Trace tuple

| Element | Record |
|---|---|
| Public tool/action and schema | `plant_field`, `harvest_field`, `hold_produce`, `manage_storage`, `sell_spot`, `sell_direct`, `sign_specialty_contract`, `file_specialty_document`, `settle_specialty_contract`, `manage_harvest`, `activate_work_order`, `donate`. |
| Registration/availability predicate | `registry.ts#availableToolsForState` — phase-only for these; `sell_spot` is evening-only, `sell_direct`/specialty are M/A/E. |
| Handler | Planting/harvest work-order builders; `hold_produce`; sale handlers. |
| Engine mutation | `applyPlantCompletion` writes the stand; `applyHarvestCompletion`/`applyZoneDECommit` mint the lot and clear the stand; `hold_produce` rewrites `storageQuality`; `advanceStoredCropQuality` rewrites value/grade/loss/chilling at Night; `postLedgerEntry` moves cash. |
| Scheduler/Night caller | Scheduler completion (`engine/scheduler/index.ts:2689`); Night agronomy (`engine/agronomy.ts:2194-2201`); Night market (`engine/market-system.ts`). |
| Persisted state | See gate 1 tuple. Every row below is read back from the same persisted field by observation and settlement. |
| Observation/alert | `buildObservation` field record (`stage`, `gddAccrued`, `pollination`, `frostDamagePct`), inventory/storage slice, notices. |
| Recovery action | Named per row. |
| Buyer/disposal gate | `settledLotPriceCents` / `sellSpotLot` refusal. |
| Ledger/NAV settlement | `postLedgerEntry`; `computeNav`. |
| Exact source symbols | `engine/crop-completion.ts#applyPlantCompletion`; `engine/crop-completion-harvest.ts#applyHarvestCompletion`; `engine/crop-quality.ts#advanceStoredCropQuality`, `#produceHoldingLoss`; `tools/registry/storage.ts#hold_produce`. |
| Evidence class | source-verified |

## First material effect per trigger

| Trigger | First persisted mutation | Read back by |
|---|---|---|
| Early planting into 12–20 °C soil | `cropStand.plantingFitness` (slope) and `seedQuality` (`germinationFactor`) on the planted stand | `yieldPotential` at harvest; `growingCropValueCents` |
| Planting after Jun 10 | `plantingFitness` × 0.7 (`FINAL_PLANTING_VOID_FACTOR`) stamped in the stand | same |
| Frost on a non-mature stand | kill-gate writes `stage: 'failed'` + `deathCause: 'frost'` (hard kill) or `frostDamagePct` telemetry (graded) | `harvest_field` refuses `CROP_FAILED`; `terminate_crop` becomes allowed |
| Frost on a mature stand at harvest | `pumpkinFrostInjuryPct` → lot `quantity` reduction and grade ceiling B/C; `harvestReport.frostInjuryPct` | `settledLotPriceCents` |
| Skipped harvest | `fieldHistory` keeps the planting row with no `yieldPerAcre`; the stand stays | `hasUnharvestedHistoryMarker`; carry-over alert |
| Warm/wet/chilled holding | `storageQuality.storageLossPct`, `chillingPct` and lot `grade`/`valueCents` rewritten at Night | storage slice; `settledLotPriceCents` |
| Specialty contract | `extendedSystems.signedSpecialtyContracts.contracts[]` row; a `scheduled` delivery item | `settle_specialty_contract`, deadlines |
| Sale | inventory quantity consumed, lot value removed, cash/`crop_sales` posted | `computeNav` |

## Notes and bounds

- The produce holding pass writes value and grade but never quantity (`advanceStoredCropQuality` produce branch), so the effect is a valuation mutation, not an inventory shrink. That is still persisted state and reaches NAV.
- `hold_produce` itself persists the recorded temperature/RH immediately; the loss is applied by the Night pass, as documented in `tool-catalog.md` ("decay is applied at Night, not at the tool call").
- A planting rejection (e.g. `COLD_SEEDBED_ZERO_YIELD`) is returned with the original state unchanged, so a refused action is not a fake mutation.

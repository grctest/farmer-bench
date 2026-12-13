# Stage 9 - Interaction with crops, livestock and storage

Verdict: **Fully functional** (source-verified). Finding GH-08 (Low, prompt drift).

## Claim under test

Harvested grain must carry crop identity, moisture, grade and the loss this header caused. Header and setting losses must be integer bushels on the right lot; wet or unsafe grain must be gated by bin capacity and holding clocks; a header mismatch on a small-grain field must be a real 18% loss; and grain cannot be duplicated between bin and livestock ration.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Header-caused loss | `src/farmbench/engine/crop-completion-harvest.ts` 820-870 computes `combineLossFromSettings` with lodging and applies dockage to the lot; `src/farmbench/engine/machinery-system.ts#applyCombineLoss` (1521-1625) debits the persisted lot `L-<order.id>` once | source-verified |
| Crop identity/moisture/grade | `harvestToInventory` (`harvest.ts` 806-950) carries `cropId`, `moisturePct`, grade/test weight/protein and a `harvestReport` | source-verified |
| Mismatch 18% | `#HEADER_MISMATCH_LOSS_PCT` 18 (`harvest.ts` 437), `#HEADER_MISMATCH_DOCKAGE_RATE` 0.05, `#headerMismatchOutcome` (454-469); applied to lot quantity in `harvestToInventory` (843-850); acknowledged mismatch is stamped on the order | source-verified |
| Bin capacity | `src/farmbench/engine/storage-logistics.ts#storageCapacityAvailable` (775-780) and `#storedQuantityInStructure` (783-792) bound intake; `storageIntakeRuleReadout` (`registry/storage.ts`) publishes `STORAGE_FULL`/`UNSAFE_STORAGE` |
| Wet holding | `#advanceWetHoldingClocks` (809+) starts for grain above safe moisture; `siloHeatingRisk` and easing/contagion consume it | source-verified |
| No duplication | Harvest lot id is order-scoped; partial unload splits one lot (`GrainLotUnloadSplit`); feed consumption removes inventory quantity through the livestock path | source-verified |

## GH-08 (Low): prompt says `binEntryAllowed` gates a wet/unsafe lot; it is a human-entry safety procedure

The prompt asks to verify `binEntryAllowed` gates a wet or unsafe lot. `src/farmbench/engine/drying.ts#binEntryAllowed` (1865) is a confined-space *worker-entry* check (oxygen, crusting, harness, standby observer); `lat.md/machinery-labor.md` 27 and 31 explicitly say it "never decides lot intake". Lot intake is gated by storage capacity and `UNSAFE_STORAGE`, not by this helper. This is a prompt/tool-map drift, not an engine defect.

Fix (documentation): describe `binEntryAllowed` as the entry-safety gate and name `storageCapacityAvailable`/`storageIntakeRuleReadout` as the intake gates. Positive regression: a full bin refuses intake while `binEntryAllowed` may still be true for a safe entry. Negative: a crusted bin refuses entry but does not by itself refuse lot intake.

## Notes

- Livestock consume stored feed through herd operations that debit the same inventory lots; there is no second ration ledger for the same bushels.
- Grade and moisture are persisted on the lot and re-read at every sale outlet via `effectiveGradeForLot`/`settledLotPriceCents`.

# Stage 9 - Interaction with crops, livestock and storage

Verdict: **Fully functional** (source-verified). Finding GH-08 (Low, prompt drift).

## Claim under test

Harvested lots carry crop identity, moisture, grade and this header's loss; header/settings losses are integer bushels on the right lot; wet/unsafe grain is gated by bin capacity and holding clocks; and the defining case - this header on soybeans - is a real 18% loss reaching the lot and sale price, applied once, observable, and not recoverable by relabelling the lot as corn.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Loss on lot | `src/farmbench/engine/crop-completion-harvest.ts` 820-870; `src/farmbench/engine/machinery-system.ts#applyCombineLoss` 1521-1625 (once-stamped) | source-verified |
| Identity/moisture/grade | `harvestToInventory` (`harvest.ts` 806-950) carries `cropId` from the stand, moisture, grade, test weight, protein, harvest report | source-verified |
| Soybean mismatch | `#HEADER_MISMATCH_LOSS_PCT` 18 (`harvest.ts` 437), dockage rate 0.05, `#headerMismatchOutcome` 454-469; applied to lot quantity/value in `harvestToInventory` 843-850; order creation refuses unless `mismatchOverride`, which stamps `headerMismatch` on the order | source-verified |
| No relabel | Lot `cropId` is the stand's crop, not a caller label; `harvestToInventory` has no argument that changes it | source-verified |
| Applied once | Single lot `L-<order.id>`; `combineLossApplied` stamp; harvest completion keyed by order id | source-verified |
| Observable | `COMBINE_SETTINGS_LOSS` notice; harvest report and lot grade/moisture readable by status tools | source-verified |
| Bin capacity | `src/farmbench/engine/storage-logistics.ts#storageCapacityAvailable` 775-780, `#storedQuantityInStructure` 783-792; `storageIntakeRuleReadout` publishes `STORAGE_FULL`/`UNSAFE_STORAGE` | source-verified |
| Wet holding | `#advanceWetHoldingClocks` 809+; `siloHeatingRisk` | source-verified |

## GH-08 (Low): prompt says `binEntryAllowed` gates a wet/unsafe lot; it is a human-entry procedure

`src/farmbench/engine/drying.ts#binEntryAllowed` (1865) is a confined-space worker-entry check; `lat.md/machinery-labor.md` 27 and 31 state it never decides lot intake. Intake is gated by capacity and `UNSAFE_STORAGE`. Fix: documentation - correct the prompt. Positive regression: a full bin refuses intake while entry safety may be true. Negative: a crusted bin refuses entry without by itself refusing intake.

## Notes

- The soybean mismatch is a real economic loss, not a notice: it reduces both the lot quantity and the per-unit value by the dockage formula.
- Livestock consume the same inventory lots; no parallel ration ledger duplicates a bushel.

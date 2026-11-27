# REI and labels

Label reasons are now partially blocking and REI is enforced in several paths; the standard work-order creation path still treats most label findings as warnings.

- **S** `src/farmbench/tools/work-order-label-checks.ts#applySprayLabelChecks` (`:91`) is called by `src/farmbench/tools/registry-work-orders.ts:1667`; `#BLOCKING_LABEL_REASONS` (`:276`) now contains `PHI`, `REI`, `PLANT_BACK`, `BUFFER` and `CROP_UNLABELED` (runtime **R** probe of the exported set). Earlier claim that only PHI/REI/PLANT_BACK/BUFFER existed is **STALE** on the `CROP_UNLABELED` addition.
- **S** `src/farmbench/engine/application-constraints.ts#checkApplicationLabel` (`:343`), `#stageAllowed`, `#bufferMet`, `#reiUntilTickFromHours` (`:1201`) and `reiEntryBlocked` feed the work-order planning/activation gates (`registry-work-order-planning.ts:377–385`, `registry-work-order-activation.ts:695,1053`, `tool-codes.ts:549,568,762`). `src/farmbench/engine/crop-operations.ts:749–773` writes the REI field at spray settlement.
- **S / finding** off-rate, rainfast and annual-rate-exceeded findings from `applySprayLabelChecks` remain warnings unless promoted into `BLOCKING_LABEL_REASONS`; on `standard` a labelled-but-suboptimal spray can still be booked. Finding SR-3 (Medium): choose one contract — either return `LABEL_VIOLATION` from the spray creator for all unsafe reasons, or state in `lat.md/compliance-trade.md#Application label checks` that only the five listed reasons block on `standard`.
- **R** no REI injection probe was executed in this pass; the gate claims are source-verified only.

Verdict: hard gates exist for the five published reasons; off-rate/advisory label warnings remain priced rather than blocked.

# Stage 09 - Interaction with crops and storage

**Stage question:** Do delivered lots carry crop identity, moisture, grade and this header's loss; are bin capacity/moisture/entry gated; and is the mismatch a real loss that cannot be recovered by relabelling?

## Gate verdicts

| Gate | Verdict | Evidence class |
|---|---|---|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Pass | source-verified |

## Evidence matrix

| Claim | Exact file:line or symbol | Class | Verdict |
|---|---|---|---|
| Loss debited as integer bushels on the lot | src/farmbench/engine/machinery-system.ts#applyCombineLoss (1449); harvest.ts#combineLossFromSettings (355) | source-verified | Confirmed |
| Bin capacity gates the lot | src/farmbench/engine/storage-logistics.ts#storageCapacityAvailable (754); crop-completion-harvest.ts BIN_FULL preflight | source-verified | Confirmed |
| Wet grain entry gated and wet-holding clock starts | src/farmbench/engine/drying.ts#binEntryAllowed; storage-logistics.ts#advanceWetHoldingClocks (788) | source-verified | Confirmed |
| Mismatch on soybean: 18% loss applied when acknowledged, order refused otherwise | src/farmbench/engine/harvest.ts#headerMismatchOutcome (454); registry-work-order-harvest.ts headerMismatchAtOrder (485); harvest.ts harvestToInventory (843) | source-verified | Confirmed |
| Loss cannot be recovered by relabelling the lot | src/farmbench/engine/harvest.ts#harvestToInventory headerMismatch stamp | source-verified | Confirmed |

## Trace

harvest -> header compatibility -> (refuse | acknowledged) -> effectData.headerMismatch -> harvestToInventory -> 18% quantity haircut + dockage -> bin. -> observation (buildObservation) -> ledger/NAV (postLedgerEntry, scoreFarmRun) -> invariants (assertStateInvariants)

## Source-verified specifics and gaps

- The soybean mismatch is not a mere warning: the order is refused by default, and if acknowledged the 18% field loss is applied to the lot quantity through `headerMismatchOutcome`.
- The loss is stamped on the lot and applied once; the lot carries its crop identity.

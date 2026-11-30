# Gate 8 — Valued and refused correctly

Every canola outlet must consume the same grade, moisture, shatter and specialty truth; no caller label may upgrade a lot or add a legume credit.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Spot, contract, `canola_oil` IP, donation and crush sales take the persisted lot, not caller price/grade | `tools/registry.ts#TOOL_REGISTRY`, `engine/market-sale-paths.ts#settledLotPriceCents` |
| Registration/availability predicate | Sale tools read `hasStateSignedBuyer` from state contracts, never from a caller flag | `engine/market-sale-paths.ts#contractSaleRefusal`, `engine/timing-curves.ts#contractSaleMode` |
| Handler | Harvest report carries grade, moisture, dockage and `contractSettlementMode` into the ticket | `engine/crop-completion-harvest.ts#applyHarvestCompletion`, `engine/elevator.ts#settlementTicketForLot` |
| Engine mutation | Grade/moisture haircuts apply through `qualityAdjustedPriceCents`; zero-quote lots are refused | `engine/market-sale-paths.ts#settledLotPriceCents`, `engine/market-sale-paths.ts#unsellableCropRefusal` |
| Scheduler/Night caller | Night shrink and `advanceStoredCropQuality` degrade the lot before any sale reads it | `engine/market-system.ts`, `engine/crop-quality.ts#advanceStoredCropQuality` |
| Persisted state | Lot `grade`, `moisturePct`, `storageLossPct` and `programmeId` are state truth | `engine/state/storage-state.ts` |
| Observation/alert | `CONTRACT_FALLBACK_APPLIED` notice discloses the 0.8x fallback; sample-grade alerts disclose refusal | `engine/observe.ts#buildObservation` |
| Recovery action | None — refusal is terminal for the lot at that outlet; only paid reconditioning changes truth | `engine/drying.ts#estimateDrying` |
| Buyer/disposal gate | Unsigned canola takes 0.8x `spot_fallback` (canola is not sale-strict); IP premium needs filed oil evidence | `engine/timing-curves.ts#contractSettlementMode`, `engine/timing-curves.ts#CONTRACT_FALLBACK_FACTOR`, `engine/specialty-contracts.ts#identityPreservedSettlementCents` |
| Ledger/NAV settlement | `buildSettlementTicket` posts the settled cents once; zero-price refusals post no cash | `engine/elevator.ts#buildSettlementTicket`, `engine/ledger.ts#postLedgerEntry` |

Caller-proofing is source-verified: `settledLotPriceCents` ignores caller price/label, the `canola_oil` programme (`specialty-contracts.ts:877`) requires filed oil-quality evidence and pays only the failed-lot/commodity quote otherwise, and the legume boundary holds on both surfaces — no N credit (`crop-zones.ts#LEGUME_N_CREDIT_LB_AC` has no canola entry) and no +2% quality bonus (`crop-quality.ts#rotationQualityCreditEligibleSuccessor` returns false for canola).

Verdict: Fully functional. Evidence class: source-verified.

# Stage 7 — Safety and compliance analogue: delivery and food-safety gates

**Verdict: Not functional.** The co-op delivery outlet has no grade, moisture or residue gate and pays raw spot, while `sell_spot` applies the full gate set.

## Evidence matrix

| Claim | Evidence class | Source symbol (file:line) | Gate / result |
|---|---|---|---|
| Contracted deliveries respect grade, moisture and residue gates like any other outlet | source-verified (false) | `deliver_to_coop` checks only `unit === 'bu'`, bushels and membership (`tools/registry/community.ts:174-204`); `sell_spot` checks severe moisture, shrink, drying, lien, certification and buyer standing (`tools/registry/markets-tool-sell-spot.ts:93-395`) | Effective / fail (OB-CR-02) |
| Quality failure produces a real dock or refusal | source-verified (false for co-op) | `sellSpotLot` accepts any caller price ≤ 2× authoritative quote (`engine/markets.ts:697-705`); `buildSettlementTicket` dockage lines (`engine/elevator.ts:755-808`) and `gradeDiscountFromPriceCents` (`engine/market-sale-paths.ts:48`) are not invoked by `deliver_to_coop` | Effective / fail (OB-CR-02) |
| Delivery obligations and traceability persist and are observable | source-verified (partial) | `neighbourSaleBlock` enforces withdrawal/traceability for honey and `processed_*` goods (`community.ts:203-260`); `deliver_to_coop` does not call it; `record_chain_audit` produces traceability | Observable / partial |
| A rejected lot does not become cash | source-verified | All `deliver_to_coop` rejections return before `sellSpotLot` and before patronage postings (`community.ts:171-215`) | Executed / pass |

## Full end-to-end trace

1. **Public tool/action + exact schema.** `deliver_to_coop` (phase `M/A/E`, `lotId`, `bushels`); `sell_spot` (phase `E`, `crop`, `lotId`, `buyer`, `deliveryDay`, `deliverySlot`, `moisturePct` inputs, engine price enforced); `record_chain_audit`; `manage_bees action:harvest honey`; `dry_lot`/drying tools.
2. **Registration/availability predicate.** `communityToolEntries` (`community.ts:95`) and `sellSpotToolEntries`; `TOOL_REGISTRY` duplicate check (`registry.ts:434`); phase gating `E` for `sell_spot` vs `M/A/E` for co-op delivery.
3. **Handler.** `deliver_to_coop` calls `marketPrice` (`community.ts:205-208`) then `sellSpotLot(..., dryingFeeCents = 0, paidQuantity = bushels, memo)` (`:216-226`). It does not read `lot.moisturePct`, `lot.grade`, residues, withdrawal clocks or `neighbourSaleBlock`.
4. **Engine mutation.** `sellSpotLot` consumes the lot and posts cash/crop_sales (`markets.ts:719-759`); `deliver_to_coop` additionally posts patronage and equity. No dockage line is produced.
5. **Scheduler/Night caller.** None for the delivery itself; food-safety withdrawal clocks advance in their own Night passes, and `neighbourSaleBlock` reads them at sale time for other outlets.
6. **Persisted state + invariants.** `inventory[].grade`, `moisturePct`, `qualityIndex`, `settledValueFactor`; withdrawal state in `livestock`/apiary; `assertStateInvariants` validates food-safety record shapes but not that a co-op delivery honored them.
7. **Observation/alert.** `sell_spot` returns rejection codes for severe moisture and enabling tools (`markets-tool-sell-spot.ts:299-345`); `deliver_to_coop` returns only `INVALID_SALE` when no price exists, with no quality reason.
8. **Ledger/NAV settlement.** Gross sale at full spot plus patronage; no `storage`/dockage debit, no `buildSettlementTicket` net, no withheld cash for non-conforming grain.
9. **Exact source symbols.** `tools/registry/community.ts#deliver_to_coop`, `tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries`, `engine/markets.ts#sellSpotLot`, `#spotQuoteForLot`, `engine/market-sale-paths.ts#gradeDiscountFromPriceCents`, `#settledLotPriceCents`, `engine/elevator.ts#buildSettlementTicket`, `#elevatorMoistureDisposition`, `engine/community.ts#neighbourSaleBlock`, `engine/food-safety.ts#matchingWithdrawalActive`.
10. **Evidence class.** Source-verified; runtime not re-probed.

## Stage conclusion

Wet, low-grade or residue-tainted grain can be delivered to the co-op at full spot and still earn patronage, while the same lot at `sell_spot` would be dried, docked, regraded or refused. This is both a compliance gap and an economic exploit.

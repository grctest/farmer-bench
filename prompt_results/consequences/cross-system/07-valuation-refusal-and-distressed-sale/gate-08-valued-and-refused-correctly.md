# Gate 08 — Valued and refused correctly

Gate 8 requires that every outlet consumes the same grade, condition, withdrawal, quarantine, safety and standing truth.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Lot price | Settled lot price consumes grade, standing and quote | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` |
| Grade discount | Grade discount derives from persisted grade | `src/farmbench/engine/market-sale-paths.ts#gradeDiscountFromPriceCents` |
| Ticket | Settlement ticket prices moisture and dockage | `src/farmbench/engine/elevator.ts#buildSettlementTicket` |
| Saleable | Saleable assertion fails closed on unsound lots | `src/farmbench/engine/elevator.ts#assertLotSaleable` |
| Contract | Contract refusal fires before price on missing terms | `src/farmbench/engine/market-sale-paths.ts#contractSaleRefusal` |
| Unsellable | Unsellable-crop refusal fires on condemned lots | `src/farmbench/engine/market-sale-paths.ts#unsellableCropRefusal` |
| Bushel | Bushel-only block stops unit mismatches | `src/farmbench/engine/market-sale-paths.ts#bushelOnlyLotBlock` |
| Standing block | Standing block returns suspension before quote | `src/farmbench/engine/buyer-standing.ts#buyerStandingBlock` |
| Livestock gate | Livestock gate refuses standstill, quarantine and withdrawal | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` |
| Attestation | Caller price and grade are discarded | `src/farmbench/runner/tool-validation.ts#callerAttestationIgnoredArgs` |

Verdict: Pass

Evidence class: source-verified

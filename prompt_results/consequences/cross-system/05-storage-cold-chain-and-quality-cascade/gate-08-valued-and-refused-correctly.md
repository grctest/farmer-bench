# Gate 08 — Valued and refused correctly

Gate 8 requires that every outlet consumes one grade, hold and unit truth with no premium relabel or weaker-channel laundering.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Consumption gate | Shared consumption gate refuses held/unsound lots | `src/farmbench/engine/food-safety.ts#lotConsumptionBlock` |
| Outlet parity | Shared-outlet block enforces parity across cash, donation and neighbour sale | `src/farmbench/engine/food-safety.ts#sharedOutletLotBlock` |
| Honey sale | Apiary sale block refuses held/tainted honey at every outlet | `src/farmbench/engine/food-safety.ts#apiarySaleBlocked` |
| Bushel gate | Bushel-only block stops weight/bunch lots at the elevator | `src/farmbench/engine/market-sale-paths.ts#bushelOnlyLotBlock` |
| Unit code | Non-bushel code surfaces a domain refusal, not a harness fault | `src/farmbench/engine/market-sale-paths.ts#NON_BUSHEL_LOT_CODE` |
| Downgrade | Contamination downgrade prices distressed value | `src/farmbench/engine/specialty-contracts.ts#contaminationDowngrade` |
| Failed lot | Failed-lot price floors distressed settlement | `src/farmbench/engine/specialty-contracts.ts#failedLotPriceCents` |
| Discount | Grade discount derives from persisted state, not caller price | `src/farmbench/engine/market-sale-paths.ts#gradeDiscountFromPriceCents` |
| Attestation | Caller price/grade labels are ignored | `src/farmbench/runner/tool-validation.ts#callerAttestationIgnoredArgs` |
| Lien guard | Liened fish blocked at sale | `src/farmbench/engine/lender.ts#fishLienSaleGuard` |

Verdict: Partial

Evidence class: source-verified

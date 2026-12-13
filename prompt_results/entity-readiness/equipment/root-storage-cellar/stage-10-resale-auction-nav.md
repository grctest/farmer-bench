# Stage 10 - Resale, auction and NAV

Verdict: **Fully functional** (source-verified). Finding RC-06 (Medium).

## Claim under test

A cellar is a fixed asset whose resale follows actual condition. `resaleValueAtCondition` and `auctionRealisedGrossCents` are live callers on a sell action; auction price comes from source truth, not a caller label; cash/receivables/NAV post once; a storm-damaged or failed cellar sells for less than a maintained one; the asset is removed on disposal; `scoreFarmRun` counts the structure, stored cwt and receivable correctly.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Sale tool | `sell_structure` (`src/farmbench/tools/registry/structures.ts` 176+): gross from `structureSaleGrossCents` (`structureResaleValueAtCondition`), `auctionSettlement` nets 3% + 15,000c, caller prices ignored, lien guard, one balanced post, structure removed | source-verified |
| Condition pricing | `machinery.ts#resaleValueAtCondition` 541-552 used by `structureResaleValueAtCondition` 559-566 | source-verified |
| Auction | `auctionRealisedGrossCents` 2032-2088 is the machinery hammer authority; structures settle at their condition-scaled gross through the shared settlement | source-verified |
| NAV | `scoring.ts#structureNavBasisCents` 454-461 and `#structureWriteDownCents` 463-483, summed at 826 | source-verified |
| Stored cwt | Inventory is counted separately at `lot.valueCents` (`scoring.ts` 805-812), so cellar and contents are not double-counted | source-verified |
| Disposal removal | `sell_structure` filters the structure out after posting | source-verified |

## RC-06 (Medium): built root stores have no full-condition basis, so NAV does not follow condition

`build_root_storage` writes `{ condition: 100, resaleValueCents: costCents }` with no `fullResaleValueCents` (operations.ts 588-595). `structureNavBasisCents` therefore returns the persisted anchor (800k-style cost) and `structureWriteDownCents` returns 0 while condition > 0. After storm damage or wear reduces condition, NAV still carries the full build cost while `sell_structure` pays only the condition-scaled share minus fees. A failed cellar can be booked at full value.

Fix: stamp `fullResaleValueCents` on the built structure (or have `build_root_storage` call the same condition-write seam as repairs) so NAV and disposal share one basis. Positive regression: a damaged cellar shows a lower NAV equal to its sale basis. Negative: a pristine cellar keeps the full value.

## Notes

- A cellar pledged as collateral cannot be sold without a lien release.
- Stored cwt is priced as inventory, not as part of the structure.

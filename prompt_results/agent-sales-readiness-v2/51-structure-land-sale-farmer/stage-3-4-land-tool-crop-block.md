# Stages 3-4 - Land sale tool and growing-crop block

## Stage 3 - Land sale tool
Call `sell_land` from `leases.ts`; confirm it is exposed and reachable through
the dispatcher.

| Gate | Evidence | Class |
|---|---|---|
| Tool | `sell_land` (`tools/registry/leases.ts:993`) | source-verified |
| Registered | `leasesToolEntries` (`tool-leases` registry group) | source-verified |
| Phase | `phase: 'M/A/E'` (`leases.ts:996`) | source-verified |
| Owned only | `held.tenure !== 'owned'` → `VALIDATION_ERROR` (`leases.ts:1023-1029`) | source-verified |
| Lien gate | `lienSaleGuard` (`leases.ts:1008-1022`) | source-verified |
| Engine quote | `parcelSaleQuoteCents` + `revaluedLandQuoteCents` (`leases.ts:1080-1091`) | source-verified |
| Caller price ignored | `salePriceCents`/`costBasisCents` collected into `ignoredArgs` and reported (`leases.ts:1030-1038,1181-1186`) | source-verified |

**Result: fully functional.**

## Stage 4 - Growing-crop block
Verify a parcel under a growing crop is rejected explicitly rather than
silently.

| Gate | Evidence | Class |
|---|---|---|
| Predicate | `standBlocksLandSale = stage !== 'failed' && valuation.kind !== 'perennial'` (`leases.ts:216-221`) | source-verified |
| Applied | `leases.ts:1039-1044` | source-verified |
| Explicit code | `PRECONDITION_FAILED` with `rejectionCode: 'CROP_STAND_BLOCKS_SALE'` (`leases.ts:1047-1065`) | source-verified |
| Recovery named | `enablingTool: 'terminate_crop'`, `alternativeEnablingTool: 'harvest_field'`, with enabling args (`leases.ts:1056-1064`) | source-verified |
| Cleared stands reported | `clearedStands` on success (`leases.ts:1067-1076,1187`) | source-verified |

**Result: fully functional.** The rejection is explicit, names the blocking
field and stand stage, and gives two recovery tools. A perennial stand or a
failed stand does not block.

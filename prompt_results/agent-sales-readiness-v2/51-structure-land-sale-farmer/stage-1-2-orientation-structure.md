# Stages 1-2 - Orientation and structure sale

## Stage 1 - Orientation
Does `buildObservation` surface parcels, structures, growing crops and any sale
tool before a decision?

| Gate | Evidence | Class |
|---|---|---|
| Owned parcels with quote/basis/net cash | `observe-views.ts:1333-1356`, `enablingTool: 'sell_land'` (`:1354`) | source-verified |
| Structures with resale/condition | `observe-views.ts:1357-1365`, `enablingTool: 'get_structure_status'` | source-verified |
| Machines | `observe-views.ts:1366-1374` | source-verified |
| Growing crops | carried on `field.cropStand`; the sale block reads it (`leases.ts:1039-1066`) | source-verified |

Note: the structures slice points at the read tool `get_structure_status`, not
`sell_structure`, so the actual sale tool is not advertised next to the asset.

## Stage 2 - Structure sale
Search the dispatcher for a dedicated structure sale tool; record whether none
exists and what that blocks.

| Gate | Evidence | Class |
|---|---|---|
| Tool exists | `sell_structure` (`tools/registry/structures.ts:137`) | source-verified |
| Registered | `structuresToolEntries` in the machinery/operations group (`tool-plumbing.md:109`) | committed-artifact |
| Phase | `phase: 'M/A/E'` (`structures.ts:140`) | source-verified |
| Engine quote | `structureSaleGrossCents` → `structureResaleValueAtCondition` (`structures.ts:122-129`) | source-verified |
| Price args ignored | `IGNORED_STRUCTURE_PRICE_ARGS` + `IGNORED_STRUCTURE_TRANSPORT_ARGS` echoed (`structures.ts:191-194`) | source-verified |
| In-use gate | `structureInUse` → `PRECONDITION_FAILED` with enabling tool (`structures.ts:164-175`) | source-verified |
| Lien gate | `lienSaleGuard` → `SALE_REQUIRES_LIEN_RELEASE` (`structures.ts:176-190`) | source-verified |
| Settlement | `auctionSettlement(gross, AUCTION_TRANSPORT_CENTS)` (`structures.ts:195-199`) | source-verified |
| Ledger | cash debit / structures credit / gain / loss (`structures.ts:200-253`) | source-verified |
| Asset removed | `structures.filter(...)` (`structures.ts:254-256`) | source-verified |

**Result: fully functional.** The premise that no structure sale tool exists is
stale. The one economic issue is the NAV-vs-sale basis gap (finding LS-2).

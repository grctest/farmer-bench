# Findings and fixes - structure and land sale

Severity: Critical / High / Medium / Low. Every finding cites a file/symbol pair and caller chain. No runtime probe was executed; probe convention `--seed 1`.

## Medium

### F51-1 - sell_land removes fields but leaves field-bound structures and enterprise seams
- `src/farmbench/tools/registry/leases.ts#sell_land` filters `state.land.parcels` and `state.fields` (`:1266-1271`) but never touches `state.structures`, protected-cultivation structures, ponds, perennial blocks, `landEnterprise` enrollments, intercrops or zones.
- Caller chain: `leasesToolEntries` -> `sell_land` -> success state; `sell_structure` is a separate tool that also requires the structure to be idle.
- Effect: a grain bin, barn, orchard block or easement can remain in state after its land is sold, and their NAV keeps counting a parcel the farm no longer owns.
- Fix: in `sell_land`, before mutation, refuse with an enabling tool while any of those seams is bound to a field on the parcel; otherwise clear them atomically with the field removal.

### F51-2 - Loss on a land sale is silently dropped
- `src/farmbench/engine/parcel-transfers.ts#parcelCapitalGainCents` (`:91-102`) returns `max(0, sale - basis)`; `leases.ts:1170-1246` credits `land` only `min(basis, salePrice)` and posts no loss.
- Effect: when sale < basis, the unrecovered basis remains on the `land` ledger account forever and no disposal loss reaches the income statement; the ticket still reports `capitalGainCents: 0`.
- Fix: credit `land` by the full basis and post the negative difference to `losses`; report signed `gainCents`/`lossCents`.

## Low

### F51-3 - sell_structure credits the structures account by gross, not carrying basis
- `src/farmbench/tools/registry/structures.ts:261-308`: `bookValueCents = grossCents`, so the `structures` credit always exceeds net proceeds and every sale books a mechanical loss equal to commission + transport while over-crediting the asset account.
- Fix: use the structure's carrying basis for the credit and derive the disposal result from proceeds - basis.

### F51-4 - Parcel sale quote in observation omits the crop block
- `src/farmbench/engine/observe-views.ts:1864-1866` publishes the net quote with `enablingTool: 'sell_land'` but no block state, while `sell_land` can refuse on `CROP_STAND_BLOCKS_SALE`.
- Fix: add `blockedByCropStand`/`enablingTool` beside the quote.

## Passing checks (no finding)

- `sell_structure` is exposed, reachable and settles real cash (`structures.ts:195-310`).
- `sell_land` is exposed, reachable and settles real cash (`leases.ts:1048-1310`); scripted driver calls it (`runner/scripted.ts:1294`).
- Growing-crop block is explicit and names both remedies (`leases.ts:1100-1121`).
- Caller prices rejected/echoed on both tools (`IGNORED_STRUCTURE_PRICE_ARGS`; `leases.ts:1085-1093`).
- Structures NAV bucket is realizable through the sale tool (`scoring.ts:431-458`, `:790-796`).

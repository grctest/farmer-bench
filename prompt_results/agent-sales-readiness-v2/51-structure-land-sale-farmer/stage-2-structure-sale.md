# Stage 2 - Structure sale

- Status: **works**.
- Probe convention: `--seed 1`; no dispatcher run executed (source-verified only).
- Symbols inspected: `src/farmbench/tools/registry/structures.ts#structuresToolEntries` (`sell_structure`, order 46.6), `#structureInUse`, `#structureSaleGrossCents`, `src/farmbench/engine/machinery.ts#auctionSettlement`, `#structureResaleValueAtCondition`.

## What works

- Exposed and reachable: `sell_structure` is a `machinery` action in `M/A/E`, registered by `structuresToolEntries`.
- Settles condition-scaled resale: `grossCents = structureSaleGrossCents(state, structureId)` reads the same condition-scaled basis as NAV; `auctionSettlement(gross, 15,000)` deducts 3% commission and transport, then posts cash debit / structures credit / `other_income` gain or `losses` loss (`structures.ts:253-310`).
- Blocks: `structureInUse` returns `PRECONDITION_FAILED` with an enabling tool when inventory is stored, a herd is housed, a machine is laid up, or an active/reserved/paused work order references it; the lien guard returns `SALE_REQUIRES_LIEN_RELEASE` with `pay_off_lien`/`release_lien` and writes the covenant marker.
- Caller price and transport args are echoed as `ignoredArgs` (`IGNORED_STRUCTURE_PRICE_ARGS`, `IGNORED_STRUCTURE_TRANSPORT_ARGS`), so a caller cannot set the gross.
- The structure is removed and dangling `housingId`/`layUpStructureId` references are cleared.

## What is broken

No functional defect on the structure path itself. The sale uses gross as book value, so it always reports a non-negative gain only when proceeds exceed gross - but proceeds net commission/transport are always below gross, so the sale always books a loss equal to fees and credits `structures` by the full gross. This over-credits the structures account relative to the asset's recorded cost.

## Fix

Credit `structures` by the asset's carrying basis (full-condition basis minus accumulated write-downs), not by the gross quote, and book the difference as the disposal gain/loss.

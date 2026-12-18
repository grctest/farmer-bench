# Stage 10 — Resale, auction and NAV

**Stage verdict: Partially functional.** `sell_structure` prices from the engine condition-scaled basis, ignores caller prices, removes the asset, posts one balanced ledger entry and is guarded against selling a bin that still holds grain. `resaleValueAtCondition` is a live sale caller. Structure sales use deterministic `auctionSettlement` rather than the seeded `auctionRealisedGrossCents`, so there is no auction market noise on the bin.

Persona: seed `gb-audit-2026` (analysis lens), standard ruleset, opening state, 365-day horizon. No runtime probe.

## Evidence matrix

| Claim | Source symbol | Evidence class |
|---|---|---|
| `resaleValueAtCondition` live in structure sale | `machinery.ts#resaleValueAtCondition:506-518`, `#structureResaleValueAtCondition:527-532`; `structures.ts#structureSaleGrossCents:176-183, 249` | source-verified |
| Gross at condition 70 equals published 800,000c anchor | `scenario.ts:785-787`; `assetFullConditionValueCents:492-498`; `structureResaleValueAtCondition:527-532` | source-verified + source-derived arithmetic |
| Caller price args ignored and echoed | `structures.ts:245-248` with `IGNORED_STRUCTURE_PRICE_ARGS` | source-verified |
| Auction fees/transport from engine constants | `machinery.ts#auctionSettlement:2106-2125` | source-verified |
| Structure removed; cash/structures/other_income/losses post once | `structures.ts:260-306, 307-309` | source-verified |
| Bin holding inventory cannot be sold | `structures.ts#structureInUse:96-105` → `PRECONDITION_FAILED` (`:218-229`) | source-verified |
| Double sale blocked by UNKNOWN_STRUCTURE after removal | `structures.ts:208-216` | source-verified |
| Scoring counts structures, stored lots, receivables | `scoring.ts:771-811, 842-858` | source-verified |
| Seeded auction helper exists but is used for machines, not structures | `machinery.ts#auctionRealisedGrossCents:1954-2010`; callers `tools/registry/machinery-auction.ts:214`, `quotes.ts:559` | source-verified |

## Complete trace

- **Exposed.** `sell_structure` (machinery domain) and `build_structure` are provider-visible (`structures.ts:187-193, 360-...`) — source-verified.
- **Reachable.** `sell_structure` requires the structure to exist, hold no inventory, back no work order/energy site/digester and clear any lien (`structures.ts:208-244`) — source-verified.
- **Executed.** `grossCents = structureSaleGrossCents(state, id)`, `auctionSettlement(gross, AUCTION_TRANSPORT_CENTS)` → `netCents` (`structures.ts:249-254`) — source-verified.
- **Effective.** Cash rises by net proceeds; `structures` account is credited book value; gain/loss posted; structure removed from `state.structures` (source-verified). A maintained bin prices above a storm-damaged one because gross scales with `condition` (`machinery.ts:508-517`) — source-verified.
- **Observable and recoverable.** `get_structure_status` publishes resale and condition (`infrastructure.ts:475-500`); `PRECONDITION_FAILED` with `manage_storage` when in use, `SALE_REQUIRES_LIEN_RELEASE` with `pay_off_lien`/`release_lien` for liens (`structures.ts:218-244`) — source-verified.
- **Settled and durable.** One `postLedgerEntry` for the whole sale (`structures.ts:298-306`); NAV recomputes from the removed structure and remaining inventory at scoring (source-verified).
- **Repeatable and economical.** A second sale returns `UNKNOWN_STRUCTURE` (source-verified). Economics not probed.

## Gaps / notes

**GB-AUCTION-NOISE (Low).** The prompt expects `auctionRealisedGrossCents` to be a live caller of a sell action for the bin. It is live for machine auctions (`machinery-auction.ts:214`, `quotes.ts:559`) but `sell_structure` uses deterministic `auctionSettlement` (commission + flat transport, no seeded noise). The bin's realised gross is therefore condition × 800,000 with a fixed 3% haircut and transport, not a market draw. See [findings-and-fixes.md](findings-and-fixes.md).

**GB-OPEN-RESALE (Medium, historical) resolved.** The published 800,000c is the condition-70 gross anchor, and `structureSaleGrossCents` returns exactly that at condition 70, with the write-down applied once at sale via fees. Not re-reported as open.

Back to the [index](README.md).

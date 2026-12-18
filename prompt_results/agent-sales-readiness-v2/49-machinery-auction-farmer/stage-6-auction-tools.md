# Stage 6 - Auction tools

Question: call `auctionToolEntries` entries through the dispatcher; confirm the
engine-derived quote is authoritative and a caller-supplied price is rejected.

Design docs for this stage: `lat.md/tool-catalog.md#Machinery and labor` (the
machinery/repair/auction group), `lat.md/tool-domains.md#Registry groups` (how
entries assemble and gate), `lat.md/tool-plumbing.md#Machinery and operations
tools` (machinery registry split) and
`lat.md/machinery-labor.md#Acquisition and auctions` (the settlement contract).

## Registered entries

`src/farmbench/tools/registry/machinery-auction.ts#auctionToolEntries`:

| Order | Tool | Phase | Action | Handler result codes |
|---|---|---|---|---|
| 45.5 | `list_machine_auction` | `M/A/E` | `list_auction` | `OK`, `UNKNOWN_MACHINE`, `LEASED_MACHINE`, `MACHINE_IN_USE`, `ALREADY_LISTED`, `AUCTION_LIMIT_EXCEEDED`, `VALIDATION_ERROR` |
| 45.6 | `settle_machine_auction` | `M/A/E` | `settle_auction` | `OK`, `UNKNOWN_LISTING`, `AUCTION_CLOSED`, `NEEDS_RELIST`, `UNKNOWN_MACHINE`, `MACHINE_IN_USE`, `SALE_REQUIRES_LIEN_RELEASE` |
| 45.7 | `relist_machine_auction` | `M/A/E` | `relist_auction` | `OK`, `UNKNOWN_LISTING`, `AUCTION_STATE`, `UNKNOWN_MACHINE`, `LEASED_MACHINE`, `MACHINE_IN_USE`, `SALE_REQUIRES_LIEN_RELEASE`, `VALIDATION_ERROR` |

They are spread into `machineryToolEntries` (line 1607), so they are part of the
single `TOOL_REGISTRY` and all three are provider-visible (not placeholders).

## Dispatcher probe (`--seed 1`)

- `list_machine_auction { machineId }` -> `OK` with `listing`,
  `dealerQuote`, `reserveBasis: "gross"`, `ignoredArgs: []`.
- `settle_machine_auction { listingId }` -> `OK`, sale or reserve failure as
  described in stages 3-5.
- `relist_machine_auction { listingId }` -> `OK`, `relistFeeCents: 0`.
- `list_machine_auction { machineId, priceCents: 1 }` ->
  `VALIDATION_ERROR`; the response still echoes `ignoredArgs: ["priceCents"]`.
  No price argument is authoritative: the hammer is always
  `auctionRealisedGrossCents(...)`.
- Reserve is the one caller-supplied number accepted, and it only gates the
  engine hammer: `reservePriceCents` is validated as a non-negative safe integer
  and compared with `auctionMeetsReserve`.

## `MACHINE_IN_USE`

`list`, `settle` and `relist` each call
`src/farmbench/engine/scheduler/work-orders.ts#boundMachineIds(state.workOrders)`
(`machinery-auction.ts` lines 57, 181, 445). `boundMachineIds` filters
`orderHoldsMachine`, and `RESOURCE_HOLDING_STATUSES` is
`reserved | active | paused_weather | paused_operator | paused_zone_blocked`
(lines 1759-1765, 1798-1802). So a machine bound to a live order is blocked with
code `MACHINE_IN_USE` and `enablingTool: "cancel_work_order"`.

## Other gates actually present

- Leased machine: `LEASED_MACHINE` on list/relist; settlement does not re-check
  `leased` (it cannot become leased mid-listing through any tool).
- Lien: checked on settle and relist (`lienSaleGuard`), **not on list**
  (F49-08).
- Bound work order: checked on all three.
- Open auction: `ALREADY_LISTED` while a listing is `open`, `relisted` or
  `not_sold`; the 32-record array cap is checked next (F49-03).
- Community equipment loan: **not checked**; the dispatcher rejects the
  settlement as `VALIDATION_ERROR / INVARIANT_VIOLATION` after the handler
  returns (F49-07, probed).

## The quote tool

`get_auction_quote` (`quotes.ts#getAuctionQuote`, order 74.8) is the engine's
pre-listing quote for both machinery and livestock. Through the dispatcher it
accepts none of `machineId`, `machine_id`, `head`, `speciesId`; an empty call
returns the default livestock quote. It is registered and visible, but not
usable for either of its documented modes (F49-01).

## What works

- All three auction verbs are exposed, phase-gated and dispatchable.
- Caller price labels are rejected at the boundary and never reach the hammer.
- The engine hammer, reserve check and settlement are the only authorities.

## What is broken or missing

- `get_auction_quote` input surface (F49-01).
- No listing visibility after failure/relist (F49-03).
- No lien check at listing time (F49-08).
- `dealerQuote` in every auction result describes a randomly recommended
  catalog machine, not the machine being sold (probe: `skid_loader` with
  `usedPriceCents: 1,575,000` while the listed utility tractor hammered at
  `934,384`) (F49-09).
- `NEEDS_RELIST` carries no `enablingTool`, even though
  `src/farmbench/engine/observe-alerts.ts` maps `NEEDS_RELIST` to
  `relist_machine_auction` (F49-12).
- Open community equipment loan is a raw invariant failure (F49-07).

## Verdict

**Partial.** The three auction verbs are live and authoritative; the supporting
quote and recovery surface is not.

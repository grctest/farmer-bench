# The processing-and-auction-market farmer

## Verdict

Playable with manual fallback - processor, auction, cull and settlement tools all exist in the session surface, but Guided Farm offers only a generic livestock sale, with no auction, processor delivery, weight advice, slot calendar or net-proceeds comparison, so outlet discipline is a Manual exercise.

## Player loop

Find sale-ready head and read their gate clocks (withdrawal, quarantine, standstill, certificate), check remaining processor slots and auction conditions, weigh/condition the animals, route each lot to the better net outlet, settle cash or receivables, and repeat. Success is realized net proceeds per head across a second sale cycle, not gross bids.

## Required actions

- Orientation: `get_observation`, `get_herd_status`, `get_processor_queue`, `get_livestock_movements`, `manage_markets action=weight`
- Processor: `send_to_processing`, `manage_livestock action=processor_delivery`, `process_livestock`, `sell_product`
- Auction/cull: `manage_livestock action=auction`, `cull_livestock`, `get_auction_quote`, `get_cull_quote`
- Gates: sale outlets plus `manage_livestock action=standstill_status`
- Transport: `haul_load`, `manage_markets`
- Settlement reads: `get_inventory`, `get_finance`, `get_nav_breakdown`

## UX coverage

| Action | Guided Farm | Manual | AI | Gap |
| --- | --- | --- | --- | --- |
| Processor queue / slots | No | Yes | Automated | No slot calendar; raw output only |
| Movement / gate clocks | No | Yes | Automated | No per-herd gate badge or release date |
| Weight advice | No | Yes | Automated | Advisory text only, no weight curve or timing view |
| Send to processing | No | Yes | Automated | No Guided action; no pen picker |
| Processor delivery | No | Yes | Automated | Only generic `sell` is Guided |
| Auction sale | No | Yes | Automated | No bid/reserve/fee preview before commit |
| Cull livestock | No | Yes | Automated | No cull action in Guided |
| Process livestock | No | Yes | Automated | No carcass/inventory outcome view |
| Sell product | Partial | Yes | Automated | No product/quantity inputs rendered in Guided |
| Auction/cull quote | No | Yes | Automated | Quotes are inbox text, not compared side by side |
| Transport welfare | No | Yes via `haul_load` | Automated | No transport hours/condition guard shown |
| Cash/receivables/NAV | Header only | Tool reads + inbox | Automated | No settlement ledger panel |

## Critical gaps

- The Guided catalog (`action-catalog.ts`) has no auction, processor, cull, weigh, queue, movement or transport action; `sell-livestock` is the only outlet and it calls `manage_livestock action=sell` with no head or outlet argument.
- No outlet comparison exists in either mode: `get_processor_queue`, `get_auction_quote` and `get_cull_quote` produce text entries in the inbox, and nothing computes processor net vs auction net after commission, yardage and shrink.
- Gate clocks (withdrawal, quarantine, arrival standstill, certificate) are not projected per herd; they appear only inside tool output. A player can commit stock and learn about a block from the rejection.
- Processor slots and pickup risk are not shown before committing. `get_processor_queue` must be invoked manually, and there is no calendar or capacity bar.
- Receivables and inventory lots are aggregated; `HoldingsCard` shows product totals, so a specific processed lot cannot be chosen for `sell_product` without reading raw inbox JSON.
- The Shop is unreachable and neither human form takes a seed, so a fixed-seed outlet experiment cannot be repeated.
- The AI cockpit cannot be told to run this routing policy; it runs a generic agent.

## Recommended UX

- Add a Market & Processing group: Check processor queue, Auction quote, Cull quote, Weigh herd, Send to processing, Deliver to processor, Auction livestock, Process livestock.
- Build an Outlet comparison dialog: pick herd/head, show gate status, auction net after fees/shrink, processor net and remaining slots, and let the player confirm one outlet.
- Show a processor slot calendar with used/remaining capacity per day and a pickup-risk badge.
- Add gate-clock badges (withdrawal, standstill, quarantine, certificate) to herd tiles and rows.
- Add a settlement card for cash, receivables and processed inventory with links to sell each lot.

## Priority

P1: outlet comparison, auction/processor Guided actions, and gate clocks. P2: slot calendar and settlement card. P3: transport welfare preview and seed input.

## Acceptance script

1. Start a farm with saleable livestock; open Manual and run `get_processor_queue`; confirm remaining slots are readable.
2. Run `get_auction_quote` and `get_cull_quote`; record both nets.
3. Stage `send_to_processing` for N head with a pickup day; submit and confirm the receivable and head change.
4. Advance to pickup day and confirm the receivable clears exactly once and cash matches.
5. Stage `manage_livestock action=auction` for another pen; confirm immediate cash and the commission line.
6. Try a blocked sale (active withdrawal or standstill); confirm rejection is non-destructive and names the enabling tool.
7. Sell a processed lot with `sell_product`; confirm inventory and cash both move. Repeat one cycle. Record that auction/processor routing is not reachable from Guided Farm.

## Core dependencies (out of scope)

- PA-01 remains open: `send_to_processing` never reads `herdId` and picks the first matching herd, so a specific pen cannot be routed even from Manual. PA-02/03 remain Low.
- Auction bid spread, processor daily capacity and transport welfare are engine rules.
- Sale-gate parity across outlets is a core invariant; the UI can only display its codes.

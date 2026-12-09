# The dairy-cull and replacement farmer

## Verdict

Playable with manual fallback - the buy-cull-replace tools all exist in the session surface, but Guided Farm only offers buy, generic sell, herd status and housing, with no cull quote, auction, processor, genetics or replacement signals, so turnover must be run from Manual.

## Player loop

Read each herd's production, condition, SCC, cull class and value, decide which cows to cull and where to send them (auction, processor or direct sale), buy or rear replacements, respect arrival standstill and housing caps, refill the stalls, and repeat. Success is milk plus cull receipts minus replacement cost and empty-stall time, measured through cash, receivables and NAV.

## Required actions

- Orientation: `get_herd_status`, `get_genetics`, `get_processor_queue`, `get_livestock_movements`, `get_observation`
- Cull signals: `get_cull_quote`, `cull_livestock`, `manage_markets action=weight`
- Outlets: `manage_livestock action=auction|processor_delivery|sell`, `send_to_processing`, `process_livestock`, `sell_product`
- Replacement: `buy_livestock`, `create_housing`, `quarantine_herd`
- Enabling: `get_auction_quote`, `repair_machine`, `hire_worker`

## UX coverage

| Action | Guided Farm | Manual | AI | Gap |
| --- | --- | --- | --- | --- |
| Herd status | Yes | Yes | Automated | Shows species/head only; no cull class, SCC, dry state or value |
| Genetics / replacement target | No | Yes | Automated | No genetics card or replacement-rate readout |
| Cull quote | No | Yes | Automated | Quote is inbox text only; no value-vs-production comparison |
| Cull livestock | No | Yes | Automated | No Guided cull action at all |
| Auction / processor delivery | No | Yes | Automated | Only generic `sell` is Guided; no outlet choice or fee preview |
| Send / process livestock | No | Yes | Automated | No pen picker; `send_to_processing` ignores `herdId` and picks the first matching herd |
| Processor queue / slots | No | Yes | Automated | No slot calendar; only raw tool output |
| Sell product | Partial | Yes | Automated | `sell_product` renders no product/quantity fields in Guided |
| Buy replacement | Yes | Yes | Automated | Form shows dairy lactation controls; no price/age honesty hint |
| Housing | Yes | Yes | Automated | No cap or stall-occupancy view |
| Quarantine | Yes | Yes | Automated | No standstill countdown displayed |

## Critical gaps

- Guided Farm's catalog (`action-catalog.ts`) contains no `cull_livestock`, `send_to_processing`, `process_livestock`, `get_genetics`, `get_cull_quote`, `get_processor_queue`, `manage_markets` or `get_livestock_movements` action; turnover is limited to buy, sell-all and housing.
- `sell-livestock` submits `manage_livestock action=sell` with no head, animal ids or outlet, so a partial cull or outlet-specific sale cannot be expressed in Guided.
- There is no empty-stall or replacement-due signal anywhere: `HoldingsCard` aggregates herds by species and `FarmBoard` tiles show species/head, while `TurnContext` does not project per-herd cull class or stall capacity beyond housing.
- Outlet economics are invisible. `get_processor_queue` and `get_cull_quote` only produce inbox text; there is no auction-vs-processor net comparison, commission preview or pickup calendar.
- `buy_livestock` is the one strong Guided form, but it offers caller `lactating`/`lactationDay` at the fixed heifer price (`tool-form-overrides.ts`), which mirrors the open DC-01 core issue rather than warning the player.
- The Shop dialog is mounted but unreachable (`shopOpen` is never set true), so its Animals tab is dead.
- No seed input in either human session form; fixed-seed turnover experiments cannot be reproduced.
- The AI cockpit has no scenario, persona or replacement-policy input; it can only run a generic model.

## Recommended UX

- Add a Herd-turnover card per dairy herd: head, stalls filled/empty, cull class and quote, replacement due, dry/withdrawal state, and Buy/Cull/Sell buttons.
- Add a Cull dialog that shows the state-derived quote, lets the player compare auction, processor and direct outlets with fees/slots, and requires a reason.
- Add Send-to-processing and Auction actions with herd/pen pickers and a pickup-day field.
- Add a Replacement ladder to the Shop animals tab (open heifers, in-calf, lactating) with honest age/weight/lactation fields.
- Surface processor slots and receivables in the journal money tab.

## Priority

P1: cull quote + cull action, outlet comparison, and per-herd turnover card. P2: replacement ladder and processor slots. P3: stall/occupancy view and standstill countdown.

## Acceptance script

1. Start a dairy farm with at least one herd and open Manual.
2. Run `get_herd_status` and `get_cull_quote`; confirm the per-head quote appears in the inbox.
3. Stage `cull_livestock` for 1 head; submit and confirm head and NAV change and cash/receivable posts once.
4. Stage `manage_livestock action=auction` for a second head; confirm the bid net of fees is shown and differs from the cull quote.
5. Buy a replacement with `buy_livestock`; confirm housing cap is enforced and the new herd is quarantined with a standstill.
6. Attempt an early sale of the new herd; confirm the standstill rejection is non-destructive and names the release path.
7. Repeat steps 2-5 for a second turnover cycle. Record that steps 2-4 are impossible from Guided Farm alone.

## Core dependencies (out of scope)

- DC-01 remains open: `buyLivestock` accepts caller `lactating:true`/`lactationDay` at the fixed catalog heifer price, so a mid-lactation milker can be bought cheaply.
- Arrival standstill, housing caps and processor capacity are engine rules; the UI can only surface them.
- `send_to_processing` ignoring `herdId` (PA-01 in the processing persona) limits pen routing regardless of UI.

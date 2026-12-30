# Orientation

## Scope

Do observation and livestock reads expose the auction action, bid bands and reserve guidance?

## Verdict

**Broken.** The live auction action exists in the engine handler but is not surfaced by any
read an agent is given: not in `buildObservation`, not in `get_profit_levers`, not in the
`manage_livestock` tool description or action enum, not in `get_herd_status`, and not in the
weight-class `outlets` list. The one tool that does describe auction terms,
`get_auction_quote`, quotes a different price authority and points the agent at
`cull_livestock` instead of the auction action.

## What the docs promise

- `lat.md/tool-plumbing.md` — "`manageLivestockDepth` owns growth, reserves, genetics,
  auction and processor delivery."
- `lat.md/livestock-systems.md` (`Movement, processing, and reportables`) —
  `AUCTION_BASE_COMMISSION_BPS` is `200` with `150` cents/head yardage.
- `lat.md/livestock.md` (`Dairy and processing`) — "Cull and auction outcomes share the bid
  spread, commission, yardage and processor capacity".
- `lat.md/tools.md` — `buildObservation` projects fields, herds, work orders, alerts,
  deadlines, notices, postings and a bounded `opportunities` list.

## What the code and the probe show

| Surface | Expected | Observed | Source |
|---|---|---|---|
| `buildObservation(state)` | an auction opportunity or alert | no `auction` substring anywhere in the serialized observation | `src/farmbench/engine/observe.ts#buildObservation` |
| `get_profit_levers` | an auction lever | no `auction` lever; `herd` points at `manage_livestock` generically and `sell_cull` points at `send_to_processing` | `src/farmbench/engine/profit-opportunities.ts:140-170`, `:388-399` |
| `manage_livestock` description | names `auction` among actions | **does not mention `auction`** (also omits `processor_delivery`, `processor_queue`, `pen_cleaning`) | `src/farmbench/tools/livestock/livestock.ts:136` |
| `MANAGE_LIVESTOCK_ACTIONS` | includes `auction` | 31 actions, **no `auction`**; the constant has no consumer in `src/` | `src/farmbench/tools/livestock/registry-livestock.ts:3660-3692` |
| `manage_livestock` provider schema | action enum / reserve guidance | `action` is an unconstrained `string`; the schema advertises `reserveCentsPerHead` as an input even though the handler ignores it | `src/farmbench/tools/registry.ts:449#fallbackInputSchema` + `src/farmbench/tools/input-schema-fallbacks.ts:1594#fallbackArgKeysFor` |
| `manage_markets action=weight` outlets | includes the auction outlet | outlets are `send_to_processing`, `cull_livestock`, `manage_livestock action:'sell'` — **no auction** | `src/farmbench/tools/registry/market-rhythm.ts:335-355` |
| `get_auction_quote` (speciesId, head) | bid bands, reserve guidance, correct enabling tool | bids `[115,120,125]` on `referenceCentsPerHead: 120`, fee schedule 200 bps + 150¢, **`enablingTool: 'cull_livestock'`** | `src/farmbench/tools/registry/quotes.ts:568-650` |
| `get_herd_status` | auction/sale outlet hint | no auction or sale-outlet field | probe |

## Runtime probe (seed 1, day 1 morning)

```
ORIENT {"obsAuction":false,"leversAuction":false,"descAuction":false,
        "schemaHasReserveArg":true,"schemaActionEnum":null}
QUOTE  {"reference":120,"enablingTool":"cull_livestock",
        "bids":[115,120,125],
        "fees":{"commissionBps":200,"yardageCentsPerHead":150,...}}
```

The starter seed-1 herd is `H-001` (layer, 60 head, value 48,000¢). The live auction on the
same herd clears **538¢/head** (see [04-sale.md](04-sale.md)), so the quote's 120¢ reference
is 4.5× below the settlement and is derived from a different authority
(`defaultCullPriceCentsPerHead` instead of `auctionBookValueCentsPerHead`).

## What is missing for an AI agent

1. Nothing tells the agent that `manage_livestock action:"auction"` exists. The
   description is the primary discovery surface for a text-only agent, and it omits the
   action.
2. No reserve guidance is ever published: `AUCTION_RESERVE_FRACTION` (0.85) is a
   module-private constant applied inside the handler; the result does not echo the
   reserve that was used.
3. No bid bands are shown before a sale on the auction outlet.
4. `get_auction_quote` misdirects the agent to `cull_livestock`, a different outlet with a
   different settlement, and prices it off a different basis.

## Fixes

- Add `auction` (plus `processor_queue`, `processor_delivery`, `pen_cleaning`) to the
  `manage_livestock` description at `src/farmbench/tools/livestock/livestock.ts:136` and to
  `MANAGE_LIVESTOCK_ACTIONS` at `registry-livestock.ts:3660`.
- Point the `manage_livestock` entry at `MANAGE_LIVESTOCK_ACTIONS` so the provider schema
  publishes the enum instead of a free string.
- Make `get_auction_quote`'s livestock branch reuse
  `auctionBookValueCentsPerHead` + `auctionBidsForState` and return
  `enablingTool: 'manage_livestock'` with `enablingArgs: { action: 'auction' }`.
- Add an `auction` entry to the weight-class `outlets` list in
  `src/farmbench/tools/registry/market-rhythm.ts:335` and a profit lever in
  `src/farmbench/engine/profit-opportunities.ts`.
- Surface the engine reserve (`round(base × AUCTION_RESERVE_FRACTION)`) in the quote.

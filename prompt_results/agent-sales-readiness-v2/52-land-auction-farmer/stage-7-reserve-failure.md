# Stage 7 — Reserve failure

## Scope

Verify that a bid below reserve fails explicitly and does not mutate state.

## Source chain

- `bid_on_land_auction` checks the bid in this order
  (`src/farmbench/tools/registry/land-auctions.ts`):
  1. integer/positive check (~line 430) → `VALIDATION_ERROR`,
  2. cash-rent band check (~line 445) → `VALIDATION_ERROR`,
  3. below reserve (~line 471) → `AUCTION_BELOW_RESERVE` with
     `rejectionCode: 'BID_BELOW_ENGINE_RESERVE'` and
     `suggestedBidCents: reserveCents`.
- `settleLeaseAuction` also has its own `BELOW_RESERVE` branch
  (`lease-engine.ts` line 964) which is dead through the dispatcher because the
  registry returns first.
- Neither failing branch writes `state` (`state` is returned unchanged); the
  `landAuctions.lastAuction*` audit stamp is only written on a win.

## Runtime evidence (seed 1)

Probe: `probes/probe-rejections.seed1.ts`.

| Call | Result |
|---|---|
| `auction_crp_ready_sale` at day 125, bid 6,299,999 (< 6,300,000) | `AUCTION_BELOW_RESERVE`, `rejectionCode: "BID_BELOW_ENGINE_RESERVE"`, `suggestedBidCents: 6300000`, `gateReserveSource: "catalog_reserve"`, state unchanged (cash 10,000,000, parcels 1, lots 0) |
| `auction_hill_quarter_rent` at day 255, bid 24,400 (< 24,500) | `VALIDATION_ERROR` — "rent bid is outside the published cash-rent band", allowed 24,500–33,000, state unchanged |
| `auction_hill_quarter_rent`, bid 25,000 (≥ reserve, < top neighbour 26,563) | `AUCTION_OUTBID`, `BID_OUTBID_BY_NEIGHBOUR`, `suggestedBidCents: 26563`, state unchanged |
| `auction_crp_ready_sale` at day 1 | `AUCTION_NOT_OPEN` |
| unknown `auction_missing` | `UNKNOWN_AUCTION` |

## What works

- A below-reserve sale bid fails explicitly with the reserve and a suggested
  bid, and no state changes.
- An outbid bid fails explicitly, names the top neighbour and the suggested
  counter-bid, and does not mutate state.
- Window and unknown-lot guards behave.

## What is broken or missing for an AI agent

- **Medium — the below-reserve branch is unreachable for rent lots.** Because
  the gate reserve (24,500) equals the band floor (24,500), every
  below-reserve rent bid is caught first by the band check and returns
  `VALIDATION_ERROR` (`enablingTool: "create_lease"`) instead of
  `AUCTION_BELOW_RESERVE`. The agent is told to create a lease when it
  actually tried to bid.
- **Medium — the sale below-reserve message names the wrong authority.** With
  `gateReserveSource: "catalog_reserve"`, the response still says
  `rejectionCode: "BID_BELOW_ENGINE_RESERVE"` and `reason: "caller bid is
  below the engine-quoted reserve"`, while `engineQuoteCentsPerAcre` is 4,723.
- **Low — no state mutation is verified for the rent band rejection** because
  that path fires before any write; this is consistent with the probe (state
  unchanged).

## How to fix

- Move the `bidCents < reserveCents` check **before** the cash-rent band check
  in `bid_on_land_auction` so rent bids below the engine reserve always return
  `AUCTION_BELOW_RESERVE`.
- Choose `rejectionCode`/`reason` from `gateReserveSource`:
  `BID_BELOW_CATALOG_RESERVE` for sale lots and
  `BID_BELOW_ENGINE_RESERVE` for rent lots.
- Consider making the rent band check advisory (report a warning) rather than a
  hard `VALIDATION_ERROR` when the reserve already bounded the bid.


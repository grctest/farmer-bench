# 03 — Destination ranking

**Stage question:** does `rankHaulDestinations` have a live caller and actually
change the chosen buyer?

## Evidence class

- Source: `source-verified`
- Runtime: `runtime-probed`, seed `1` (`run/probe-haul.ts`,
  `run/probe-standing-price.ts`, `run/probe-matrix-edges.ts`)

## What the design intends

`lat.md/marketing-channels.md#Elevator and freight` says `rankHaulDestinations`
ranks a destination and `haul_load` / `schedule_delivery` / `sell_spot` are the
live capabilities.

## Live callers (resolved)

| Caller | File/symbol | Usage |
|---|---|---|
| `get_elevator_matrix` | `logistics.ts:952` (invoke) | ranks every destination for the matrix preview |
| `haul_load` | `logistics.ts:1108` | computes `ranked` and reports `rankedBuyerId`, but chooses the booked buyer first |
| `settle_elevator` | `logistics.ts:1671` | finds the buyer offer for premium/basis pricing |
| `sell_spot` | `src/farmbench/tools/registry/markets-tool-sell-spot.ts:306` | ranks direct/spot alternatives |
| storage overflow | `src/farmbench/tools/registry/storage.ts:2163` | overflow ranking |

`rankHaulDestinations` (`logistics.ts:482`) builds buyer terms from
`engineBuyerTermsOverrides` + `deriveBuyerTerms` + catalog channel premiums,
applies `elevatorBuyerAlternatives` (`elevator.ts:574`) and sorts by net revenue
then queue wait then buyer id.

## Does it change the chosen buyer?

- In `haul_load`, `dest = rankingBypassed ? requestedDest : (bookedBuyerId ?? ranked[0]?.buyerId ?? 'elevator')`
  (`logistics.ts:1146-1158`). A covering same-day booking is mandatory, so
  `bookedBuyerId` normally wins: the ranking changes the outcome only when the
  agent reads the matrix and then books the ranked buyer.
- `schedule_delivery` defaults `dest` to the literal `'elevator'` (not the
  ranked buyer), so the default booking path does not consume the ranking.
- When the ranking is honoured, the buyer does change: `run/probe-haul.ts`
  ranked `coop_contract` at 5,000 bu (elevator/spot had 1,000 bu left) and the
  booking/haul/settle ran against `coop_contract`.

## Runtime probe (seed 1)

`run/probe-haul.ts` matrix destination row:

```json
{ "buyerId": "coop_contract", "netRevenueCents": 0, "transportCostCents": 4662,
  "queueWaitHours": 0, "remainingCapacityBu": 6000 }
```

`run/probe-standing-price.ts` (500 bu, same seed/day, before any miss):

```json
[
  { "buyerId": "direct_csa",   "basisCents": 0, "netRevenueCents": 278280 },
  { "buyerId": "coop_contract","basisCents": 0, "netRevenueCents": 233723 },
  { "buyerId": "spot_elevator","basisCents": 0, "netRevenueCents": 226670 }
]
```

## What works

- The ranking is live, priced from state and the catalog, and includes freight
  (`loads × distance × 185c/km`), queue idle cost, drying and premium.
- The agent can bypass it explicitly (`dest` supplied) and the haul result
  reports `rankingBypassed` and `rankedBuyerId`.

## What is broken for an agent

1. **The ranking prefers direct channels for small grain lots.** `direct_csa`
   is the top-ranked buyer for 500 bu of corn (22 % premium,
   `markets.json#channels`), ahead of the elevator and coop. The matrix is
   documented as an elevator matrix; the agent that follows it books a direct
   channel through `schedule_delivery` (afternoon slot only) and then
   `haul_load`, and `settle_elevator` pays that direct premium with no direct
   channel labour cost (`DIRECT_LABOUR_CENTS_PER_HOUR` is never charged on the
   elevator path; a probe settled `direct_csa` at `realizedPriceCentsPerBu: 537`
   through `settle_elevator`).
2. **The crop/quantity matrix ranking is always zero** (24 % moisture default),
   so the ranking order is a tie-break, not a net-revenue order
   (`run/probe-matrix-edges.ts`).
3. **The lot form ranks the full lot quantity**, ignoring `bushels`, so a
   partial-haul decision is ranked at the wrong scale.

## Fixes

- Restrict `rankHaulDestinations` (or the matrix view of it) to elevator-type
  channels, or route direct-channel offers to their own sale tools and show the
  settlement tool per row.
- Pass a moisture argument through `get_elevator_matrix` (see `01-orientation.md`)
  and price the matrix from a real lot moisture when available.
- Use the caller's `bushels` for ranking even when `lotId` is supplied.

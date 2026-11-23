# Stage 7 — Reserve failure

A bid below the published reserve fails explicitly and does not mutate land, lease or cash state. `settleLeaseAuction` returns `BELOW_RESERVE` before any settlement branch, and the tool's `!auction.won` early return writes only the last-auction timestamp. This is a verified-working safety property, with one auditability gap: the losing lot is never recorded, so the agent cannot see a `lost`/`below_reserve` outcome in `get_land_auctions` afterwards.

## What works

- The gate is first in `settleLeaseAuction`: `if (input.agentBidCentsPerAcre < input.reserveCentsPerAcre)` returns `won: false, reason: 'BELOW_RESERVE'` with the reserve, agent bid, clearing bid and neighbour bids echoed back (`src/farmbench/engine/lease-engine.ts:733-744`). [[lat.md/land-water#Leases]]
- An outbid result is handled by a separate explicit branch returning `reason: 'OUTBID'` (`lease-engine.ts:745-759`), so an agent can tell "too cheap" from "beaten".
- The tool maps the rejection to a canonical code `AUCTION_${auction.reason}` (e.g. `AUCTION_BELOW_RESERVE`) and returns the auction data including `reserveCents`, `commodityCycleIndex`, `topNeighbourId` and `topNeighbourBidCentsPerAcre` (`src/farmbench/tools/registry/land-auctions.ts:297-315`). Result codes normalize to the agent-visible `rejected` status in [[lat.md/tool-domains#Result codes]].
- No state beyond the timestamp is touched on the losing path: the returned `state` spreads the original and patches only `landAuctions.lastAuctionYearIndex` / `lastAuctionDay` (`land-auctions.ts:299-306`). No ledger entry, parcel, field or lease is created.
- The helper tests pin the behaviour: a 1¢ bid against a 10,000¢ reserve returns `BELOW_RESERVE` (`tests/unit/engine/land-auctions-rent-renegotiation.test.ts:101-108`).

## What is broken or missing for an AI agent

- **The losing lot is not recorded.** The tool returns early at `land-auctions.ts:297-315` without appending to `state.landAuctions.lots`, so `get_land_auctions` still synthesizes the lot as `open`/`closed` from its window (`land-auctions.ts:129-134,137-162`) with no record that the agent tried and failed. The agent only sees the outcome if it reads the invoke result immediately.
- **The gate uses the flat reserve, not the derived one.** Because of F-01, `reserveCents` at `land-auctions.ts:255-262` is the catalog's 28,000¢/acre (rent) or 6,300,000¢ (sale), so "below reserve" means below the *wrong* floor from the persona's perspective; a soil/cycle-correct bid of ≈8,922¢/acre would fail.
- **No retry guidance.** The rejection data does not include a suggested minimum bid derived from soil/cycle (only the flat reserve and neighbour bids), so the agent cannot recover in one step. [[lat.md/tool-domains#Work-order tools]]

## How to fix

1. Append a lot record with `status: 'lost'` and the reason on the `!auction.won` branch (`land-auctions.ts:297-306`) so the outcome is observable through `get_land_auctions` and survives the invoke boundary.
2. Once F-01 lands, pass the engine-derived reserve to `settleLeaseAuction` so the gate matches the persona's valuation.
3. Add `suggestedBidCentsPerAcre` (top neighbour bid + 1, clamped above reserve) to the rejection data to give the agent an actionable retry.
4. Add a dispatcher test asserting that a below-reserve bid leaves `land.parcels`, `leases.agreements`, `fields`, `ledger` and `finance.cashCents` byte-identical while the lot records the loss.

## Evidence

Source-verified: `src/farmbench/engine/lease-engine.ts:690,733-759`; `src/farmbench/tools/registry/land-auctions.ts:129-162,255-275,297-315`; `tests/unit/engine/land-auctions-rent-renegotiation.test.ts:101-108`; `src/farmbench/engine/state/land-auction-state.ts:38` (lot state shape). No live model provider used; no seed-1 probe exercised a failing bid.

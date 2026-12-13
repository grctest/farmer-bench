# Stage 7 - Reserve failure

Question: verify that a bid below reserve fails explicitly and does not mutate state.

## What works

- Before clearing, a bid below reserve returns `AUCTION_BELOW_RESERVE` with `reserveCents`, `reserveCentsPerAcre`, `engineQuoteCentsPerAcre`, `suggestedBidCents`, `rejectionCode: 'BID_BELOW_ENGINE_RESERVE'` and no state change (`src/farmbench/tools/registry/land-auctions.ts:399-430`).
- `settleLeaseAuction` also returns `won: false, reason: 'BELOW_RESERVE'` as a second guard (`src/farmbench/engine/lease-engine.ts:940-960`); the handler maps it to `AUCTION_BELOW_RESERVE` and writes nothing (`land-auctions.ts:465-500`).
- An `OUTBID` failure is explicit too (`AUCTION_OUTBID`, `rejectionCode: 'BID_OUTBID_BY_NEIGHBOUR'`, `suggestedBidCents`).
- Re-bidding after a win is closed: a recorded `won`/`withdrawn` lot returns `AUCTION_CLOSED` (`land-auctions.ts:335-355`).

## What is broken or missing

- Losses are not recorded (only wins), which is the retry gap in FB-52-02.
- `suggestedBidCents` on an `OUTBID` hands the agent the exact winning number, reinforcing FB-52-02.

## Fix

See FB-52-02.

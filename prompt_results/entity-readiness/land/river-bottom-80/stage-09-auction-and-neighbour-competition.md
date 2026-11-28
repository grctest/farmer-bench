# Stage — Auction and neighbour competition (river_bottom_80 (River bottom 80))

`leaseAuctionReserveCentsPerAcre`, `neighbourAuctionBids`, `SOIL_RENT_MULTIPLIER` (A+ 1.12, A 1.07, B+ 1.01, B 0.96, C 0.82), `AUCTION_CAP_RATE=0.032`, `COMMODITY_CYCLE_MIN=0.6`/`MAX=1.4` (lease-engine.ts:640-644, module-private), `settleLeaseAuction` and public `bid_on_land_auction` agree on reserve/soil class; auction fees are engine-derived (V3 fix).

## Evidence matrix

| Aspect | Source symbol (current) | Evidence class | Verdict |
|---|---|---|---|
| Reserve/bids | lease-engine.ts#leaseAuctionReserveCentsPerAcre, #neighbourAuctionBids | source-verified | present |
| Constants | lease-engine.ts:640-644 (private) | source-verified | present |
| Settlement | #settleLeaseAuction; public bid path | source-verified | present |

## End-to-end trace

- **Public tool/action:** `bid_on_land_auction`.
- **Registration/availability:** `TOOL_REGISTRY` (registry.ts:578), `providerVisibleTools` (:736), `exportToolSchemas` (:802), `availableToolsForState` (:714), `findTool` (:674); dispatcher `invokeTool` (runner/dispatcher.ts:835) validates/normalizes before dispatch.
- **Handler:** Engine-derived reserve and fees.
- **Engine mutation:** Auction state/cash.
- **Scheduler/Night:** `postLedgerEntry` (ledger.ts:141), `accountBalanceCents` (:203), `assertStateInvariants` (state/invariants.ts:106), `runTick` (tick.ts:80), Night systems (finance/lending-night.ts, scheduler/index.ts), `scoreFarmRun` (scoring.ts:968), `computeNav` (:757), `computeDetailedNav` (:1484).
- **Persisted state/invariants:** `postLedgerEntry` (ledger.ts:141), `accountBalanceCents` (:203), `assertStateInvariants` (state/invariants.ts:106), `runTick` (tick.ts:80), Night systems (finance/lending-night.ts, scheduler/index.ts), `scoreFarmRun` (scoring.ts:968), `computeNav` (:757), `computeDetailedNav` (:1484).
- **Observation:** Auctions disclosed via `get_land_auctions`.
- **Ledger/NAV:** Posted once.

## Related findings

- F-01 (private constants).

## Evidence class note

All claims here are **source-verified** against current `src/` unless explicitly marked `committed-artifact` (dated reference only) or `historical`. No dispatcher run, `bun test`, check chain or live provider was executed; no operator authorization for a probe was given, so runtime behavior is **not re-probed**. No fixed-seed 365-day run success is claimed.

Back: [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

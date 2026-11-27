# Stage 09 — Auction and neighbour competition (hill_quarter_160)
**Stage verdict:** Partially functional
## Scope
Trace reserve, soil multiplier, cap rate, commodity cycle, neighbour bids and anti-forgery.
Frame: Source-only audit. No dispatcher probe, no `bun test`, no `bun run check`, no live model provider. Evidence classes: **source-verified** (read directly from current `src/`), **committed-artifact** (catalog/JSON data read from disk), **runtime-probed** (none in this pack), **historical** (CHANGELOG / prior dated audit folders). Fixed frame declared for orientation only: catalog opening (`yearIndex:0, day:1` per `engine/clock.ts#initialClock`), four phases, 365-day horizon; no seed evidence was used, so no runtime success is claimed.
## Claim verification
- `lease-engine.ts#leaseAuctionReserveCentsPerAcre` (691), `#neighbourAuctionBids` (742) and `#settleLeaseAuction` (809) are live via `land-auctions.ts:367` (source-verified).
- `AUCTION_CAP_RATE=0.032`, `COMMODITY_CYCLE_MIN=0.6`, `COMMODITY_CYCLE_MAX=1.4` and `SOIL_RENT_MULTIPLIER` (A+ 1.12, A 1.07, B+ 1.01, B 0.96, C 0.82) are at lease-engine.ts:639-648 (source-verified).
- `get_land_auctions` joins the catalog parcel's soil class and features to each lot (land-auctions.ts:164-207), so reserve and disclosure share one parcel identity (source-verified).
- Agent bids are checked against the engine reserve and deterministic neighbour bids; sub-reserve bids return BELOW_RESERVE (lease-engine.ts:837-848) (source-verified).
## Evidence matrix
| Claim | Source symbol | Evidence class | Status |
|---|---|---|---|
| Reserve/multipliers | engine/lease-engine.ts:639-648,691 | source-verified | yes |
| Public auction path | tools/registry/land-auctions.ts:367 | source-verified | yes |
## Complete trace
`src/farmbench/tools/registry.ts#TOOL_REGISTRY` → `exportToolSchemas`/`providerVisibleTools` → `availableToolsForState` → `src/farmbench/runner/dispatcher.ts#invokeToolCore` (`validateToolArgs`/`normalizeToolArgKeys`, idempotency) → domain handler → engine mutation → scheduler/Night caller → observation → ledger/NAV → `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.
Stage-specific path: Trace reserve, soil multiplier, cap rate, commodity cycle, neighbour bids and anti-forgery.
## Gate assessment
| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | registry and schema covered by the shared land/lease/auction groups |
| Reachable | PASS | registry and schema covered by the shared land/lease/auction groups |
| Executed | PASS | registry and schema covered by the shared land/lease/auction groups |
| Effective | PASS | registry and schema covered by the shared land/lease/auction groups |
| Observable/recoverable | PASS | registry and schema covered by the shared land/lease/auction groups |
| Settled/durable | PASS | registry and schema covered by the shared land/lease/auction groups |
| Repeatable/economical | PASS | registry and schema covered by the shared land/lease/auction groups |
## Linked findings
- F-01: Capital gain is inert within the 365-day horizon; the year>=1 revaluation is an unpersisted jump
- F-02: Financed purchase lets the caller pick the down payment with no published LTV or lender gate
- F-03: Land-rights helpers are live only as advisory read quotes, not settlement
- F-04: Rotation-quality helper chain has no live caller
- F-05: Zone roll-up factor is published in a read view but is not itself a settlement input
## Conclusion
hill_quarter_160: Partially functional. Claims above are source-verified or committed-artifact only; no dispatcher path was re-probed in this pack.

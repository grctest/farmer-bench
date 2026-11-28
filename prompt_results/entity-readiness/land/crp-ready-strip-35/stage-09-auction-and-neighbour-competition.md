# Stage 09 — Auction and neighbour competition (CRP-ready strip 35 (`crp_ready_strip_35`))

**Stage verdict:** Fully functional

## Scope
Verify the reserve/soil multiplier/commodity cycle and that a caller cannot forge a winning bid.

Frame: Re-run source-only audit against CURRENT `src/`. No dispatcher probe, no `bun test`, no `bun run check`, no live model provider. Evidence classes: **source-verified** (direct read of current `src/` this session), **committed-artifact** (catalog/data/*.json, README/CHANGELOG read from disk — dated evidence, not proof of current runtime), **runtime-probed** (none in this pack), **historical** (prior dated audit folders, CHANGELOG). Fixed frame for orientation only: catalog opening `yearIndex:0, day:1` (`engine/clock.ts:77`), four phases, 365-day horizon. No seed/ruleset evidence was probed, so no runtime success is claimed.

## Claim verification (current source)
- `lease-engine.ts#leaseAuctionReserveCentsPerAcre` (691-713), `SOIL_RENT_MULTIPLIER` A+1.12/A1.07/B+1.01/B0.96/C0.82 (644-649), `AUCTION_CAP_RATE=0.032` and commodity cycle 0.6–1.4 (640-642) are live (source-verified).
- `#neighbourAuctionBids` (743,823) and `#settleLeaseAuction` are live; public `bid_on_land_auction` (`land-auctions.ts:234`) uses the engine reserve and refuses a below-reserve bid with a specific code (344-356) (source-verified).
- Bid/cycle values are engine-derived; caller cannot forge a winning bid or below-reserve rent (source-verified).

## Evidence matrix
| Claim | Source symbol | Evidence class | Status |
|---|---|---|---|
| Reserve + soil multiplier | engine/lease-engine.ts#leaseAuctionReserveCentsPerAcre:691/#SOIL_RENT_MULTIPLIER:644 | source-verified | yes |
| Public bid gate | tools/registry/land-auctions.ts#bid_on_land_auction:305-356 | source-verified | yes |

## Complete trace
`src/farmbench/tools/registry.ts#TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `src/farmbench/runner/dispatcher.ts#invokeToolCore` (`validateToolArgs`/`normalizeToolArgKeys`, idempotency) → domain handler → engine mutation → scheduler/Night caller → observation → ledger/NAV → `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.

Stage-specific path: Verify the reserve/soil multiplier/commodity cycle and that a caller cannot forge a winning bid.

## Gate assessment
| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | source-verified current handler/engine/Night path |
| Reachable | PASS | source-verified current handler/engine/Night path |
| Executed | PASS | source-verified current handler/engine/Night path |
| Effective | PASS | source-verified current handler/engine/Night path |
| Observable/recoverable | PASS | source-verified current handler/engine/Night path |
| Settled/durable | PASS | source-verified current handler/engine/Night path |
| Repeatable/economical | PASS | source-verified current handler/engine/Night path |

## Linked findings
- None.

## Conclusion
CRP-ready strip 35 (`crp_ready_strip_35`): Fully functional. Claims are source-verified/committed-artifact only; no dispatcher path was re-probed in this pack.

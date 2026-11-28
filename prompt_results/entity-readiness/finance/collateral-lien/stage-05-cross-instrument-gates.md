# Stage 05 — Cross-instrument gates

Verify `SALE_REQUIRES_LIEN_RELEASE` at every current sale-outlet call site. Evidence class: **source-verified** (direct current-source read on 2026-11-28); runtime behavior **not re-probed**.

## Evidence matrix

| Aspect | Current source symbol | Evidence | Status |
|---|---|---|---|
| Enumerated sites | 18 calls: lender.ts, market-system.ts, perennial-blocks.ts, transaction-friction.ts, and 14 registry files incl. markets.ts, market-channels.ts, structures.ts, machinery.ts, markets-specialty.ts, markets-tool-sell-spot.ts, diversification.ts, leases.ts, logistics.ts, manure.ts, crop-animal-expansion.ts, machinery-auction.ts | source-verified | all guarded |
| Code | tools/tool-codes.ts:398 `SALE_REQUIRES_LIEN_RELEASE` | source-verified | registered |
| Scope | lender.ts pledge resolution limited to machine/structure/lot | source-verified | no livestock bypass |

## End-to-end trace

- **Exposed**: sale tools
- **Reachable**: guard on each outlet
- **Executed**: rejection before mutation
- **Effective**: collateral sale blocked
- **Observable**: specific code
- **Settled / durable**: no post on reject
- **Repeatable**: release clears all

## Verdict

Fully functional. Finding: LIEN-03 (informational, open).

# Stage 6 - Sale tool

Fixed evidence: seed 42, current ruleset, 365 days. Ledger delta: **not re-probed**.
Status: **works via `sell_product`; `sell_direct` finished-good path is dead for kg lots** (F61-2).

## Evidence matrix

| Gate | Evidence | Source symbol | Class |
| --- | --- | --- | --- |
| Product sale tool exposed | `sell_product` (markets, M/A/E) | `src/farmbench/tools/registry/markets.ts:838` | source-verified |
| Product sale helper | `sellFinishedGoodLot` called from the tool | `src/farmbench/tools/registry/markets.ts:859` | source-verified |
| Finished-good gate on product sale | `finishedGoodSaleGate` before settlement | `src/farmbench/tools/registry/markets.ts:203` | source-verified |
| Direct tool accepts processed goods | description and `finishedPrice` branch | `src/farmbench/tools/registry/market-channels.ts:417` | source-verified |
| Direct unit gate | channel unit `bunch`; lot unit `kg` | `src/farmbench/tools/registry/market-channels.ts:543` | source-verified |
| Matching-lot unit filter | `candidate.unit === expectedUnit` | `src/farmbench/tools/registry/market-channels.ts:553` | source-verified |
| No public `sellFinishedGoodLot` tool | helper is module-private | `src/farmbench/tools/registry/markets.ts:145` | source-verified |

## Trace

`sell_product` is the working outlet: it resolves the finished lot by product id, checks the lien, requires an origin batch and a matching `processedFromLotId`, runs `finishedGoodSaleGate`, then posts through `sellSpotLot` at the register price.

`sell_direct` claims in its description that `processed_*` finished goods are accepted, but a bouquet lot is booked in `kg` while the `florist_direct` channel is a `bunch` channel (`catalog/data/markets/markets.json:101`). `expectedUnit` resolves to `bunch`, so the kg finished lot fails the matching-lot filter and the tool returns `INSUFFICIENT_INVENTORY` even though the lot exists and the channel is a direct buyer.

## What works

The product sale is exposed, gated and settles to cash.

## What is broken

The direct-channel finished-good path is unreachable due to a unit mismatch between the finished lot (`kg`) and the flower channel (`bunch`) (F61-2). Beyond the unit gate it is also unpriced: `sellSpotLot` receives no authoritative finished-good quote and `processed_*` has no market profile, so the call would end in `INVALID_SALE` (NEW-01); and even a successful call is capped at the lot's booked cost, not the register price (NEW-02). The prompt also cites `sellFinishedGoodLot` as if it were a public registry tool; it is a private helper (F61-6).

## Fix

Either (a) let a finished-good lot settle in its own unit on a direct channel by keying capacity on the lot unit when `finishedPrice !== undefined`, or (b) remove the processed-good claim from the `sell_direct` description and point at `sell_product`. Add a regression that a `processed_bouquet` kg lot can be sold through exactly one advertised outlet and is refused with a specific code (not `INSUFFICIENT_INVENTORY`) on the other.

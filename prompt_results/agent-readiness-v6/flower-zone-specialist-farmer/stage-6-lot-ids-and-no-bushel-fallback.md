# Stage 6 — Lot IDs and no bushel fallback — flower-zone specialist

Verdict: **Partially functional**. Evidence: **source-verified**; runtime **not runtime-probed**. Audit control: seed 1 (not executed), `standard` (zones require `realism_v1`), `standard` scenario, 365 days / 1460 ticks.

## Evidence matrix

| Gate | Public action | Exact source symbol | Current behavior | Evidence |
|---|---|---|---|---|
| Effective | lot minting | `engine/postharvest.ts#processHarvestLot`, `engine/crop-completion.ts` | `bunch` lots with ornamental handling; no `bu` fallback | source-verified |
| Effective | sale gate | `engine/value-added-processing.ts#gradedLotSaleGate`, `engine/market-sale-paths.ts#settledLotPriceCents` | state-derived price, grain-default refused | source-verified |
| Reachable | channels | `tools/registry/markets.ts#marketsToolEntries`, `market-channels.ts#marketChannelsToolEntries` | `florist_direct` accepts florist_a/b/c bunches only | source-verified |
| Settled | duplicate ids | `TOOL_BY_NAME` / lot id `L-${order.id}` | distinct per work order; no namespace assertion for flowers | source-verified |

## Trace

- **Exposed / reachable:** a zone-cut lot cannot be sold as a grain lot; unit/grade gates block it.
- **Executed / effective:** caller cannot regrade or reunit a lot.
- **Observable / recoverable:** enabling tools on rejection; no runtime replay.
- **Settled:** no flower lot-id namespace assertion (shared with MX-05).

## Gaps

- ZO-06 (High): no cull outlet; cross-namespace/unit integrity relies on unit gate only.

## Verdict rationale

Bushel-fallback protection is sound; partial for the missing cull outlet and lot-id namespace.

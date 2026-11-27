# Stage 4 — Sale gates

Verdict: **Fully supported by source** (runtime not re-probed).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | `sell_livestock` / `sell_product` routed through `sellLivestockProduct` (`registry-livestock-sales.ts:356`) and market/animal-care outlets (source-verified) |
| Reachable | Pass | Needs a catalogued livestock product with a source species mapping and a source herd (source-verified) |
| Executed | Pass | `livestockSaleGate` called at `:319` and by `markets.ts:1118`, `animal-care.ts:1110`, `registry-livestock.ts:2090`, `livestock-depth.ts:259,468` (source-verified) |
| Effective | Pass | Gate enforces standstill, quarantine, withdrawal, movement certificate (`livestock-sale-gate.ts:274-463`) with specific codes and enabling tools (source-verified) |
| Observable/recoverable | Pass | `STANDSTILL_BLOCK`, `QUARANTINE_BLOCK`, `WITHDRAWAL_*`, `MOVEMENT_CERTIFICATE_*` codes disclose remaining days/ids (source-verified) |
| Settled/durable | Pass | Caller price args rejected (`INVALID_SALE`), one balanced ledger posting on success (source-verified) |
| Repeatable/economical | Pass | Second batch follows the same gate path (source-verified) |

## Trace

`livestockSaleGate` documents and implements standstill → quarantine → withdrawal → movement-certificate → maturity as ordered prerequisites; each refusal carries `enablingTool` and a reason, and `evasionFineCents` posts once via a dedupe key. `sellLivestockProduct` scans `PRODUCT_PRICE_ARGS` and rejects any caller price, then derives cash from the catalog product price and source herd weight/grade. Sale weight is state-derived (`livestock-tick.ts:506`), so a poor ration lowers the sale amount. No runtime probe was run.

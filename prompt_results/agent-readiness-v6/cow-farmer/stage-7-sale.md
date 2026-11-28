# Stage 7 — Sale — cow farmer

**Verdict: Fully functional. Evidence: source-verified.**

Milk lots, `process_livestock`, `send_to_processing`, live sale/auction/processor delivery must use the same gates and post cash/receivables once.

## Evidence matrix

| Gate | Tool / action | Registration & availability | Handler → settlement | Evidence |
|---|---|---|---|---|
| Exposed | `sell_product` (milk), `process_livestock`, `send_to_processing`, `manage_livestock sell/auction/processor_delivery` | `tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`, `registry-livestock-depth.ts#manageLivestockDepth`, `tools/registry/markets.ts#marketsToolEntries` | all provider-visible | source-verified |
| Gate parity | `engine/livestock-sale-gate.ts#livestockSaleGate` | single authority | standstill/quarantine/withdrawal/certificate across outlets | source-verified |
| Economics | `engine/market-sale-paths.ts#settledLotPriceCents`, `engine/dairy-operations.ts#milkComponentPricing` | engine-derived | caller price ignored; components/SCC reach quote | source-verified |
| Head/value | `engine/livestock-value.ts#removeHeadAndValue` | one proportional write-down | `valueRemoved + remaining == startingValue`; provenance guards | source-verified |
| Settlement | `engine/ledger.ts#postLedgerEntry` | one posting per sale | cash vs receivable by channel | source-verified |
| Collector | `sell_product` redirect | `market-sale-redirect.ts#cropSaleRedirectFor` for crops; livestock lots via sales registry | unique lot ids | source-verified |

## Trace

- **Exposed / reachable:** every outlet registered; capacity, certificates and standstills enforced before quote.
- **Executed / effective:** processor capacity, auction fees/reserves and delivered quality consumed from state.
- **Observable / recoverable:** every rejection names the failing gate and enabling tool.
- **Settled / durable:** one cash/receivable posting; NAV reconciles across tick and year boundary.
- **Repeatable:** repeat sales respect head/value conservation.

## What works
Single gate, single write-down, caller-price rejection, component pricing to settlement.

## What is broken or missing
No sale-stage finding.

## How to fix
None required.

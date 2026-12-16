# Stage 6 - Sale and profit

Goal: sell `honey_extracted` through spot/auction/processor; buyer capacity/standing; oversupply/carryover; lot holds; residue/traceability; caller-price rejection; one-time cash/receivable/NAV; then a fixed-seed apiary year and a second cycle.

## Evidence matrix

| Gate | Verdict | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `sell_product`, `sell_spot`, market channels; apiary buyer channel through `buyerChannelGate` | committed-artifact |
| Reachable | pass | needs a honey lot and buyer standing; suspended buyer blocked at 0.5 multiplier | committed-artifact |
| Executed | pass | `sellLivestockProduct` settles honey; a caller-declared grade may only lower the state grade | committed-artifact |
| Effective | pass | `BUYER_BAND_PREMIUM_PCT` is one band table feeding gate and sale; oversupply discounts bumper honey; carryover storage priced | committed-artifact |
| Observable / recoverable | pass | `honeyTradeBlocked` is the shared hold for spot, neighbour and contract outlets; rejection is retryable | committed-artifact |
| Settled / durable | pass | one cash posting per lot; NAV honey bucket consumes graded value | committed-artifact |
| Repeatable / economical | **not verifiable** | no fixed-seed apiary-only margin. Two harvests per season are plausible but unmeasured. The mixed reference is unprofitable on seeds 1-3 | committed-artifact |

## Trace

- Tools: `sell_product`, `sell_spot`, `manage_bees standing`.
- Owner symbols: `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`; `src/farmbench/engine/apiary-quality.ts#buyerChannelGate`, `#BUYER_BAND_PREMIUM_PCT`; `src/farmbench/engine/bees.ts#resolveHoneyOversupply`.
- Ledger/NAV: cash, inventory down, honey-grade NAV bucket.

## Findings

- **HNY-01 (High)** no fixed-seed apiary-only margin; economic viability unproven.

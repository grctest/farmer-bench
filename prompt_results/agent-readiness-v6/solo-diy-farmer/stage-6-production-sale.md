# Stage 6 - Production and sale

Goal: follow whichever crop/animal path the solo farm runs to a sellable lot, delivery or direct sale, cash/receivable, inventory reduction and NAV, with all sale gates and rejection recovery.

## Evidence matrix

| Gate | Verdict | Evidence | Class |
|---|---|---|---|
| Exposed | pass | field-work tools, `sell_spot`, `sell_product`, direct channels | committed-artifact |
| Reachable | pass | lots and a buyer are the only prerequisites | committed-artifact |
| Executed | pass | harvest mints a lot; spot/direct/product paths settle from persisted lot state | committed-artifact |
| Effective | pass | `settledLotPriceCents` is the engine quote authority; caller prices are ignored/echoed | committed-artifact |
| Observable / recoverable | pass | refusal codes and enabling tools; `sell_product` redirects raw crop lots to crop-sale channels instead of `NOT_FOUND` | committed-artifact |
| Settled / durable | pass | one posting per sale; lot quantity reduced; NAV moves once | committed-artifact |

## Trace

- Tools: `harvest_field`, `sell_spot`, `sell_product`, `sell_direct`.
- Owner symbols: `src/farmbench/engine/harvest.ts#harvestToInventory`, `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`, `src/farmbench/tools/registry/market-sale-redirect.ts#cropSaleRedirectFor`.
- Ledger/NAV: cash/receivable, inventory down.

## Findings

None confirmed in source.

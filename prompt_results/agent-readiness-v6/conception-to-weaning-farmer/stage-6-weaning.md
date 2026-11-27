# Stage 6: weaning and sale gates

**Verdict:** Partially functional.

## Evidence matrix

| Claim | Public tool / action | Exposed / reachable | Handler -> engine mutation | Scheduler / Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV settlement | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| No public wean action | n/a | No registered `wean` tool found in source | Weaned state reached via ageing/growth, not a verb | Night growth tick | herd/animal age | growth_curve readout | n/a | livestock-growth.ts, livestock-tick.ts | source-verified |
| Weight/age to saleable | growth_curve | `weightAtAgeKg` live in followups and performance | Night growth | herd weight | readout | n/a | livestock-growth.ts:153 | source-verified |  |
| Unified sale gate | sellLivestock, sell_product, send_to_processing | `livestockSaleGate` called by markets.ts, registry-livestock-sales.ts, registry-livestock.ts | Standstill/quarantine/withdrawal/certificate | n/a | head/value write-down once | block code with enabling tool | balanced cash | livestock-sale-gate.ts:274 | source-verified |
| Caller price rejection | sell_product, send_to_processing | `PRODUCT_PRICE_ARGS` ignored | Engine-derived price | n/a | n/a | `ignoredArgs` | state-derived cash | registry-livestock-sales.ts | source-verified |

## Complete source trace

The prompt warns not to assume a public `wean` action; source confirms none is registered — saleable head come from ageing/growth. All three outlets (`sellLivestock`, `sellLivestockProduct`, `send_to_processing`) call the authoritative `livestockSaleGate`, which enforces arrival standstill, quarantine, withdrawal and movement certificates; caller prices are ignored and echoed. `removeHeadAndValue` is the single proportional head/value writer (`lat.md/v6-remediation.md:27`), so a sale removes value once.

## Stage findings

- No additional stage-specific finding beyond the ranked list.

## Evidence class note

All rows are **source-verified** against current `src/farmbench` unless a cell says **committed-artifact** or **historical**. No dispatcher probe was run for this audit (**runtime behavior not re-probed**).

Return to [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md)

# Stage 8 — Products and quality grading

**Verdict: Mostly functional.** Source-verified; runtime not re-probed. Finding SW-07 (Low, price literals).

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| Pork 75¢/lb, piglet 5000¢/head refs | `catalog/data/animals/animals.json`, `engine/livestock-processing.ts` | source-verified |
| `processorDeliveryAcceptance` admits only weight/health/withdrawal/traceability-clean animals | `engine/livestock-processing.ts:738` | source-verified |
| Grade and live weight persisted, not seller-supplied | `livestock-processing.ts:738`, `engine/markets.ts:1284-1287` | source-verified |
| `livestockSaleGate` on every outlet | `engine/livestock-sale-gate.ts:274` | source-verified |
| `transportWelfare` applies to the haul | `engine/livestock-welfare.ts` | source-verified |

## Full trace

- **Public tool/schema:** `processor_delivery`, `ship_livestock`, `sell_product` with lot ids.
- **Registration/availability:** requires herd + sale-gate pass + withdrawal clear.
- **Handler:** `processorDeliveryAcceptance` derives grade from persisted weight/health; `livestockSaleGate` gates; caller grade ignored.
- **Engine mutation:** creates graded lot; piglet vs market-pork product ids distinct (`CULL_PRODUCT_BY_SPECIES.swine='pork'`).
- **Scheduler/Night:** settlement at Night (`ledger.ts`, `tick.ts:80`).
- **Persisted state/invariants:** lot grade/weight; `state/invariants.ts:104`.
- **Observation/alert:** delivery readiness/weight disclosures in `observe-alerts.ts`.
- **Ledger/NAV:** 75¢/lb and 5000¢/head are catalog-derived at settlement (SW-07: not literal constants).
- **Exact symbols:** `processorDeliveryAcceptance` `livestock-processing.ts:738`; `livestockSaleGate` `livestock-sale-gate.ts:274`; `transportWelfare` `livestock-welfare.ts`.
- **Evidence class:** source-verified; no runtime probe.

## §3 checks

Grade/live weight from persisted truth (pass). Piglet cannot pass as market pork (pass at source). Withdrawal/quarantine animals unsellable (pass). Price literals are doc drift (SW-07).

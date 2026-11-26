# Stage 9 — When to sell or cull, and price by quality

**Verdict:** Mostly functional. The sale gate is authoritative across outlets, caller price overrides are rejected, and cull class is state-derived. Residual: lamb/wool grade premiums are unreachable (SH-04) and price is catalog-base rather than a dynamic graded-lb quote. Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `lame_ewe` cull from condition ≤2, health <75, disease | `src/farmbench/engine/livestock-cohorts.ts:1256-1284` | source-verified |
| Single sale gate: standstill/quarantine/withdrawal/certificate | `src/farmbench/engine/livestock-sale-gate.ts:236-338` | source-verified |
| Gate applied to every livestock product sale | `src/farmbench/tools/livestock/registry-livestock-sales.ts:213-255`, `:446-452` | source-verified |
| Caller price args rejected | `src/farmbench/tools/livestock/registry-livestock-sales.ts:156-166`, `:283-295` | source-verified |
| Grade multiplier consumes persisted lot grade | `src/farmbench/tools/livestock/registry-livestock-sales.ts:407-430`; `market-sale-paths.ts:208-212` | source-verified |
| Cull/processing mint graded lots from persisted weight/health | `src/farmbench/tools/livestock/registry-livestock-depth.ts:523-533`; `src/farmbench/engine/animal-enterprises.ts:109-145` | source-verified |
| Growth market weight 55 kg, wean 25 kg, FCR 5 | `src/farmbench/engine/livestock-growth.ts:76-87` | source-verified |

## Full trace

- **Public tool / exact schema.** `sell_product` (`product`, `qty`, `channel`, `schedulePickup`, `pickupDay`), `send_to_processing` (`registry/markets.ts:930`), `manage_livestock action=sell`, `manage_livestock_depth` cull/process actions (`registry-livestock-depth.ts`), `get_cull_quote` style read tools. Schemas generated/closed; price-like keys filtered from fallbacks (`input-schema-fallbacks.ts:18-39`, `:574-590`).
- **Registration / availability.** `sell_product` gated on livestock domain (`registry.ts:485-495`, `:514`); `send_to_processing` likewise.
- **Handler.** `sellLivestockProduct()` (`:258`): rejects caller price (`:283-295`), resolves catalog product (`:296-311`), checks lot holds (`:384-395`), computes lot quality multiplier (`:400-430`), validates integer quantity (`:431-441`), runs sale gate across source herds (`:442-452`), residue test (`:453+`), then settles. `cullClassForHerd` (`livestock-cohorts.ts:1256`) feeds cull quote.
- **Engine mutation.** Inventory lots drawn down; payments to cash/receivables; herd head/value removed for live sales via `removeHeadAndValue` (`livestock-value.ts`).
- **Scheduler/Night caller.** Sales are synchronous; processor pickup scheduled items exist (`livestock-processing.ts:processorPickupFromSale`), settled by Night passes. No work order binds transport in this audit's scope.
- **Persisted state + invariants.** `herd.treatments`, `herd.disease`, `herd.conditionScore`, `herd.healthPct`, inventory `grade`/`valueCents`, `scheduled` pickup items. Invariants: unique lots, non-negative money, sale-gate codes known (`tool-codes.ts`).
- **Observation / alert.** `get_cull_quote`/`get_herd_status` expose cull class and readiness; enabling tools surfaced on rejection (`livestockSaleEnablingTool`, `livestock-sale-gate.ts:66`).
- **Ledger / NAV settlement.** Catalog base price × grade × welfare multiplier; ledger debits inventory, credits sales/receivables; NAV inventory and receivables buckets (`scoring.ts:452-488`, `:509-518`).
- **Exact source symbols.** `cullClassForHerd` `livestock-cohorts.ts:1256`; `livestockSaleGate` `livestock-sale-gate.ts:236`; `livestockProductGateBlock` `registry-livestock-sales.ts:214`; `sellLivestockProduct` `:258`; `gradeMultiplier` `market-sale-paths.ts:208`; `processorDeliveryAcceptance` `livestock-processing.ts:623`.
- **Evidence class.** source-verified.

## §3 specific checks

- **Cull eligibility from persisted condition/health/disease:** pass (`livestock-cohorts.ts:1273-1283`).
- **Selling lamb too early forfeits value:** collectable lamb lots are minted by cull/processing paths from persisted weight (`animal-enterprises.ts:109-145`), and underweight lambs are rejected at processor delivery (`livestock-processing.ts:632`); holding wastes feed at FCR 5 (`livestock-growth.ts:84`). Pass.
- **Cull timing:** `monthsLate` derived from condition (`livestock-cohorts.ts:1277-1279`). Pass.
- **Price by graded lb (180¢/113¢):** catalog base prices pass; however grade is always A/null → multiplier 1 (SH-04), so no outlet can pay a premium or discount by sheep grade. Partial.
- **No caller override / withdrawal bypass:** caller price args rejected (`:283-295`); the same `livestockProductGateBlock` runs for all products (`:446-452`), so a withdrawn/toxic ewe cannot be routed through another live-sale outlet. Pass.

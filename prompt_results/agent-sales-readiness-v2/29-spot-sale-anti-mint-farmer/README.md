# The spot-sale anti-mint farmer — agentic readiness audit (current-source re-run)

**Verdict: ready with caveats.** The public `sell_spot` path rejects caller prices and settles from the engine quote; cash only rises against consumed inventory plus real ledger postings. Open gaps are an engine-level price argument capped at 2× the quote, a second non-authoritative quote in observation, no per-sale reconciliation artifact, inconsistent alias rejection, and a rejection payload that names no enabling tool.

## Method and evidence labels

Docs-first grounding: root `README.md` plus non-test `lat.md` docs — `events-markets#Markets and prices`, `events-markets#Market report rhythm`, `marketing-channels#Elevator and freight`, `marketing-channels#Direct channels`, `compliance-trade#Certifications`, `enterprise-economics#Chains and sale paths`, `tools#Tool registry`, `tools#Observations`. Persona: fixed seed `--seed 1`, identifiers + quantity only, no price field, no forwards/elevator/processing.

- **source-verified** — file opened, symbol and live-caller chain traced in current `src/`.
- **runtime-probed** — read-only call into the current generator (no files written).
- **committed-artifact** — published JSON artifact inspected, not executed.

No live model provider was invoked. No dispatcher run was executed (it would write run artifacts outside the assigned folders), so no runtime cash delta is claimed.

## Stage index

| Stage | Document | Status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Lots, grade, moisture, dockage and authoritative quote exposed; a legacy quote field disagrees. |
| 2. Tool exposure | [stage-2-tool-exposure.md](stage-2-tool-exposure.md) | Registered, routed, callable; runtime schema now strips `priceCents` (committed JSON still lists it). |
| 3. Parameter rejection | [stage-3-parameter-rejection.md](stage-3-parameter-rejection.md) | Hard `INVALID_SALE`/`CALLER_PRICING_IGNORED` before mutation; no enabling tool named. |
| 4. Engine quote | [stage-4-engine-quote.md](stage-4-engine-quote.md) | One authoritative chain is live; engine helper still accepts a price up to 2× quote. |
| 5. Friction | [stage-5-friction.md](stage-5-friction.md) | Spread/fee/slippage posted to cash, not merely displayed. |
| 6. Livestock price aliases | [stage-6-livestock-price-aliases.md](stage-6-livestock-price-aliases.md) | `PRODUCT_PRICE_ARGS` hard-rejected; finished-good aliases only echoed. |
| 7. No-mint invariant | [stage-7-no-mint-invariant.md](stage-7-no-mint-invariant.md) | Balanced ledger + inventory consumption; engine-level 2× lever remains. |
| 8. Settlement and evidence | [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | Committed seed-1 case records `sell_spot OK`; no per-sale reconciliation artifact. |
| Fixes | [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked, with exact file/symbol fixes and resolved items. |

## Cross-cutting source facts (source-verified)

- `sell_spot`: `tools/registry/markets-tool-sell-spot.ts:99-830` (`name` `:103`, `phase:'E'` `:106`) → `sellSpotToolEntries` (`:99`) → `marketsToolEntries` (`tools/registry/markets.ts:94,217`) → global registry (`tools/registry.ts`).
- Caller price aliases: `IGNORED_SALE_PRICE_ARGS` (`engine/markets.ts:118-130`); detection `markets-tool-sell-spot.ts:91-96`; hard rejection `:187-199`.
- Quote chain: `counterpartySalePriceCents` (`engine/market-system.ts:1040-1061`) → `settledLotPriceCents` (`engine/market-sale-paths.ts:205-290`) → `spotQuoteForLot` (`engine/markets.ts:721-791`) → `sellSpotLot` (`engine/markets.ts:794-928`, price cap `:849-856`).
- Observation: `buildObservation` (`engine/observe.ts`) → sales slice (`engine/observe-views.ts:615-681`).
- Friction: `engine/transaction-friction.ts:312-337`, posted at `markets-tool-sell-spot.ts:643-675`.
- Committed evidence: `docs/reference/scripted-year-baseline.json` `mechanicScenarios` entry `pulse_grain_sale` (seed 1, `sell_spot OK`); per-lens counterfactual `29-spot-sale-anti-mint-farmer` (seed 3, cash delta, `pass:true`).

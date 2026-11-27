# Stage 10 — Sale economics by quality grade

Cover mixes have a null base price and are unsellable-by-design: no `sell_spot` cash path, no buyer price, no `GRADE_DISCOUNTS`-driven cash. The economics are the 5,000¢/ac service credit plus N/quality/weed carryover. This stage verifies no outlet can pay cash for a null-price crop and that the service credit posts once.

## Persona question

Is the absence of a sale correct and enforced everywhere, and does the ecological service actually pay — once — into cash/NAV?

## Evidence matrix

| Material claim | Class | Source symbol(s) | Status |
|---|---|---|---|
| Cover_mix base_price null ⇒ `sell_spot` refuses (`INVALID_SALE`) | source-verified | `markets-tool-sell-spot.ts:141-158` (price from quote else `base_price ?? 0`; `price<=0` ⇒ reject); caller price args rejected `:123-135` | Pass |
| `settledLotPriceCents` cannot pay a null-price crop | source-verified | `market-sale-paths.ts#settledLotPriceCents:108-182`; `applyCounterpartyTerms` floors at 1 cent (`:122-136`) | **Fail (CM-10)** — latent |
| `buildSettlementTicket` cannot create a sale | source-verified | `elevator.ts#buildSettlementTicket:755-798` (pure math, no crop awareness); invoked with engine quote | Pass (no class guard needed) |
| `GRADE_DISCOUNTS` cannot create cash from a null price | source-verified | `market-sale-paths.ts#GRADE_DISCOUNTS:22,#qualityAdjustedPriceCents:61` | Pass |
| Every outlet enforces no-sale | source-verified | `sell_spot` (refuses), `sell_product` livestock-only (`registry.ts:485-494`), `sell_direct`/`settle_elevator` price from lot/quote; cover_mix lot unreachable in standard | Partial (CM-09/CM-10 latent) |
| 5,000¢/ac service credit posted once via `postLedgerEntry` | source-verified | only refs to `soil_service_credit_cents_ac`: `catalog/schemas.ts:203`, `cover_mix.json:61`, `registry-work-order-planting.ts:421-424`, `crop-completion.ts:639` (`void soilCredit:679`) | **Fail (CM-01)** — never posted |
| `CONTRACT_FALLBACK_FACTOR` / `contractSettlementMode` never apply to null-price crop | source-verified | `crop-completion.ts:953-955` (in an unreachable harvest-settlement branch for cover_mix) | Pass |

## Full trace

- **Public tool/action + schema:** `sell_spot` (`markets`, phase `E`, `crop`/`quantity`/`lotId`; price args in `IGNORED_SALE_PRICE_ARGS`), `sell_product` (livestock-only), `settle_elevator`, `sell_direct`, `get_market_prices`. No cover-mix sale tool.
- **Registration/availability predicate:** `tools/registry.ts#TOOL_REGISTRY:380`, `#TOOL_BY_NAME:432`, `#LIVESTOCK_ONLY_TOOLS:485`, `#availableToolsForState:498`.
- **Handler:** `sell_spot` (`markets-tool-sell-spot.ts:88-158`) derives price from `counterpartySalePriceCents` then catalog base price; cover_mix has neither ⇒ `INVALID_SALE`. `settledLotPriceCents` (`market-sale-paths.ts:108`) floors payable at 1 cent when lot value exists even if market quote is 0; `sellSpotLot` (`markets.ts:654`) caps caller price at `authoritativeQuote*2` only when quote>0, else `MAX_SAFE_INTEGER` (`:697-705`).
- **Engine mutation:** no mutation for a refused sale. A hypothetical cover_mix lot sold through a non-spot outlet could post `cash`/`crop_sales` (`markets.ts:719-759`) — latent money-mint path (CM-10).
- **Scheduler/Night caller:** `engine/market-system.ts#createMarketSystem:130` Night delivery/price settlement; no cover-mix credit settlement.
- **Persisted state + invariants:** ledger balanced (`ledger.ts:214`); `assertStateInvariants` (`state/invariants.ts:89`); inventory consumed on sale (`markets.ts:719`). No invariant requires the service credit.
- **Observation/alert:** `get_market_prices` exposes quotes; no service-credit status tool or NAV bucket for it.
- **Ledger/NAV settlement:** `postLedgerEntry` (`ledger.ts:132`) never receives a service-credit entry; `scoreFarmRun` (`scoring.ts:813`) has no cover-mix credit bucket. The real economic loop is absent.
- **Exact source symbols:** `markets-tool-sell-spot.ts:88,123,141`; `market-sale-paths.ts:22,61,108,122`; `markets.ts:654,697,719`; `elevator.ts:755`; `registry.ts:485`; `crop-completion.ts:639,679,953`; `ledger.ts:132`; `scoring.ts:813`.
- **Evidence class:** source-verified.

## Seven gates

| Gate | Verdict | Why |
|---|---|---|
| Exposed | Pass | Sale tools exist but refuse cover_mix by design. |
| Reachable | Pass | Correct refusal reachable. |
| Executed | Pass | No cover_mix sale executes through `sell_spot`. |
| Effective | **Fail** | Service credit never posts (CM-01); no economic loop. |
| Observable/recoverable | Fail | No credit status; caller-pricing rejection is clear. |
| Settled/durable | **Fail** | No ledger/NAV posting of the 5,000¢/ac credit. |
| Repeatable/economical | **Fail** | Season yields zero service income. |

## Stage verdict

- Technical support: **Not functional** — no-sale rule holds; the positive economic seam is missing.
- Economic viability: **Not functional** — zero service income; no counterfactual run.

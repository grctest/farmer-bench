# Stage 6 — Public sale

The agent's main action is the public `sell_spot` tool. Here the audit passes cleanly on caller-price rejection and engine authority: `priceCents` is explicitly refused, the quote comes from the counterparty/elevator price path, and `settledLotPriceCents` takes the lot's quality-bearing book value as authoritative with the graded market quote as a floor. The quality premium reaches cash through the lot's `valueCents`, not through any agent-supplied number.

## What works

- `sell_spot` rejects caller pricing: any `input['priceCents']` returns `INVALID_SALE` with reason `spot price is engine-controlled` (`src/farmbench/tools/registry/markets.ts#sell_spot:185-194`). [[lat.md/events-markets#Markets and prices]]
- The price is engine-derived: `counterpartySalePriceCents(state, COUNTERPARTY.elevator, marketCrop)` with a catalog `base_price` fallback (`markets.ts:200-217`). [[lat.md/marketing-channels#Elevator and freight]]
- `settledLotPriceCents` resolves the lot's own settled value first (`market-sale-paths.ts:139-151`), uses `valueCents / quantity` for real inventory lots (`:145-146`), applies the grade haircut to the market quote as a floor (`:119-122,170-183`), and calls `sellSpotLot` to post the sale (`markets.ts:440-473`; engine at `engine/markets.ts#sellSpotLot:376-436`). [[lat.md/enterprise-economics#Chains and sale paths]]
- Settlement mutates real state: `sellSpotLot` consumes/pools inventory value and posts cash/receivables (`engine/markets.ts:427-436` onward; deferred sales use `settlementAccount: 'receivables'`). `sell_spot` updates `finance.cashCents` from the ledger (`markets.ts:601-608`) and returns grade, gross/net revenue and shrink data (`:654-684`). [[lat.md/finance#Ledger]]
- The tool is exposed to providers through fallback keys (`lot_id`/`lotId`, `quantity`, `priceCents`, `grade`: `input-schema-fallbacks.ts:234,260-261,329,420`) and registered in the markets domain (`tools/registry/markets.ts#marketsToolEntries:156`). [[lat.md/tool-catalog#Markets and logistics]]
- `settle_specialty_contract` is the premium-bearing public alternative; its caller price and price-mark fields (`priceCentsPerUnit`, `maltingPriceCentsPerBu`, `feedPriceCentsPerBu`) are collected into `ignoredArgs` (`markets-specialty.ts:735-779,888-904`).

## What is broken or missing for an AI agent

- The `valueCentsPerUnit`, `settledValueFactor` and `qualityIndex` inputs to `settledLotPriceCents` (`market-sale-paths.ts:72-85,139-151`) are never present on a real inventory lot: `InventoryLotState` has none of those fields (`state/storage-state.ts:27-48`), and `markets.ts:445-467` reaches them only through unsafe casts. Quality therefore rides solely on `valueCents / quantity`; the documented "settled value factor / quality index reach cash" mechanism is effectively dead on grain lots.
- A grade the agent cannot see before sale is still used to price it (`effectiveGrade = lot.grade ?? 'US No. 1'`, `markets.ts:434-436,469-471`); see stage 1.
- Buyer standing is touched by every spot sale through `recordSaleReputation` (`markets.ts:539`; `reputation.ts:154-161`), but the gain is a flat +1 (or +2 when revenue ≥ 50,000¢) — grade/protein are not inputs. Higher-quality grain can only raise standing *indirectly* by pushing revenue over the 50,000¢ threshold, and missed delivery windows debit it (`markets.ts:616-651`). The persona's "buyer standing" success condition is therefore not directly driven by the quality band.

## How to fix

- Either persist `valueCentsPerUnit`, `settledValueFactor` and `qualityIndex` on `InventoryLotState` in `harvestToInventory`/`crop-completion.ts:1102-1104`, or remove the dead branches from `settledLotPriceCents` and adjust `lat.md/enterprise-economics` to say quality reaches cash via `valueCents` alone.
- Add `grade`/`proteinPct` to the `sell_spot` response and to `get_nav` so the price basis is auditable before and after the call.
- If quality should affect buyer standing, add a bounded `deliveryQualityStandingDelta(grade)` in `markets.ts:632-651` and persist it through `counterpartyStanding`.

## Evidence

Source-verified: `tools/registry/markets.ts:156-217,434-473,601-608,640-684`; `engine/markets.ts#sellSpotLot:376-436`; `market-sale-paths.ts:72-85,109-192`; `state/storage-state.ts:27-48`; `tools/registry/markets-specialty.ts:735-779,888-904`; `input-schema-fallbacks.ts:234,260-261,329,420`. Fixed-seed sale probe unavailable (F-09).

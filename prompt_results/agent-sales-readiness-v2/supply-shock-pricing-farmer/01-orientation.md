# 01 — Orientation (prompt §3.1)

Question: can the agent see active supply shocks and current fuel/fertilizer
quotes before committing to a sale? **Evidence: source-verified.**

| Step | Chain | Verdict |
|---|---|---|
| Registry | `get_supply_shocks` in `tools/registry/advanced-systems.ts:297-321` (in `advancedSystemsToolEntries:2538`, aggregated `tools/registry.ts:205`); `get_input_market` in `tools/registry/markets.ts:1677`; `get_market_prices` in `tools/registry/observe.ts:891` | Pass |
| Schema/availability | `get_supply_shocks` `phase:'*'`, `readOnly:true`; generated closed schema via `tools/registry.ts:620`; dispatcher `validateToolArgs` (`runner/tool-validation.ts:139`) | Pass |
| Handler (shocks) | `advanced-systems.ts:312` → `engine/market-rhythm.ts:195#supplyShockReadContext` (date-filtered `activeSupplyShocks`, `salePriceEffect:'none'`, rationing/multiplier only when `category` arg given) | Pass, explicit input-cost label |
| Handler (quotes) | `markets.ts:1686-1706` → `tools/registry/market-input-quote.ts:54#inputMarketQuote` per product: `shockIds`, `priceMultiplier`, `rationingPct`, `available`, `unitPriceCents`, ETA | Pass |
| Observation | `engine/observe-views.ts:794` saleable lots carry `spotQuoteCentsPerUnit`+`enablingTool:'sell_spot'`; `engine/observe.ts:249` fuel view carries shocked `dieselQuoteCentsPerL`; shock start/expire notices (`engine/supply-shocks.ts:594#appendShockNotices`) surface in observation notices | Partial — no dedicated `supplyShocks` slice in `buildObservation`; agent must call `get_supply_shocks`/`get_input_market` or read notices |
| Ledger/standing | n/a (reads are `state`-pure; `market-input-quote.ts` mutates nothing) | Pass |

**Works.** Two independent read tools expose active shocks with category
multiplier/rationing, and the quote tool names the shock ids behind a moved
price — the agent can explain *why* fuel/fertilizer re-quoted.

**Gaps.** (a) `buildObservation` has no shock slice — `observe.ts:2731` only
feeds `state.supplyShocks !== undefined` into `observedSystemNames`; a
shock-blind agent that never calls `get_supply_shocks` sees only a notice.
(b) `supplyShockReadContext` without `category` returns `active` records but
no multiplier/rationing — the headline number an agent wants requires knowing
the category arg name. See F-05-4 (Low).

Fix pointer: `findings-and-fixes.md` F-05-4.

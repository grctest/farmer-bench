# Stage 2 — Shock

**Question:** do `rationedSupplyQuantity` and `supplyShockPriceMultiplier` cap delivered
amount and price it from active shock state?

## Verdict

**Partial pass.** The price multiplier is live on the quote and order paths and expires
correctly; rationing is live for substitute-free shocks (e.g. fuel) but is neutralised for
any shock that lists substitutes (SSH-01). Runtime was not re-probed.

## Evidence matrix

| Gate | Status | Tool / symbol | Evidence class | Notes |
|---|---|---|---|---|
| Exposed | Pass | `get_input_market` returns per-product `priceMultiplier`, `rationingPct`, `available`, `substitutes`, `shockIds` and top-level `activeShocks` (`markets.ts:2530-2600`) | source-verified | Active shock record includes `expiresYearIndex/Day`, `priceMultiplier`, `rationingPct`, `substitutes`. |
| Reachable | Pass | `order_input` resolves supplier and product from the catalog; `placeInputOrder` (`input-market.ts:595`) applies the current shock set | source-verified | Cash gate (`INSUFFICIENT_FUNDS`) is the only state gate beyond valid ids. |
| Executed | Pass | `placeInputOrder` reads `activeSupplyShocks` (`:727-733`), calls `rationedSupplyQuantity` (`:734`) and `supplyShockPriceMultiplier` (`:751`) | source-verified | `fulfillable = floor(rationed.availableQuantity)` caps the scheduled quantity and the charged cost. |
| Effective | **Partial (SSH-01)** | `supplyShockPriceMultiplier` (`supply-shocks.ts:113`) prices quote + order; `rationedSupplyQuantity` (`:202`) caps only when no substitute recovery cancels it | source-verified | Price: `base_price * product of active multipliers`. Ration: see SSH-01 for `shock-fertilizer-spike` (75% + `["manure"]`). |
| Observable and recoverable | Pass | `get_input_market` board + `get_input_market` top-level `activeShocks`; `SUPPLY_SHOCK_STARTED`/`SUPPLY_SHOCK_EXPIRED` notices map to `get_input_market` (`observe-alerts.ts:5603`) | source-verified | The shock record is returned directly, so the window and rationing are disclosed. |
| Settled and durable | Pass | `placeInputOrder` posts one ledger expense (`prepaid_expenses`/cash) for the filled cost; `deliverDueInputOrders` (`:1049`) posts inventory at the amount charged | source-verified | `state.supplyShocks` is persisted and invariant-checked (`state/invariants-advanced-systems.ts:1185-1223`). |
| Repeatable and economical | Pass | `activeSupplyShocks` filters `status === 'active'` and `!supplyShockExpired(record, clock)` (`supply-shocks.ts:88`) | source-verified | A past shock is excluded from quote and order even before the tick marks it expired. |

## Complete trace

| Layer | Exact source symbol | Detail | Evidence class |
|---|---|---|---|
| Public tool / action | `get_input_market` (`markets.ts:2530`), `order_input` (`inputs.ts:158`) | Read board and order path. | source-verified |
| Exact schema | `get_input_market` read schema (paged/filter args echoed as `ignoredArgs`); `inputActionSchema('order_input')` | Closed provider schemas; `world` args ignored and echoed. | source-verified |
| Registration & availability predicate | `TOOL_REGISTRY` (`registry.ts:882`), `providerVisibleTools` (`:1006`), `availableToolsForState` (`:1092`) | `get_input_market` phase `*`; `order_input` phase `M/A/E`; both admitted. | source-verified |
| Handler | `marketsToolEntries` `get_input_market.invoke` → `inputMarketQuote` (`market-input-quote.ts:65`); `inputsToolEntries` `order_input.invoke` → `placeInputOrder` (`input-market.ts:595`) | Both paths use the same active shock helpers. | source-verified |
| Engine mutation | `advanceSupplyShocks` (`supply-shocks.ts:279`) rolled by `createSupplyShockSystem` (`:352`); installed in `catalogSystemOptions` (`systems.ts:85`) and `createStandardSystems` (`:231`); `revalidateSupplyShockExposure` (`:392`) adjusts scheduled deliveries when a shock starts. | Shock system runs in the `supplyShocks` tick slot after `markets`, before `competitors`/`finance`. | source-verified |
| Scheduler / Night caller | Tick system `supplyShocks`; `createMarketSystem`'s `deliverDueInputOrders` (`market-system.ts:1008`) settles delivery. | No separate Night pass; the tick system is the scheduler caller. | source-verified |
| Persisted state & invariants | `state.supplyShocks.records[].{id, shockId, category, status, started* , expires*, severity, priceMultiplier, rationingPct, substitutes, affectedProductCategories, affectedProductIds}` | `assertSupplyShocks` (`invariants-advanced-systems.ts:1185`) bounds fields and forbids active records whose expiry is before the clock. | source-verified |
| Observation / alert | `activeShocks` in `get_input_market` data; `SUPPLY_SHOCK_STARTED` / `SUPPLY_SHOCK_EXPIRED` notices (`supply-shocks.ts:619-655`); `dieselQuoteCentsPerL` in observation (`observe.ts:411`) uses the same multiplier | The notice names the shock and category; full details come from `get_input_market`. | source-verified |
| Ledger / NAV settlement | `placeInputOrder` posts `prepaid_expenses` debit / cash credit for `costCents`; delivery posts `inventory` debit / `prepaid_expenses` credit; `computeNav` (`scoring.ts:1141`) counts prepaid and inventory at par | Quote, order and delivery agree on one charged cost. | source-verified |

## Findings touching this stage

- **SSH-01 (High)** — substitute recovery adds percentage points instead of a shortfall fraction, cancelling rationing for substitute-bearing shocks.
- **SSH-05 (Low)** — `supplyShockRationingPct` and `supplyShockSubstitutes` ignore `affectedProductIds`.
- **SSH-06 (Low)** — supply-shock frequency ignores the difficulty tier multiplier.

## Fixed-seed probe plan (not executed)

- Seed `shock-hedger-1` (and the known shock-rolling seeds from prior committed artifacts as
  leads only), ruleset `realism_v1`, standard opening farm, 365 days / 1,460 ticks.
- Would check: `shock-fertilizer-spike` request yields a non-zero shortfall; `shock-fuel-rationing`
  caps a fill; a shock's expiry day reprices `get_input_market` to `priceMultiplier: 1`.
- **Not run** — no operator authorization for a dispatcher probe.

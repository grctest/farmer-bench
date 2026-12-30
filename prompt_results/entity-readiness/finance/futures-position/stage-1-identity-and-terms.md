# Stage 1 — Identity and terms

**Stage verdict: Fully functional (source-verified).**
**Evidence class: `source-verified`.** No runtime probe was run.

The instrument is one `FuturesPosition` record on `state.market.positions`
(`src/farmbench/engine/markets.ts#FuturesPosition`): crop, expiry day/year,
quantity, side, entry price, posted margin, last mark, and optional margin-call
state. It is cash-settled (no lot or physical delivery) and its terms come from
published constants and live market state, never from a caller-supplied rate,
price, premium or deadline.

## Evidence matrix

| Claim | Evidence class | Exact source |
|---|---|---|
| Interface exists with the stated fields | source-verified | `src/farmbench/engine/markets.ts#FuturesPosition` |
| Initial margin is 8% of notional | source-verified | `src/farmbench/engine/markets.ts#FUTURES_INITIAL_MARGIN_RATE` (`0.08`), used at `src/farmbench/tools/registry/markets.ts#buy_futures` |
| Maintenance margin is 6% | source-verified | `src/farmbench/engine/markets.ts#FUTURES_MAINTENANCE_MARGIN_RATE` (`0.06`), used by `src/farmbench/engine/market-system.ts#futuresMaintenanceFloorCents` |
| Daily carry is 0.6 bp/day | source-verified | `src/farmbench/engine/markets.ts#FUTURES_CARRY_BPS_PER_DAY` (`0.6`), used by `src/farmbench/engine/markets.ts#futuresQuoteCents` and `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices` |
| Convergence constant is 120 and is a compatibility-only publish | source-verified | `src/farmbench/engine/markets.ts#FUTURES_CONVERGENCE_DAYS`; no pricing branch reads it |
| Underscore aliases forward to the canonical constants (no second authority) | source-verified | `src/farmbench/engine/markets.ts#_MAINTENANCE_MARGIN_RATE`, `#_CARRY_BPS_PER_DAY`, `#_CONVERGENCE_DAYS` |
| Trades pay a per-side exchange fee in bps of notional | source-verified | `src/farmbench/engine/markets.ts#EXCHANGE_FEE_BPS` (`1`), `#exchangeFeeCents`, `#postExchangeFee` |
| Readout derives margin, mark, P&L and floor from live state | source-verified | `src/farmbench/tools/registry/quotes.ts#getFuturesPositions` calls `futuresMarkPriceCents`, `FUTURES_INITIAL_MARGIN_RATE`, `futuresMaintenanceFloorCents` |
| Readout terms are not caller-supplied | source-verified | `get_futures_positions` reads no arguments; `buy_futures`/`close_position`/`roll_futures` compute their own quotes |
| Curve readout is a pure projection of the engine quote | source-verified | `src/farmbench/tools/registry/quotes.ts#getFuturesCurve` → `futuresQuoteCents` |
| Documented terms match the constants | source-verified | `lat.md/events-markets.md#Contracts and futures`, `lat.md/finance.md#Final finance parity pass` |

## End-to-end trace

| Layer | Exact tool / symbol | Behavior | Evidence |
|---|---|---|---|
| Public surface | `get_futures_positions` (order 75, `quotes.ts#quotesToolEntries`), phase `*`, `readOnly: true` | Returns each open position with live `markCents`, `unrealizedPnlCents`, `initialMarginAtMarkCents`, `marginBasis: 'mark'`, `maintenanceFloorCents`, expiry, and any margin-call deadline | source-verified |
| Public surface | `get_futures_curve` (order 74.3, `quotes.ts#quotesToolEntries`), phase `*`, `readOnly: true` | Term-structure rows from `futuresQuoteCents` across delivery days | source-verified |
| Public surface | `buy_futures` (order 63), `close_position` (order 64), `deposit_futures_margin` (order 64.5) in `src/farmbench/tools/registry/markets.ts#marketsToolEntries` | Open / close / cure | source-verified |
| Public surface | `roll_futures` (order 122.7) in `src/farmbench/tools/registry/advanced-systems.ts#rollFuturesTool` | Close near leg at mark, open deferred leg at engine quote | source-verified |
| Registration | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` | One entry per name; `TOOL_BY_NAME` throws on duplicate names; no placeholder/agentSafe=false on any futures entry | source-verified |
| Availability | `src/farmbench/tools/registry.ts#availableToolsForState` → `toolsForPhase` → `isToolAvailableInPhase` | `buy_futures`/`close_position` are `M/A/E`; `roll_futures`/`deposit_futures_margin`/read tools are `*`; no `available` or `prerequisite` gate on any futures tool | source-verified |
| Schema | `exportToolSchemas` (generated closed schemas, `additionalProperties: false`) | `buy_futures` admits `crop`, `crop_id`, `deliveryDay`, `qty`, `quantityBu`, `side`; `get_futures_positions` takes no arguments; `get_futures_curve` has a schema-parity defect (FUT-05) | source-verified |
| Handler | `buy_futures` invoke | Derives quote, validates qty/side/day, checks cash for margin+fee | source-verified |
| Persisted state | `FarmState.market.positions` | One `FuturesPosition` per open hedge; removed on close/expiry/liquidation | source-verified |
| Invariants | `src/farmbench/engine/state/invariants.ts#assertFuturesPositions` (called from `#assertStateInvariants`) | Unique non-empty ids, positive finite qty, valid side, positive entry price, bounded mark and call fields | source-verified |
| Observation | `buildObservation` → `buildSalesObservationSlices` | Builds a `marketPositions` slice with mark/floor/risk (pruned by budget — FUT-08) | source-verified |
| NAV | `src/farmbench/engine/scoring.ts#computeNav` | `margin = futuresMarginAssetCents(state) + openPositionMarkToMarketCents(state, state.clock)` | source-verified |

## Gate assessment

- **Exposed:** one registration per tool; correct `markets` domain; provider-visible;
  phase declarations present. The readout exposes state-derived values
  (`initialMarginAtMarkCents`, `maintenanceFloorCents`, live `markCents`).
- **Reachable:** no opening-state prerequisite, no capacity/inventory gate.
  `buy_futures` is callable in morning/afternoon/evening.
- **Executed:** opening posts margin and fee through the ledger and appends the
  position.
- **Effective:** the quote/term authority is the market state, not a caller.
- **Observable and recoverable:** `get_futures_positions` and
  `get_futures_curve` exist; see stage 7 for the observation-slice defect.
- **Settled and durable:** position state is part of `FarmState` and validated
  by invariants; `get_futures_positions` recomputes rather than trusting a stale
  mark.
- **Repeatable and economical:** terms are stable across years; economics are
  reported in stage 9.

## Terms verification notes

- The underscore-prefixed names cited by prompts (`_MAINTENANCE_MARGIN_RATE`,
  `_CARRY_BPS_PER_DAY`, `_CONVERGENCE_DAYS`) are re-exports, not a second
  authority (the historical FUT-03 caveat).
- `FUTURES_CONVERGENCE_DAYS = 120` is published but not read by pricing: the
  mark prices from the same term-structure quote as entry
  (`futuresMarkPriceCents` → `futuresQuoteCents`). This is documented intent in
  `lat.md/events-markets.md#Contracts and futures`, not a new defect.
- A caller-supplied price, premium, rate or deadline is not accepted by any
  futures tool: `buy_futures` has no price argument, `close_position` prices at
  `futuresMarkPriceCents`, `roll_futures` uses `futuresQuoteCents`, and
  `deposit_futures_margin` accepts only an amount, validated as a positive
  safe integer.

## Findings

No stage-1-specific defect beyond the shared schema/alias items (FUT-05,
FUT-17). Stage 1 is assessed **fully functional** on identity and terms.

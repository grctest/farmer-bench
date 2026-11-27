# Stage 1 — Orientation

## Stage verdict: Partially functional

`get_input_market` is now catalog/state-grounded and exposes quotes, ETAs, tiers, in-transit exposure and refuge terms; shortage alerts are published, but supplier shocks are absent in the default ruleset.

## Scope

Verify that `get_input_market`, `get_observation` and inventory reads disclose stock, quotes, supplier tiers, pending deliveries, ETAs, shocks and seed shortages before planting.

## Evidence chain

| Gate | Finding | Evidence |
|---|---|---|
| Registry entry + phase | `get_input_market` markets `*` (markets.ts:1219-1222); `get_observation` in observe registry; input reads in `inputMarketExtras` | source-verified |
| Provider schema/fallback/aliases | handler ignores caller args (`_args`), so no caller-echo quote | source-verified |
| Dispatcher validation | read-only `get_` names callable at night (dispatcher.ts:966, 1014) | source-verified |
| Handler | quotes from `inputMarketQuote(state, product, suppliers, activeShocks, commodityMove)` (markets.ts:1240-1248); `inputMarketExtras` adds in-transit cents, scheduled orders, shortage alerts and refuge terms (market-input-read.ts:11-26) | source-verified |
| Engine mutation | none | source-verified |
| Scheduler/Night caller | supply-shock system created only under `realism_v1` (systems.ts:81-94) | source-verified |
| Persisted state/invariants | `state.scheduled` input deliveries, `state.inventory` lots, `state.supplyShocks` | source-verified |
| Observation | `inputMarketObservation` publishes `inputOrdersInTransitCents` and shortage alerts (input-market.ts:1362-1405) | source-verified |
| Ledger/NAV/scoring | prepaid orders in cash/ledger; no receivable mark for in-transit stock | source-verified |

## Positive path

An agent reads per-product quotes with supplier tiers, live caps, ETAs, active shocks (when enabled), in-transit prepaid cents and `refugeTerms.requiredRefugePct = 0.2` with `enablingTool:'order_input'`.

## Negative/guard path

A ready field with no matching seed lot produces a shortage alert naming `order_input`; unknown supplier/product quotes fall back to catalog base without caller inflation.

## Findings

- **SS-02 (Medium here, High at stage 4):** `activeShocks` is empty in standard runs because `catalogSystemOptions` omits `supplyShocks` unless `rulesetId === 'realism_v1'` (systems.ts:81). Fix: wire shocks into standard behind a run-config exposure knob.

Source label: source-verified throughout. No runtime probe was run.

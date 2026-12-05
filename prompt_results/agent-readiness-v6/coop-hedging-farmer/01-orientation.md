# 21.1 Orientation — positions, co-op, reputation, calendar
Header: seed `1` (label only, not run) · single ruleset · standard opening · 365d · runtime NOT re-probed.

| Tool | Registration | Handler/read | File:symbol | Class | Gate |
|---|---|---|---|---|---|
| `get_coop_equity` | finance group | coop equity/calls view | `tools/registry/finance.ts:1758` | source-verified | ✓ |
| `get_reputation` | community group | counterparty scores+multipliers | `tools/registry/community.ts:406`; `engine/reputation.ts#reputationPriceMultiplier:109` | source-verified | ✓ |
| `get_shared_market` | foundation | market state reader | `tools/registry/foundation.ts:183,1158` | source-verified | ✓ |
| `manage_markets action=calendar|bid` | market-rhythm group | calendar/bid actions | `tools/registry/market-rhythm.ts:24-26` | source-verified (existence) | ✓ |
| `get_options` | advanced-systems | open positions/catalog | `tools/registry/advanced-systems.ts:188` | source-verified | ✓ |
| `get_negotiation_status` | advanced-systems (negotiationToolEntries filter :2565) | session view | `tools/registry/advanced-systems.ts:161` | source-verified | ✓ |
| `get_profit_levers` | profit-levers group (tool-catalog.md:53) | levers w/ prereqs | lat-verified | source-verified (lat) | ✓ |

Registry assembly: finance (finance.ts:318), markets (markets.ts:243), advanced-systems (advanced-systems.ts:2538) spread into `TOOL_REGISTRY` (registry.ts:584); providerVisible/exportToolSchemas/availableToolsForState/dispatcher chain as prompt19 §01. No duplicate negotiation/options shadow found: negotiation entries live only in advanced-systems (grep names unique), options only there + futures in markets. Observation: coop view joined in `buildObservation` (observe.ts:3441 `coopEquityValueCents`), regulator standing view (observe-views.ts:4108), option expiry deadlines surfaced via finance deadlines (finance.ts:242-246). **Verdict: Pass.**

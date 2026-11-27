# Stage 1 — Orientation

Before trading, an agent needs to see legal option contracts, strikes, premium/margin bands and expiries, then its own positions with live marks. The current build does publish open positions with engine marks and an enabling tool, but it never publishes the contract catalog: a `get_option_contracts`-style tool does not exist, so an empty-book agent must guess ids from outside the tool surface.

## What works

- `SalesMarketPositions.options` (`src/farmbench/engine/observe.ts:595-643`) exposes each open position's `id`, `cropId`, `kind`, `side`, `quantity`, `strikeCentsPerUnit`, `premiumCentsPerUnit`, `markPriceCents`, `markValueCents`, `status` and `enablingTool`. [[lat.md/enterprise-economics#Options and negotiation]]
- The enabling tool is `settle_option` on each option row (`src/farmbench/engine/observe-views.ts:452`), so a marked position is actionable from the observation slice.
- Persisted engine marks are available on `OptionsPositionState` through the module augmentation at `src/farmbench/engine/options.ts:5-18`; `get_options` reads the same book the nightly mark writes.

## What is broken or missing for an AI agent

- **F-02 — no contract discovery.** The only read of `context?.catalog?.options?.contracts` in `src/` is inside the `open_option` handler (`src/farmbench/tools/registry/advanced-systems.ts:573-577`), where a caller id is validated and then discarded; no tool returns contract ids, `min_strike_cents`/`max_strike_cents`, `premium_pct`, `margin_pct` or `expiry_day`. With an empty book the agent has no legal starting point. [[lat.md/tool-catalog#Info, compliance, and systems]]
- **F-05 — option notices have no enabling tool.** `NOTICE_TOOL_BY_CODE` (`src/farmbench/engine/observe-alerts.ts:1435`, consumed at `observe-views.ts:1843`) has no `OPTION_MARGIN_CALL` or `OPTION_AUTO_SETTLED` entry, so a margin-call notice arrives without a discoverable next action even though the position slice itself points at `settle_option`.
- **F-03 — expiry metadata is inert.** `expiry_month` and `contract_size` appear only in the catalog schema (`src/farmbench/catalog/schemas.ts:943,948`); the default expiry is still `contract.expiry_day` (`src/farmbench/engine/options.ts:174`), so a "December" contract named with `expiry_day: 20` has no month link.

## How to fix

- Add a read-only `get_option_contracts` tool that projects `catalog.options.contracts` with id, kind, underlying, strike band, premium/margin percentages and resolved expiry; attach it as the `enablingTool` on an empty-book option opportunity.
- Map `OPTION_MARGIN_CALL` to `settle_option` (or a new `respond_to_margin_call`) in `NOTICE_TOOL_BY_CODE` so the nightly notice is actionable.
- Resolve default expiry from `expiry_month`/`expiry_day` to the first occurrence after opening, and echo resolved expiry and contract sizing in `open_option` data.

## Evidence

Source-verified: `observe.ts:595-643`; `observe-views.ts:452,1843`; `observe-alerts.ts:1435`; `advanced-systems.ts:573-577`; `options.ts:174`; `schemas.ts:943,948`. Runtime seed-1 dispatcher probe unavailable (EIO), see folder README.

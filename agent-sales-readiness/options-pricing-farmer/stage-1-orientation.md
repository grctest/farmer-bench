# Stage 1 — Orientation

Before trading, the agent needs an exposed read that shows option contracts, allowed strikes and expiries, plus the live underlying price it will be valued against. The price read is healthy (`get_market_prices`) and `get_options` reports positions, but there is **no tool that exposes the options contract catalog** and `buildObservation` publishes no option opportunity or enabling tool, so the agent cannot discover which `contractId` to send or what strike band is legal before it trades.

## What works

- `get_options` (`src/farmbench/tools/registry/advanced-systems.ts:124-170`, order 111 in `advancedSystemsToolEntries` at `:1710-1729`) is a live, `phase:'*'`, read-only tool returning every position with `strikeCentsPerUnit`, `expiresYearIndex`/`expiresDay`, `status`, `underlyingPriceCents`, `intrinsicValueCents` and `markValueCents` (`:136-154`). [[lat.md/tool-catalog#Info, compliance, and systems]]
- `get_market_prices` (`src/farmbench/tools/registry/observe.ts:743-750`) returns the full `state.market` including `pricesCents` and `lastClose`; the seed-1 probe returned `corn: 460`, `soybean: 1150`, `wheat: 600`. This is the engine close that every option quote and settlement actually uses (`src/farmbench/engine/markets.ts#marketPrice:325-327`). [[lat.md/events-markets#Markets and prices]]
- Option tool arguments are exposed to typed callers: `input-schema-fallbacks.json#tools.open_option` lists `contractId`, `side`, `quantity`, `strikeCentsPerUnit`, `expiresDay`, `expiresYearIndex`, `positionId`; `settle_option` lists `positionId`, `exercise`, `underlyingPriceCents` ([[lat.md/tool-domains#Schema fallbacks]]).
- The catalog itself is validated and loadable: `loadOptionsCatalog`/`parseOptionsCatalog` (`src/farmbench/catalog/options.ts:9-37`) reject duplicate ids and inverted strike bands, and `OptionContractDefinitionSchema` (`src/farmbench/catalog/schemas.ts:936-953`) types the contracts. [[lat.md/catalog-domains#Water, sensors, and contracts]]

## What is broken or missing for an AI agent

- **No contract-discovery tool.** The only read of `context.catalog.options.contracts` in `src/` is inside the `open_option` handler (`advanced-systems.ts:589`); it is used to validate a caller-supplied id and never returned. `get_options` shows only already-open positions, so on an empty book (the seed-1 probe returned `positions: []`) the agent has no in-tool way to learn the four ids (`opt-corn-call-dec`, `opt-corn-put-dec`, `opt-soybean-call-nov`, `opt-wheat-put-jul`), their strike bands (400–800 / 900–1600 / 450–850), or their `premium_pct`/`margin_pct`.
- **No option signal in the observation.** `buildObservation` (`src/farmbench/engine/observe.ts:669-1226`) has no `option` reference; its ≤8-item opportunity slice (`:45,1215-1223`) comes from `visibleProfitOpportunities` (`:32`), which has no option source, and `noticeEnablingTool` (`:2165-2176`) maps no `OPTION_*` code. The agent therefore gets no prompt-level nudge that options exist or that a strike is actionable. [[lat.md/tools#Observations]]
- **Expiry semantics are misleading.** `expiry_month` is schema-only (`src/farmbench/catalog/schemas.ts:948`) and `contract_size` is unused; a "December" call has no December expiry in the engine (see [stage 6](stage-6-tool-route.md)). The agent cannot infer a valid expiry from the contract name.
- The contract premium/margin schedule is a low-confidence internal estimate (`src/farmbench/catalog/provisional.ts:386-402`, `src/farmbench/catalog/source-register.ts:577-603`), so even a perfect discovery tool would surfaced uncalibrated numbers. [[lat.md/validity#Calibration and performance]]

## How to fix

- Add a `get_option_contracts` read tool in `advancedSystemsToolEntries` (`advanced-systems.ts:1710-1729`) that returns `context.catalog.options.contracts` — id, underlying, kind, unit, `contract_size`, `min_strike_cents`/`max_strike_cents`, `premium_pct`, `margin_pct`, and a real expiry computed from `expiry_month`/`expiry_day` — so an agent can pick a contract without guessing.
- Add an option opportunity source to `buildObservation` (`observe.ts:1215-1223`) with `enablingTool: 'get_option_contracts'`, and add `OPTION_MARGIN_CALL`/`OPTION_AUTO_SETTLED` cases to `noticeEnablingTool` (`:2165-2176`) pointing at `get_options`/`settle_option`.
- Use `expiry_month` in `openOptionPosition` (`src/farmbench/engine/options.ts:75-90`) when defaulting `expiresDay`/`expiresYearIndex`, and echo the resolved expiry in `get_options`.

## Evidence

Seed-1 probe: `get_options` → `OK {"positions":[],"openPositions":0}`; `get_market_prices` → corn 460¢. Source-verified: `advanced-systems.ts:124-170,589,1710-1729`; `observe.ts:32,45,669-1226,2165-2176`; `observe.ts:743-750`; `markets.ts:325-327`; `catalog/options.ts:9-37`; `catalog/schemas.ts:936-953`; `catalog/provisional.ts:386-402`. No EIO was encountered by the seed-1 probe (folder README, F-11).

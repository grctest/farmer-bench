# Stage 1 — Orientation

**Question:** can the agent see co-op equity, counterparties, the market-report calendar/bid, shared market and profit levers before committing capital?

## Intended behavior (design docs)

Observation tools expose farm truth without leaking hidden state, including co-op-equity status and a bounded opportunity list with prerequisite tools (`lat.md/tool-catalog.md#Observation and memory`, `lat.md/tools.md#Observations`). Market-report days are scheduled information events on the isolated `markets.report` stream (`lat.md/events-markets.md#Market report rhythm`); co-op equity/calls and counterparty reputation are first-class state (`lat.md/community-welfare.md#Cooperatives`, `lat.md/community-welfare.md#Counterparty reputation`). The observation builder is documented to project deadlines and opportunities with `tool`/`label`/`requires` (`lat.md/tools.md#Observations`).

## What works now (seed 1, probe A)

- Every orientation tool is registered and available: `get_coop_equity`, `get_coop_status`, `get_reputation`, `get_shared_market`, `manage_markets`, `get_profit_levers`, `get_observation` (`src/farmbench/tools/registry/finance.ts:1380`, `observe.ts:1219`, `community.ts:69`, `market-rhythm.ts`, `profit-levers.ts`, `observe.ts:251`).
- `get_coop_equity` returns `valueCents:0`, `haircutPct:0.15`, `shares:0` on a fresh run; `get_reputation` returns all neutral counterparties at score 50/`neutral` (`src/farmbench/engine/reputation.ts:18`).
- `manage_markets calendar` returns the four report days (90/190/210/250) with volatility bands; `manage_markets bid` returns a noisy daily cash bid (`src/farmbench/engine/market-rhythm.ts:12`, `:132`). Probe A: corn bid 455 vs engine mark 460.
- **CH-8 FIXED:** the market-rhythm seam is now seeded automatically by the dispatcher (`src/farmbench/runner/dispatcher.ts:370`), not only by the opt-in tool. Probe A reported `marketRhythm: true` on day 1 and `get_observation` returned `marketReport: { enabled: true, appliedReports: 0 }`. `enableMarketRhythm` (`src/farmbench/engine/market-rhythm.ts:66`) still exists for explicit control but is no longer required; `advanceMarketRhythmNight` (`:78`) now has a seam at every tick.
- **CH-10 partly FIXED:** `buildObservation` now publishes `reputation` (all counterparties with score/band) and `marketReport` views (`src/farmbench/engine/observe.ts:1113-1118`, `:1194`), and a `coop` view once a co-op seam exists (`:1181`; probe-profit returned `{equityCents:100000, membershipShares:1, capitalCallCents:0}` immediately after `join_coop`). `get_profit_levers` now advertises `coop_capital`, `contract_sale`, `hedge_futures`, `negotiation` and `market_rhythm` (`src/farmbench/engine/profit-opportunities.ts:241-269`), replacing the v2 "no co-op/hedge lever" gap. Their relevance is promoted to 25 once a co-op/contract seam is active (`:459-464`).
- Fallback schemas cover the handler arguments this strategy needs (`src/farmbench/tools/input-schema-fallbacks.ts:24`, `:148`); probe calls with `contractId`, `sessionId`, `basisCentsPerUnit`, `strikeCentsPerUnit`, `quantityBu`, `callPct` all validated.

## What is broken or missing now

- **CH-10 residual (still-open, Medium): `get_shared_market` is empty under the standard ruleset.** Probe A returned `sharedMarketId:null`, `competitorCount:0`, all capacities zero, `competitors:[]`. The competitor arena is only created when `catalog.competitors` exists (`src/farmbench/runner/dispatcher.ts`), which a standard seed-1 run does not supply. The persona's "market-institution information advantage" has no shared arena data to read.
- **CH-17 (NEW, Low): the four-item opportunity slice does not advertise this tech tree on a fresh farm.** `visibleProfitOpportunities` returns the full lever catalog, but coop/contract/hedge/negotiation/report levers score relevance 0 until `coopActive` is true (`src/farmbench/engine/profit-opportunities.ts:395-398`, `:459-464`). Probe A's observation `opportunities` started with `poultry`, `crop`, `livestock_processing`, `herd`. A disciplined agent must call `get_profit_levers` (which does list them) to discover the institutions; they are not free in the first four observation slots.
- No price-forecast tool exists for this strategy; weather forecasts (`lat.md/weather.md#Forecasts`) are not price forecasts, and `oracle_partial` is explicitly non-scoring (`lat.md/runner-scripts.md#Lifecycle drivers`). `manage_markets` is the only market-information surface.

## Exact fixes

1. **CH-10 residual:** either supply a competitor catalog for standard runs so `get_shared_market` has data, or document in `lat.md/events-markets.md#Supply shocks and competitors` that the shared market is empty under `standard` and direct agents to `get_competitors`/the arena tools instead.
2. **CH-17:** give the coop/hedge levers a small non-zero baseline relevance so they can appear in the four-slot observation slice on a fresh farm (currently only promoted after a coop/contract seam exists), or raise the slice cap for the first day. Keep `get_profit_levers` as the full authoritative list.
3. Optionally add a compact `coop`/`reputation`/`market_report` block to the provider prompt cheat-sheet (`src/farmbench/providers/prompt.ts`) so text-only callers see the multipliers and next report day without spending rounds on `get_observation`.

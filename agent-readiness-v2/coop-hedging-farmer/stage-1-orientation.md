# Stage 1 — Orientation

**Question:** can the agent see co-op equity, counterparties, the market-report calendar/bid, shared market and profit levers before committing capital?

## Intended behavior (design docs)

Observation tools should expose farm truth without leaking hidden state, including co-op-equity status and a bounded opportunity list with prerequisite tools (`lat.md/tool-catalog.md#Observation and memory`, `lat.md/tools.md#Observations`). Market-report days are scheduled information events on the isolated `markets.report` stream (`lat.md/events-markets.md#Market report rhythm`); co-op equity/calls and counterparty reputation are first-class state in `lat.md/community-welfare.md#Cooperatives` and `lat.md/community-welfare.md#Counterparty reputation`. The observation builder is documented to project deadlines and opportunities with `tool`/`label`/`requires` (`lat.md/tools.md#Observations`).

## What works now

- Every orientation tool is registered and morning-available (P1): `get_coop_equity`, `get_coop_status`, `get_reputation`, `get_shared_market`, `manage_markets`, `get_profit_levers` (`src/farmbench/tools/registry/finance.ts:1140`, `src/farmbench/tools/registry/observe.ts:1219`, `src/farmbench/tools/registry/community.ts:65`, `src/farmbench/tools/registry/foundation.ts:111`, `src/farmbench/tools/registry/market-rhythm.ts:24`, `src/farmbench/tools/registry/profit-levers.ts:17`).
- Fallback schemas now cover the handler arguments this strategy needs: `COMMON_TOOL_ARG_KEYS` includes `sessionId`, `contractId`, `lotId`, `callPct`, `priceCents`, `shares`, `filed`, `inspectorSignoff`, `weatherRecord`, and per-tool entries add `fairPriceCents`, `strikeCentsPerUnit`, `deliveryDay`, `basisCentsPerUnit` etc. (`src/farmbench/tools/input-schema-fallbacks.ts:24`, `:149`); this closes the v1 "fallback schemas cannot express tool args" trap.
- `get_coop_equity` returns `valueCents:0`, `haircutPct:0.15`, `shares:0` on a fresh seed-1 run, and `get_reputation` returns the nine neutral counterparties at 50/`neutral` (P1; `src/farmbench/engine/reputation.ts:35`, `:258`).
- `manage_markets calendar` returns the four report days (90/190/210/250) with volatility bands; `manage_markets bid` returns a noisy daily cash bid (P1; `src/farmbench/engine/market-rhythm.ts:12`, `:132`). The tool description now explicitly says the domain can "opt into scheduled report days" (`src/farmbench/tools/registry/market-rhythm.ts:29`), which is a documentation improvement over v1.
- `buildObservation` now projects up to four richer opportunities (`id`/`tool`/`label`/`requires`) and state-backed contract delivery/payment deadlines (`src/farmbench/engine/observe.ts:841`, `:1292`), satisfying part of the v1 CH-10 fix request.

## What is broken or missing now

- **CH-8 (still-open, Medium): report steps remain opt-in.** `advanceMarketRhythmNight` returns immediately unless `extendedSystems.marketRhythm` exists (`src/farmbench/engine/market-rhythm.ts:66`, `:83`); the opening state has no such seam (P1), and `calendar` returns `alerts: []` until `enable` is called (`src/farmbench/tools/registry/market-rhythm.ts:52`). The `enable` verb is at least named in the tool description now, so a careful agent can find it; the v1 request for an explicit first-day opt-in notice is not implemented.
- **CH-10 (still-open, Medium): no co-op/reputation/market-report block in `buildObservation`.** The builder surfaces `marketRhythmAlerts` (`src/farmbench/engine/observe.ts:706`), opportunities and deadlines, but has no `coop` or `reputation` view; the agent must spend rounds on explicit reads. `get_profit_levers` still returns crop/value-added/direct/perennial/storage/... levers and **no co-op, contract, hedge, negotiation or reputation lever** (`src/farmbench/engine/profit-opportunities.ts`; P1).
- **CH-10 (still-open): shared market is empty on seed 1.** The competitor arena is only created when `run.catalog.competitors` exists (`src/farmbench/runner/dispatcher.ts:308-310`); P1 `get_shared_market` returned `sharedMarketId:null`, `competitorCount:0`, all capacities zero. The persona's "market-institution information advantage" has no arena data under the standard ruleset.
- No price-forecast tool exists for this strategy; weather forecasts (`lat.md/weather.md`) are not price forecasts, and `oracle_partial` is non-scoring.

## Exact fixes

1. Seed `marketRhythm: { appliedReports: [] }` in the canonical opening state, or have `manage_markets calendar` add an explicit `NOTICE-MARKET-RHYTHM-OPTIN` with the `enable` verb; update `lat.md/events-markets.md#Market report rhythm` to state the opt-in contract.
2. Add `coop`, `reputation` and `market_report` views to `buildObservation` (`src/farmbench/engine/observe.ts`) so equity, calls, reputation multipliers and the next report day are free with every round.
3. Add co-op/contract/hedge/negotiation levers to `visibleProfitOpportunities` (`src/farmbench/engine/profit-opportunities.ts`) so `get_profit_levers` and the observation opportunities actually advertise this tech tree.
4. Document that `get_shared_market` is empty under `standard` rulesets, or supply a competitor catalog for standard runs.

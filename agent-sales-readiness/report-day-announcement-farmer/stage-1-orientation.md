# Stage 1 — Orientation

Before committing to a sale, the agent needs to see the four report days, the current phase/day clock, and a usable quote. The read surface is healthy: `manage_markets` `calendar` publishes the report schedule, `get_market_prices` and `manage_markets` `bid` expose quotes, and `buildObservation` carries the clock plus a `marketReport` view and pre-report alerts. What the agent cannot see in advance is the *direction* of the seeded step — by design it only becomes visible after the announcement lands, so orientation is about positioning, not prediction.

## What works

- `manage_markets` with `action:'calendar'` returns the full `MARKET_REPORTS` array (four fixed days) plus currently-running rhythm alerts. The tool is registered at `src/farmbench/tools/registry/market-rhythm.ts#marketRhythmToolEntries:20,46-54` (name `manage_markets` at `:24`, phase `'M/A/E'` at `:27`) and assembled into `TOOL_REGISTRY` at `src/farmbench/tools/registry.ts:62,115`; uniqueness is asserted at `:408-417`. A committed dispatcher test calls it successfully (`tests/unit/engine/market-rhythm.test.ts:105-111`). [[lat.md/events-markets#Market report rhythm]] [[lat.md/tool-catalog#Tool catalog#Markets and logistics]]
- The phase clock is genuinely observable: `SimClock` carries `yearIndex`/`day`/`phase`/`ticks` (`src/farmbench/engine/clock.ts:67-73`) and advances in the canonical `morning → afternoon → evening → night` order (`:4,60-65,100-131`; [[lat.md/simulation#Phase clock]]).
- Exact post-report quotes are readable through `get_market_prices`, which returns the whole `state.market` including `pricesCents` (`src/farmbench/tools/registry/observe.ts:740-753`, phase `'*'`). `get_market_offers` adds spot/forward prices and buyer slots (`:1321-1340`). [[lat.md/marketing-channels#Elevator and freight]]
- `manage_markets` `bid` returns a seeded noisy cash bid centred on the spot price (`cashBidCents`, `src/farmbench/engine/market-rhythm.ts:132-147`; tool at `registry/market-rhythm.ts:55-62`); the run seed reaches it via `src/farmbench/runner/dispatcher.ts:1314`.
- `buildObservation` emits pre-report alerts within a 7-day window (`marketRhythmAlerts`, `src/farmbench/engine/market-rhythm.ts:165-187`, spread into alerts at `src/farmbench/engine/observe.ts:965`) and a `marketReport: { enabled:true, appliedReports }` view when the seam exists (`observe.ts:1264-1271`). A committed test asserts the alert reaches `buildObservation(...).alerts` (`tests/unit/engine/market-rhythm.test.ts:92-104`). [[lat.md/tools#Observations]]

## What is broken or missing for an AI agent

- **The step direction is not pre-announced.** `marketRhythmAlerts` only says `"<id> due in N day(s)"` with `severity:'low'` (`market-rhythm.ts:181-186`); the step is drawn with `uniform(seed,'markets.report',day,...)` only when the report due night runs (`:61`, `:93`). An agent cannot know whether day 250 will be favourable until the morning after, so "sell just after a favorable announcement" necessarily means a same-day reaction, not a plan.
- **The enabling opportunity can be crowded out.** `PROFIT_OPPORTUNITIES` includes `market_rhythm` with relevance 5 (25 only if a co-op/counterparty domain is active) (`src/farmbench/engine/profit-opportunities.ts:284-288,501-502`), while observations surface at most four opportunities ([[lat.md/tools#Observations]]). A crop-focused agent may never be told the rhythm tool exists unless it enumerates the tool registry.
- **One report advertises a price move it cannot deliver.** Calendar output publishes `livestock_on_feed` (day 210, `cattle`/`hog`) alongside crop reports, but those keys are absent from market state (see Stage 3 / F-01). Orientation therefore overstates the tradable calendar.

## How to fix

- Add a read-only `get_market_report_calendar` tool (or enrich `manage_markets calendar`) that returns, per report, the affected crop keys that actually exist in `state.market.pricesCents`, so the agent does not plan around the livestock no-op.
- Promote `market_rhythm` opportunity relevance above the top-4 cut whenever `appliedReports` is empty for the current year, or add an always-on `marketReport` hint to `Observation` with `enablingTool:'manage_markets'`.
- Optionally publish an embargoed *direction* field on the report alert (with a stated fidelity) so the persona can pre-position inventory rather than react within one evening.

## Evidence

Source-verified: `market-rhythm.ts:55-63,132-147,165-187`; `registry/market-rhythm.ts:20-62`; `registry.ts:62,115,408-417`; `observe.ts:965,1264-1271`; `registry/observe.ts:740-753,1321-1340`; `clock.ts:4,60-73,100-131`; `profit-opportunities.ts:284-288,501-502`; `tests/unit/engine/market-rhythm.test.ts:92-111`. Runtime dispatcher probe unavailable (environment EIO), see folder README.

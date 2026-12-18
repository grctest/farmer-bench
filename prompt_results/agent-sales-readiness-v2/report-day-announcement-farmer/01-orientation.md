# Stage 1 - Orientation: can the agent see the report calendar and the clock before deciding a sale?

**Verdict: WORKS, with two observability gaps.**

## What the docs promise

`lat.md/events-markets.md` §Market report rhythm says `MARKET_REPORTS` publishes report days, affected products and volatility bands, that `marketRhythmAlerts` warns up to seven days ahead only when opted in, and that `marketRhythmStatus` reports whether rhythm is on plus the applied reports and the next report day, exposed by `get_input_market` as `marketStatus.rhythm`. The phase clock is the four-phase/365-day clock described in `lat.md/simulation.md` §Phase clock.

## What the code does

- Phase clock: `src/farmbench/engine/clock.ts#PHASE_WINDOWS` fixes morning/afternoon/evening as interactive (10 rounds each) and night as non-interactive; `src/farmbench/engine/observe.ts#buildObservation` publishes the clock in every observation. This is unconditionally available.
- Report calendar: `src/farmbench/tools/registry/market-rhythm.ts#marketRhythmToolEntries` (`manage_markets`) has an `action: 'calendar'` branch that returns the whole `MARKET_REPORTS` array plus the ids of active rhythm alerts. `manage_markets` is registered by `src/farmbench/tools/registry.ts#TOOL_REGISTRY` (spread of `marketRhythmToolEntries`, order 114.0), has no availability predicate, and runs in `M/A/E`.
- Next report: `src/farmbench/tools/registry/markets.ts#marketsToolEntries` (`get_input_market`, phase `*`) publishes `marketStatus.rhythm = marketRhythmStatus(state)`; `src/farmbench/engine/market-rhythm.ts#marketRhythmStatus` returns `{ enabled, source: 'persisted-state', appliedReports, nextReport }`, where `nextReport` is the nearest unapplied report with `daysUntil`.
- Seven-day warning: `src/farmbench/engine/market-rhythm.ts#marketRhythmAlerts` is folded into the observation alert fan-in at `src/farmbench/engine/observe-views.ts` (~line 5071), gated on the persisted rhythm seam.
- Observation slice: `src/farmbench/engine/observe.ts#buildObservation` carries the raw market state (`market: state.market`, line 291) and an optional `marketReport` slice (type at line 2982) that is labelled `FORECAST_BASIS` with `settlementInput: false` (lines 4258-4285).

## What works

All four report days and the next report are reachable through tools before any sale, and the phase clock is in every observation. No orientation step requires guessing.

## What is broken or missing for an AI agent

- **F7 - the seven-day alert names no enabling tool.** `marketRhythmAlerts` returns only `{id, kind:'event', message, severity}`; the fan-in at `observe-views.ts` (~5091) infers an enabling tool only from a `call <tool>` message pattern, and the message is `"planting_intentions due in 3 day(s)"`. A text-only agent is told a report is coming but not which tool reads the calendar (`manage_markets`) or the status (`get_input_market`).
- **F11 - the `marketReport` observation slice is labelled non-settlement while the same market prices are settlement inputs.** The label is accurate for the forecast-count numbers it carries, but the field name suggests the report calendar; the actual report step is only visible in `market.pricesCents` (persisted state) and in notices. There is no observation field that says "report applied, direction +X bps" - the agent must read the notice or diff prices.
- `get_input_market` exposes `nextReport` but not `appliedReportBps`, so the past step magnitudes are only in the inbox notice text (see F8).

## How to fix

Add `enablingTool: 'manage_markets'` to each `marketRhythmAlerts` row (F7); expose `appliedReportBps` from `marketRhythmStatus` (F8); rename or split the `marketReport` observation slice so the advisory forecast numbers and the settlement-relevant report calendar are distinct (F11). Details in `findings-and-fixes.md`.

## Evidence

- `lat.md/events-markets.md` §Market report rhythm (lines 55-65).
- `src/farmbench/engine/market-rhythm.ts#marketRhythmStatus`, `#marketRhythmAlerts`.
- `src/farmbench/tools/registry/market-rhythm.ts#marketRhythmToolEntries` (`calendar`).
- `src/farmbench/tools/registry/markets.ts#marketsToolEntries` (`get_input_market` -> `marketStatus.rhythm`).
- `src/farmbench/engine/observe-views.ts` alert fan-in; `src/farmbench/engine/observe.ts#buildObservation`.

# Stage 2 — Trigger detection

**Current state: partly works — signal data exists, but push delivery is incomplete (S1, still-open).**

Weather, events, shocks and insurance deadlines are modelled and *pull*-reachable: `get_climate` reports the regime (`src/farmbench/engine/weather.ts:~712-751`), `get_events action=summary|stages` exposes staged event summaries (`src/farmbench/tools/registry/events.ts`), and the Dec-10 insurance cutoff is a named observation deadline. But a climate regime change emits **no notice**, and `stageForTick`/`isEventRevealed` (`src/farmbench/engine/events.ts:657,684`) still have no callers, so `buildObservation` shows only same-day events. `noticeEnablingTool` maps only five codes to an enabling tool (`src/farmbench/engine/observe-alerts.ts:1034-1047`) — no supply-shock, market-report or insurance entries.

**Impact.** An adaptive agent must proactively poll `get_climate`/`get_events`/`manage_markets` each phase; it will not be told by an alert that a pivot trigger fired or which tool to call next. This is a discoverability gap, not a crash.

**Exact fix.** Emit `CLIMATE_REGIME_CHANGED` from the climate system naming `get_climate`; wire staged summaries into `allAlerts`; extend `noticeEnablingTool`; select notices by severity rather than a fixed tail. Source-verified, runtime not re-probed.

# 15 Stage 2 — Trigger detection
Source-only; seed 1 frame, 365 d, runtime not re-probed.

| Signal | Source path | Observable before onset? | Symbol | Verdict |
|---|---|---|---|---|
| Weather | `droughtActiveForState` events.ts:474 with live consumers care.ts:641, agronomy.ts:1173 (ET), livestock.ts:371, observe-views.ts:2662/2690; forecast via `get_weather_forecast` + run-config forecastSkill (engine/run-config.ts:299 grep) | forecast tool exists; confidence is tier-derived not per-day published in traced lines — **partial** | `droughtActiveForState` | Observable: pass; confidence granularity: Not verifiable |
| Market | `manage_markets` weight/calendar (market-rhythm.ts:24); market-rhythm lat events-markets §Market report rhythm | dated reports via calendar action (registration-level) | `manage_markets` | pass (source) |
| Program/insurance | information-programs lat: programs, insurance, information dating (§Information dating) | `get_programs`/insurance status tools (observe registry lat tool-catalog:15) | lat | pass (lat+registration) |
| Loss (crop/herd) | events system (systems.ts:160-162 when events catalog present), livestock disease tick, scheduler pause alerts (lat CHANGELOG: actionable work-order recovery alerts) | alerts in observation/notices | `createEventSystem`, `advanceHerdDisease` | pass |
| Decision window still open? | phase-gated tools (M/A/E) + season windows checked in handlers (e.g. pond season, planting windows in scheduler carry-over `windowOpen` carry-over.ts:698-705 cancels paused planting when window closes) | rejection codes name enabling tool / window-closed code WEATHER_WINDOW_CLOSED :701 | `autoResumeDecision` | pass (source): late pivots fail with a specific code rather than silently no-op |

Honest limit: whether a *specific* seed-1 forecast warns before a *specific* onset is runtime behaviour — not probed, labelled Not verifiable. The code paths that publish weather/market/event state to the agent all exist with live callers (grep-verified above), which is the source-level claim made here.

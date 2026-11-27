# Stage 1 — Orientation

The agent needs a tool that exposes the four report days and the current phase clock before deciding whether to hold or sell around an announcement.

## What works

- `manage_markets action=calendar` returns `MARKET_REPORTS` plus the alert ids currently visible (`tools/registry/market-rhythm.ts:46-54`); the report table carries `id`, `day`, `crops` and `bandBps` (`engine/market-rhythm.ts:17-32`). `[[lat.md/events-markets#Market report rhythm]]`
- `marketRhythmAlerts` emits a `"<id> due in N day(s)"` low-severity alert within 7 days for an opted-in run (`market-rhythm.ts:169-192`) and is included in observation alerts (`engine/observe-views.ts:1786`).
- The phase clock is 4 phases × 365 days (`clock.ts#PHASE_WINDOWS`; `[[lat.md/simulation#Phase clock]]`) and the observation carries `clock` alongside market reads.
- A `marketReport:{enabled,appliedReports}` projection appears in `buildObservation` when the seam exists (`observe.ts:1305-1312`).

## What is broken or missing for an AI agent

- The step **direction is never pre-announced**: `reportStepBps` is drawn only inside the nightly application (`market-rhythm.ts:61,98`), and `marketRhythmAlerts` carries no direction or magnitude. An agent cannot pre-position; it can only react after the step is in the close.
- The `market_rhythm` profit opportunity has relevance 5 (25 only with a co-op domain) and observations surface at most four opportunities (`profit-opportunities.ts:622,681-695`), so the enabling `manage_markets` action can be crowded out. `[[lat.md/tools#Observations]]`

## How to fix

- Add an always-on `marketReport` observation hint with `enablingTool:'manage_markets'`, `action:'calendar'` and days-to-next-report; publish a fidelity-limited direction field if the design allows.
- Raise `market_rhythm` relevance when `appliedReports` is empty for the year and exempt it from the four-item truncation.

## Evidence

- `market-rhythm.ts:17-32,61,98,169-192`; `tools/registry/market-rhythm.ts:46-54`; `observe-views.ts:1786`; `observe.ts:1305-1312`; `profit-opportunities.ts:622,681-695`.
- Probe unrun (EIO); calendar reachability is verified by tool handler and caller chain.

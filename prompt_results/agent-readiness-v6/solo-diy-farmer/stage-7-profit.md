# Stage 7 - Profit

Goal: reconcile a fixed-seed 365-day solo year through owner hours, machinery/fuel, input costs and sales to cash and NAV; repeat and verify terminal state.

## Evidence matrix

| Gate | Verdict | Evidence | Class |
|---|---|---|---|
| Effective | **not established** | no no-hire fixed-seed margin. The scripted driver runs with the owner as sole operator but is a mixed-enterprise path and is unprofitable on seeds 1-3 (`docs/reference/scripted-year-baseline.json`) | committed-artifact |
| Observable / recoverable | pass | `get_nav_breakdown`, score breakdown | committed-artifact |
| Settled / durable | not verified | invariants at Night close; no replay run | not re-probed |
| Repeatable / economical | **not verifiable** | a second cycle is plausible but unmeasured | - |

## Trace

- Reads: `get_nav_breakdown`, `get_balance_sheet`, `get_cash_flow_statement`.
- Engine: `src/farmbench/engine/scoring.ts#scoreFarmRun`; `src/farmbench/runner/scripted.ts#runScriptedFarmYears` (committed driver).
- Committed artifact: `docs/reference/scripted-year-baseline.json`.

## Findings

- **SOLO-01 (High)** no fixed-seed no-hire margin; the dated mixed reference is unprofitable on seeds 1-3 and cannot establish solo profitability. See `findings-and-fixes.md`.

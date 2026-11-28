# Stage 3: Best time to engage — market analyst

**Stage verdict: Fully functional.** Fee, lag, freshness and both clocks are published before purchase; advice is useful only when consumed fresh.

Evidence classes: **source-verified** = direct read of current `src/` symbol; **committed-artifact** = dated repository artifact; **runtime-probed** = fixed-seed dispatcher probe (none were run); **historical** = prior-audit claim. All claims below are **source-verified** unless labelled otherwise.

## Evidence matrix

| Claim | Exact source symbol | Class | Result |
|---|---|---|---|
| Fee/lag/freshness disclosure | `src/farmbench/tools/registry/info-advice.ts:588-610` | source-verified | `costCents`, `publishedCostCents`, `lagDays`, `publishedLagDays`, `expiresAt`, `freshnessDays:3` returned |
| Freshness predicate | `src/farmbench/engine/info-state.ts#infoNotExpired / market-advice.ts:194-206,419-421` | source-verified | stale delivered signal → `STALE_ADVICE` |
| Stale read | `src/farmbench/tools/registry/info-advice.ts:180-198,256-267` | source-verified | `adviceReadId` past expiry returns `STALE_ADVICE` with enabling tool |

## Complete end-to-end trace

- Handler gates: topic validation → `INVALID_TOPIC` (`:296-312`), `adviceSource` unknown → `UNKNOWN_ID` (`:351-360`), dedupe by `adviceRequestKeys` → `DUPLICATE_ADVICE_REQUEST` (`:367-376`), cash gate → `INSUFFICIENT_FUNDS` (`:377-386`), 16-hour owner gate → `NO_OPERATOR` (`:387-398`); all codes registered in `src/farmbench/tools/tool-codes.ts`.
- The no-source branch publishes every source profile and the three-day freshness window (`:313-350`).
- Night: `advanceAdviceNight` (`src/farmbench/engine/market-advice.ts:318-397`) resolves due requests into `deliveredSignals`/`lastPriceSignal`, called from `src/farmbench/engine/finance-system.ts:146` inside `runTick` (`src/farmbench/engine/tick.ts:99-104`).
- Observation: `adviceSignalView` via `src/farmbench/engine/observe-views.ts:1253`, stale-read alert with enabling tool at `src/farmbench/engine/observe-alerts.ts:1749-1766`, retained reads at `src/farmbench/engine/observe.ts:2490-2491`; the no-source branch publishes every source profile (`:313-350`).

## Findings at this stage

No defect; the two clocks are published but not labelled distinctly (see MA-03).

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat needs a 730-day horizon for its `year_offset=1` harvest). Seeds 1-3 are referenced only via the committed baseline artifact and are not proof of entity profitability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime is **not re-probed**.

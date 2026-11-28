# Stage 3: Best time to engage — paid weather service

**Stage verdict: Fully functional.** Fee, accuracy, freshness and the free alternatives are disclosed before subscribing.

Evidence classes: **source-verified** = direct read of current `src/` symbol; **committed-artifact** = dated repository artifact; **runtime-probed** = fixed-seed dispatcher probe (none were run); **historical** = prior-audit claim. All claims below are **source-verified** unless labelled otherwise.

## Evidence matrix

| Claim | Exact source symbol | Class | Result |
|---|---|---|---|
| Pre-purchase disclosure | `src/farmbench/tools/registry/info-advice.ts:313-350,588-610` | source-verified | all source profiles and `ADVICE_FRESHNESS_DAYS=3` published |
| Zero lag | `src/farmbench/engine/info-network.ts:125-133 / info-advice.ts:424-429` | source-verified | `lagDays:0`; `advisedLagDays` reduces only covered subscriptions |
| Stale read | `src/farmbench/tools/registry/info-advice.ts:180-198,256-267` | source-verified | expired `adviceReadId` returns `STALE_ADVICE` |

## Complete end-to-end trace

- Handler gates: topic validation → `INVALID_TOPIC` (`:296-312`), `adviceSource` unknown → `UNKNOWN_ID` (`:351-360`), dedupe by `adviceRequestKeys` → `DUPLICATE_ADVICE_REQUEST` (`:367-376`), cash gate → `INSUFFICIENT_FUNDS` (`:377-386`), 16-hour owner gate → `NO_OPERATOR` (`:387-398`); all codes registered in `src/farmbench/tools/tool-codes.ts`.
- A 0-day lag means `decisionUsableAt` equals the current day, but the immediate observation is still flagged provisional (`:598-600`).
- Observation: `adviceSignalView` via `src/farmbench/engine/observe-views.ts:1253`, stale-read alert with enabling tool at `src/farmbench/engine/observe-alerts.ts:1749-1766`, retained reads at `src/farmbench/engine/observe.ts:2490-2491`; the no-source branch publishes every source profile (`:313-350`).

## Findings at this stage

No defect.

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat needs a 730-day horizon for its `year_offset=1` harvest). Seeds 1-3 are referenced only via the committed baseline artifact and are not proof of entity profitability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime is **not re-probed**.

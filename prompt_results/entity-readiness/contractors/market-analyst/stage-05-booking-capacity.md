# Stage 5: Booking, lead time and capacity — market analyst

**Stage verdict: Fully functional.** Reads are idempotent by source/topic/day, lag is integer days, and no analyst capacity is invented.

Evidence classes: **source-verified** = direct read of current `src/` symbol; **committed-artifact** = dated repository artifact; **runtime-probed** = fixed-seed dispatcher probe (none were run); **historical** = prior-audit claim. All claims below are **source-verified** unless labelled otherwise.

## Evidence matrix

| Claim | Exact source symbol | Class | Result |
|---|---|---|---|
| Idempotency | `src/farmbench/tools/registry/info-advice.ts:367-376 / market-advice.ts#adviceRequestKey:136-143` | source-verified | duplicate key → `DUPLICATE_ADVICE_REQUEST`, no charge |
| Integer lag | `src/farmbench/engine/info-state.ts#addInfoDays / market-advice.ts:286-315` | source-verified | `dueAt=addInfoDays(current,lagDays)` on the 365-day clock |
| Owner hours | `src/farmbench/engine/market-advice.ts#chargeAdviceHours:152-177` | source-verified | 0.25 hours debited even without the wellbeing seam; 16-hour cap enforced |

## Complete end-to-end trace

- Handler gates: topic validation → `INVALID_TOPIC` (`:296-312`), `adviceSource` unknown → `UNKNOWN_ID` (`:351-360`), dedupe by `adviceRequestKeys` → `DUPLICATE_ADVICE_REQUEST` (`:367-376`), cash gate → `INSUFFICIENT_FUNDS` (`:377-386`), 16-hour owner gate → `NO_OPERATOR` (`:387-398`); all codes registered in `src/farmbench/tools/tool-codes.ts`.
- Mutation: fidelity chain `sensorMultiplier × subscriptionMultiplier × adviceQualityMultiplier × adjustedRiskRate(1, flags)` (`:430-454`) → `adviceObservation` (`:482-487`); fee via `postLedgerEntry` (`:512-531`); cash from `accountBalanceCents(ledger,'cash')` (`:551`); `chargeAdviceHours` (`:545-555`); persisted `AdviceRead` + `adviceRequestKeys`/`pendingAdviceRequests` (`:557-581`).
- Night: `advanceAdviceNight` (`src/farmbench/engine/market-advice.ts:318-397`) resolves due requests into `deliveredSignals`/`lastPriceSignal`, called from `src/farmbench/engine/finance-system.ts:146` inside `runTick` (`src/farmbench/engine/tick.ts:99-104`).
- No capacity field for the analyst exists in `PUBLISHED_ADVICE_SOURCES` or `state`; none is needed.

## Findings at this stage

No defect.

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat needs a 730-day horizon for its `year_offset=1` harvest). Seeds 1-3 are referenced only via the committed baseline artifact and are not proof of entity profitability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime is **not re-probed**.

# Stage 5: Booking, lead time and capacity — paid weather service

**Stage verdict: Fully functional.** Weather reads are deduped per day/topic and the free sources remain reachable without a subscription.

Evidence classes: **source-verified** = direct read of current `src/` symbol; **committed-artifact** = dated repository artifact; **runtime-probed** = fixed-seed dispatcher probe (none were run); **historical** = prior-audit claim. All claims below are **source-verified** unless labelled otherwise.

## Evidence matrix

| Claim | Exact source symbol | Class | Result |
|---|---|---|---|
| Idempotency | `src/farmbench/tools/registry/info-advice.ts:367-376` | source-verified | `advice:${source}:${topic}:${year}:${day}` key; duplicate → `DUPLICATE_ADVICE_REQUEST` |
| 0 owner-hours | `src/farmbench/engine/info-network.ts:131 / info-advice.ts:545-555` | source-verified | `chargeAdviceHours(state,0)` is a no-op mutation |
| Free reachability | `src/farmbench/tools/registry/info-advice.ts:377-386` | source-verified | 0¢ sources pass the cash gate even at negative cash |

## Complete end-to-end trace

- Handler gates: topic validation → `INVALID_TOPIC` (`:296-312`), `adviceSource` unknown → `UNKNOWN_ID` (`:351-360`), dedupe by `adviceRequestKeys` → `DUPLICATE_ADVICE_REQUEST` (`:367-376`), cash gate → `INSUFFICIENT_FUNDS` (`:377-386`), 16-hour owner gate → `NO_OPERATOR` (`:387-398`); all codes registered in `src/farmbench/tools/tool-codes.ts`.
- No capacity field exists for the weather service.
- The 18,000¢ `weather_premium` is a separate prepaid subscription (`info-subscriptions.ts:46-58`) that waives visit fees via `advisedVisitCostCents`.

## Findings at this stage

PW-03: two distinct instruments share the same published 2,000¢ figure.

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat needs a 730-day horizon for its `year_offset=1` harvest). Seeds 1-3 are referenced only via the committed baseline artifact and are not proof of entity profitability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime is **not re-probed**.

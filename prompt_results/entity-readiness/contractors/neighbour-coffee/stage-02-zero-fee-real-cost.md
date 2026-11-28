# Stage 2: Zero-fee access and real cost — neighbour coffee

**Stage verdict: Fully functional.** Cash gate passes at 0¢ while 0.25 owner-hours and the 1-day lag are genuinely charged.

Evidence classes: **source-verified** = direct read of current `src/` symbol; **committed-artifact** = dated repository artifact; **runtime-probed** = fixed-seed dispatcher probe (none were run); **historical** = prior-audit claim. All claims below are **source-verified** unless labelled otherwise.

## Evidence matrix

| Claim | Exact source symbol | Class | Result |
|---|---|---|---|
| Cash gate | `src/farmbench/tools/registry/info-advice.ts:361-386` | source-verified | `visitCostCents=0` passes even with negative cash |
| Owner hours | `src/farmbench/engine/market-advice.ts#chargeAdviceHours:152-177` | source-verified | 0.25 hours debited; 16-hour cap at `info-advice.ts:387-398` |
| Lag | `src/farmbench/engine/info-subscriptions.ts#advisedLagDays:183-197` | source-verified | uncovered source keeps published lag 1 |

## Complete end-to-end trace

- Handler gates: topic validation → `INVALID_TOPIC` (`:296-312`), `adviceSource` unknown → `UNKNOWN_ID` (`:351-360`), dedupe by `adviceRequestKeys` → `DUPLICATE_ADVICE_REQUEST` (`:367-376`), cash gate → `INSUFFICIENT_FUNDS` (`:377-386`), 16-hour owner gate → `NO_OPERATOR` (`:387-398`); all codes registered in `src/farmbench/tools/tool-codes.ts`.
- Mutation: fidelity chain `sensorMultiplier × subscriptionMultiplier × adviceQualityMultiplier × adjustedRiskRate(1, flags)` (`:430-454`) → `adviceObservation` (`:482-487`); fee via `postLedgerEntry` (`:512-531`); cash from `accountBalanceCents(ledger,'cash')` (`:551`); `chargeAdviceHours` (`:545-555`); persisted `AdviceRead` + `adviceRequestKeys`/`pendingAdviceRequests` (`:557-581`).
- The observation is `decisionUsable:false` (`:598`); the lag is carried by `dueAt` (`:599-607`).

## Findings at this stage

NC-02: 'free' is cash-free only; the hour charge is charged but must be disclosed more prominently.

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat needs a 730-day horizon for its `year_offset=1` harvest). Seeds 1-3 are referenced only via the committed baseline artifact and are not proof of entity profitability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime is **not re-probed**.

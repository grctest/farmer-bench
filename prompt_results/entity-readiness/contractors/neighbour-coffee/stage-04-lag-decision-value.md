# Stage 4: Lag and decision value — neighbour coffee

**Stage verdict: Fully functional.** A price read is delivered on D+1 and a stale read is observably rejected.

Evidence classes: **source-verified** = direct read of current `src/` symbol; **committed-artifact** = dated repository artifact; **runtime-probed** = fixed-seed dispatcher probe (none were run); **historical** = prior-audit claim. All claims below are **source-verified** unless labelled otherwise.

## Evidence matrix

| Claim | Exact source symbol | Class | Result |
|---|---|---|---|
| Lag staging | `src/farmbench/engine/market-advice.ts#makePendingAdviceRequest:286-315` | source-verified | `dueAt=addInfoDays(current,1)` for market topics |
| Night resolution | `src/farmbench/engine/market-advice.ts#advanceAdviceNight:317-397 / finance-system.ts:146` | source-verified | delivered on due day with `signalRef` |
| Stale rejection | `src/farmbench/engine/market-advice.ts#adviceSaleDecision:399-423` | source-verified | expired → `STALE_ADVICE` |

## Complete end-to-end trace

- Night: `advanceAdviceNight` (`src/farmbench/engine/market-advice.ts:318-397`) resolves due requests into `deliveredSignals`/`lastPriceSignal`, called from `src/farmbench/engine/finance-system.ts:146` inside `runTick` (`src/farmbench/engine/tick.ts:99-104`).
- A fresh price signal can move `sell_spot` only inside the 100 bps cap (`market-advice.ts:438-455`).
- An agent acting on the provisional same-day read has no `signalRef` and cannot move a sale.

## Findings at this stage

No defect; decision value exists only for `topic=price` (NC-01).

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat needs a 730-day horizon for its `year_offset=1` harvest). Seeds 1-3 are referenced only via the committed baseline artifact and are not proof of entity profitability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime is **not re-probed**.

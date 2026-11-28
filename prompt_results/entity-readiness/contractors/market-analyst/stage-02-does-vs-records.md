# Stage 2: What it actually does versus what it only records — market analyst

**Stage verdict: Partially functional.** A fresh `price` signal genuinely moves a `sell_spot` quote, but every other topic is memo-only.

Evidence classes: **source-verified** = direct read of current `src/` symbol; **committed-artifact** = dated repository artifact; **runtime-probed** = fixed-seed dispatcher probe (none were run); **historical** = prior-audit claim. All claims below are **source-verified** unless labelled otherwise.

## Evidence matrix

| Claim | Exact source symbol | Class | Result |
|---|---|---|---|
| Grounded price topic | `src/farmbench/engine/market-advice.ts#adviceTopicTruth:213-284` | source-verified | seven topics derive from real price, standing, shock or fee tables |
| Decision bridge | `src/farmbench/engine/market-advice.ts#adviceSalePriceMultiplier:438-455` | source-verified | returns 1 unless `topic==='price'`; capped at ±100 bps |
| Sale consumer | `src/farmbench/tools/registry/markets-tool-sell-spot.ts:148-155,568-575` | source-verified | non-price topics only append a memo; no HTA/basis contract tool consumes a signal |

## Complete end-to-end trace

- Handler stages a pending request only for `isAdviceTopic(topic)` (`info-advice.ts:296-408,532-543`).
- Night: `advanceAdviceNight` (`src/farmbench/engine/market-advice.ts:318-397`) resolves due requests into `deliveredSignals`/`lastPriceSignal`, called from `src/farmbench/engine/finance-system.ts:146` inside `runTick` (`src/farmbench/engine/tick.ts:99-104`).
- Sale path resolves `signalRef` through `adviceSaleDecision` (`markets-tool-sell-spot.ts:130-147`) and applies `adviceSalePriceMultiplier` to the engine quote (`:568-575`); the caller never supplies a value.
- Low-quality report: `adviceObservation` pulls the value toward bias with noise scaled by `1-accuracy` (`info-network.ts:328-344`).

## Findings at this stage

MA-01: only `price` reaches settlement; basis/HTA/options/supply-shock/buyer-reputation stay advisory.

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat needs a 730-day horizon for its `year_offset=1` harvest). Seeds 1-3 are referenced only via the committed baseline artifact and are not proof of entity profitability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime is **not re-probed**.

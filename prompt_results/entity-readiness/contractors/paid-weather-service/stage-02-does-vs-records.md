# Stage 2: What it actually does versus what it only records — paid weather service

**Stage verdict: Partially functional.** Weather topics produce a real seeded forecast/index/alert, but no work-order gate consumes the read.

Evidence classes: **source-verified** = direct read of current `src/` symbol; **committed-artifact** = dated repository artifact; **runtime-probed** = fixed-seed dispatcher probe (none were run); **historical** = prior-audit claim. All claims below are **source-verified** unless labelled otherwise.

## Evidence matrix

| Claim | Exact source symbol | Class | Result |
|---|---|---|---|
| Weather truth | `src/farmbench/tools/registry/info-advice.ts#weatherAdviceGround:101-151` | source-verified | storm from `workWindowGate`, heat from `dailyWeather`, frost from `frostHarvestGate` |
| Forecast fidelity | `src/farmbench/tools/registry/info-advice.ts#publishedForecast:153-178` | source-verified | `tightenForecastInterval` scales the published band, not physical probability |
| No decision bridge | `src/farmbench/tools/registry/info-advice.ts:532-543,598-607` | source-verified | `pending` built only for `marketTopic`; weather returns `decisionUsable:false` with no `signalRef` |

## Complete end-to-end trace

- Weather topics are validated at `:296-312`, grounded at `:401-403`, observed at `:482-492` and persisted as an `AdviceRead` at `:499-511,577`.
- Work-order activation calls the engine gate directly (`registry-work-order-activation.ts`, `registry-work-order-harvest.ts`), never a stored weather signal.
- Night: `advanceAdviceNight` (`src/farmbench/engine/market-advice.ts:318-397`) resolves due requests into `deliveredSignals`/`lastPriceSignal`, called from `src/farmbench/engine/finance-system.ts:146` inside `runTick` (`src/farmbench/engine/tick.ts:99-104`).

## Findings at this stage

PW-01/PW-02: paid forecast is a rich observation but does not authorize or block work.

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat needs a 730-day horizon for its `year_offset=1` harvest). Seeds 1-3 are referenced only via the committed baseline artifact and are not proof of entity profitability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime is **not re-probed**.

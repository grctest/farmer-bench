# Stage 6 — Forecast-driven sale

The persona's whole edge is selling earlier or later because of a forecast. Current source has **no route from a forecast to a sale**: submissions are persisted for calibration only, and the marketing-plan target price is stored but never used by a sale or by plan scoring.

## What works

- The agent can act on its own interpretation by choosing when to call `sell_spot` (a real mutation, Stage 7) and can record intent through `record_marketing_plan`/`set_marketing_plan` (`src/farmbench/tools/registry/info-economy.ts:180-219`; `src/farmbench/tools/registry/info-value.ts:56-63`).
- `send_to_processing` accepts a `pickupDay` "to time the delivery around a forecast" (`src/farmbench/tools/registry/markets.ts:900` region), but it does not read a forecast — timing is free agent choice, not a system-enforced decision. [[lat.md/marketing-channels#Marketing plans]]

## What is broken or missing for an AI agent

- A retry-verified scan for `forecastSubmissions` in `src/` finds only `src/farmbench/engine/info-state.ts:180`, `src/farmbench/tools/registry/info-economy.ts:165,1118,1141,1156,1196,1200` and `src/farmbench/tools/registry/info-value.ts:110,115`. No handler under `src/farmbench/tools/registry/markets.ts`, no settlement helper and no scheduler reads a submission, its id, its value or its interval.
- `MarketingPlanCrop.targetPriceCentsPerUnit` is validated (`src/farmbench/engine/marketing-plan.ts:144-159`), invariant-checked (`src/farmbench/engine/state/invariants-sensing-marketing-water.ts:269-270`) and echoed (`src/farmbench/tools/registry/info-records.ts:139`), but `evaluateMarketingPlan` (`marketing-plan.ts:224`) scores acres/sale shares/strategy only. There is no target-vs-realized attainment metric.
- The chain never meets: `submit_forecast → info.forecastSubmissions` (state write) and `sell_spot → counterpartySalePriceCents → sellSpotLot → ledger` remain independent. [[lat.md/events-markets#Markets and prices]]

## How to fix

Add a forecast-gated action (e.g. `sell_on_forecast`) that reads a price submission + interval, compares the forecast with the engine quote (`counterpartySalePriceCents`), defers or calls the existing `sell_spot` settlement, and writes the submission id into the ledger memo for attribution. Extend `evaluateMarketingPlan` with a target-price attainment metric or treat the plan target as the action's threshold. [[lat.md/finance#Ledger]]

## Evidence

- `src/farmbench/engine/info-state.ts:180`; `src/farmbench/tools/registry/info-economy.ts:165,1118,1141,1156,1196,1200`; `src/farmbench/tools/registry/info-value.ts:110,115`; no market sale handler in the caller set.
- `src/farmbench/engine/marketing-plan.ts:144-159,224`; `src/farmbench/engine/state/invariants-sensing-marketing-water.ts:269-270`; `src/farmbench/tools/registry/info-records.ts:139`.
- Probe unavailable; absence verified by retry-traced identifier scan plus direct reads.

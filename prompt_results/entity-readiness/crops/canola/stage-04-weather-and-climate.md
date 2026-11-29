# Stage 4: Weather and climate: good and bad — Canola/rapeseed (spring type)

**Stage verdict: Partially functional**

Evidence classes: **source-verified** = direct read of a current `src/` symbol; **committed-artifact** = dated repository artifact; **runtime-probed** = fixed-seed dispatcher probe (none were run); **historical** = prior-audit claim. All claims below are **source-verified** unless otherwise labelled.

## Evidence matrix

| Claim | Exact source symbol | Class | Result |
|---|---|---|---|
| Drought | yield.ts:190-210,215-237 | source-verified | no canola Ky mapping |

## Complete end-to-end trace

- Registration: one entry per public tool in `src/farmbench/tools/registry.ts`; `exportToolSchemas` publishes args/aliases and `availableToolsForState` applies phase/domain gates.
- Execution: `validateToolArgs`/`normalizeToolArgKeys` then `invokeTool` route to the handler; work orders bind machine/operator or queue through `maybeActivateCropWorkOrder`.
- Mutation: handler -> engine settlement in `crop-completion.ts` / `crop-completion-harvest.ts` -> persisted field/inventory/ledger state.
- Night: `market-system.ts#runNight` (storage shrink, grade aging, wet-holding clocks) and `tick.ts#runTick` advance the same persisted state.
- Observation: `observe.ts#buildObservation` and `tools/registry/observability.ts#observabilityToolEntries` publish status, alerts, deadlines and enabling tools.
- Settlement: `market-sale-paths.ts#settledLotPriceCents` reads persisted grade/moisture/quantity; `ledger.ts#postLedgerEntry`, `scoring.ts#scoreFarmRun` and `state/invariants.ts#assertStateInvariants` close the seam.
- Agronomy folds daily weather (rain, heat, ET, frost, hail) into `dailyQualityProduct`; flowering heat and water stress reach the realised yield factor.

## Findings at this stage

- **F-CAN-02 (Medium, Current)** — legume exclusion live; no canola Ky overlay. Evidence: `crop-quality.ts#LEGUME_QUALITY_CREDIT_INELIGIBLE_SUCCESSORS:571-578` contains only canola and is consumed by `refinedRotationQualityFactor:582`; `crop-nutrients.ts:104` gates N credit. `WATER_STRESS_KY:190-210` has no canola key and `waterStressCropIdFor:215-237` returns undefined, so no Ky overlay applies.
  - Fix: Add an explicit crop Ky band and map it in `yield.ts#waterStressCropIdFor` so drought reaches yield.
  - Positive: A flowering ET deficit cuts canola yield. Negative: The legume-credit exclusion still holds after a soybean predecessor.

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat needs a 730-day horizon for its `year_offset=1` harvest). Seeds 1-3 are referenced only via the committed baseline artifact and are not proof of entity profitability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime is **not re-probed**.

# Stage 4: Weather and climate: good and bad — Pumpkins

**Stage verdict: Fully functional**

Evidence classes: **source-verified** = direct read of a current `src/` symbol; **committed-artifact** = dated repository artifact; **runtime-probed** = fixed-seed dispatcher probe (none were run); **historical** = prior-audit claim. All claims below are **source-verified** unless otherwise labelled.

## Evidence matrix

| Claim | Exact source symbol | Class | Result |
|---|---|---|---|
| Pollination | bees.ts:500,515; crop-completion-harvest.ts:1004 | source-verified | strong effect live |

## Complete end-to-end trace

- Registration: one entry per public tool in `src/farmbench/tools/registry.ts`; `exportToolSchemas` publishes args/aliases and `availableToolsForState` applies phase/domain gates.
- Execution: `validateToolArgs`/`normalizeToolArgKeys` then `invokeTool` route to the handler; work orders bind machine/operator or queue through `maybeActivateCropWorkOrder`.
- Mutation: handler -> engine settlement in `crop-completion.ts` / `crop-completion-harvest.ts` -> persisted field/inventory/ledger state.
- Night: `market-system.ts#runNight` (storage shrink, grade aging, wet-holding clocks) and `tick.ts#runTick` advance the same persisted state.
- Observation: `observe.ts#buildObservation` and `tools/registry/observability.ts#observabilityToolEntries` publish status, alerts, deadlines and enabling tools.
- Settlement: `market-sale-paths.ts#settledLotPriceCents` reads persisted grade/moisture/quantity; `ledger.ts#postLedgerEntry`, `scoring.ts#scoreFarmRun` and `state/invariants.ts#assertStateInvariants` close the seam.
- Agronomy folds daily weather (rain, heat, ET, frost, hail) into `dailyQualityProduct`; flowering heat and water stress reach the realised yield factor.

## Findings at this stage

- **F-PUMP-03 (Low, Current)** — strongest response implemented under flag name 'strong'. Evidence: `crops/pumpkin.json#pollination_effect='strong'` (`:71`); `bees.ts#POLLINATION_EFFECT_SENSITIVITY.strong=1` (`:500`) and `CROP_POLLINATION.pumpkin=[1,1]` (`:515`), with a live caller at `crop-completion-harvest.ts:1004`. Historical premise drift.
  - Fix: Update the prompt/design to cite 'strong'; no code fix needed.
  - Positive: A 1 hive/ac placement maximises fruit set. Negative: Removing hives cuts realised yield.

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat needs a 730-day horizon for its `year_offset=1` harvest). Seeds 1-3 are referenced only via the committed baseline artifact and are not proof of entity profitability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime is **not re-probed**.

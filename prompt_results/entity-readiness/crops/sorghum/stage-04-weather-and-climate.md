# Stage 4: Weather and climate: good and bad — Sorghum (millet)

**Stage verdict: Fully functional**

Evidence classes: **source-verified** = direct read of a current `src/` symbol; **committed-artifact** = dated repository artifact; **runtime-probed** = fixed-seed dispatcher probe (none were run); **historical** = prior-audit claim. All claims below are **source-verified** unless otherwise labelled.

## Evidence matrix

| Claim | Exact source symbol | Class | Result |
|---|---|---|---|
| Heat ceiling | sorghum.json upper 38 C; timing-curves.ts#floweringHeatYieldFactor | source-verified | highest ceiling live |
| Water stress | yield.ts:190-210,224,263 | source-verified | shallow overall Ky consumed |

## Complete end-to-end trace

- Registration: one entry per public tool in `src/farmbench/tools/registry.ts`; `exportToolSchemas` publishes args/aliases and `availableToolsForState` applies phase/domain gates.
- Execution: `validateToolArgs`/`normalizeToolArgKeys` then `invokeTool` route to the handler; work orders bind machine/operator or queue through `maybeActivateCropWorkOrder`.
- Mutation: handler -> engine settlement in `crop-completion.ts` / `crop-completion-harvest.ts` -> persisted field/inventory/ledger state.
- Night: `market-system.ts#runNight` (storage shrink, grade aging, wet-holding clocks) and `tick.ts#runTick` advance the same persisted state.
- Observation: `observe.ts#buildObservation` and `tools/registry/observability.ts#observabilityToolEntries` publish status, alerts, deadlines and enabling tools.
- Settlement: `market-sale-paths.ts#settledLotPriceCents` reads persisted grade/moisture/quantity; `ledger.ts#postLedgerEntry`, `scoring.ts#scoreFarmRun` and `state/invariants.ts#assertStateInvariants` close the seam.
- Agronomy folds daily weather (rain, heat, ET, frost, hail) into `dailyQualityProduct`; flowering heat and water stress reach the realised yield factor.

## Findings at this stage

- **F-SOR-04 (Low, Current)** — waterStressFactor and lodgingLossFactor have no production caller. Evidence: `yield.ts#waterStressFactor:89` has no caller; `timing-curves.ts#lodgingLossFactor:694` is called only by `validity/metamorphic.ts:120`. The live ET-Ky path is `etDeficitYieldFactor` (`yield.ts:293-309`).
  - Fix: Wire the named helper into the live path or mark it deprecated in the public schema/docs; do not count it as a settlement mechanic.
  - Positive: Response is identical whether the helper is called or not. Negative: Removing the helper does not change settlement.

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat needs a 730-day horizon for its `year_offset=1` harvest). Seeds 1-3 are referenced only via the committed baseline artifact and are not proof of entity profitability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime is **not re-probed**.

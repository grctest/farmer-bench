# Stage 4: Weather and climate: good and bad — Dry beans

**Stage verdict: Fully functional**

Evidence classes: **source-verified** = direct read of a current `src/` symbol; **committed-artifact** = dated repository artifact; **runtime-probed** = fixed-seed dispatcher probe (none were run); **historical** = prior-audit claim. All claims below are **source-verified** unless otherwise labelled.

## Evidence matrix

| Claim | Exact source symbol | Class | Result |
|---|---|---|---|
| Ky stage | yield.ts:203,266 vs dry_bean.json:70 | source-verified | pod_fill vs pod set |

## Complete end-to-end trace

- Registration: one entry per public tool in `src/farmbench/tools/registry.ts`; `exportToolSchemas` publishes args/aliases and `availableToolsForState` applies phase/domain gates.
- Execution: `validateToolArgs`/`normalizeToolArgKeys` then `invokeTool` route to the handler; work orders bind machine/operator or queue through `maybeActivateCropWorkOrder`.
- Mutation: handler -> engine settlement in `crop-completion.ts` / `crop-completion-harvest.ts` -> persisted field/inventory/ledger state.
- Night: `market-system.ts#runNight` (storage shrink, grade aging, wet-holding clocks) and `tick.ts#runTick` advance the same persisted state.
- Observation: `observe.ts#buildObservation` and `tools/registry/observability.ts#observabilityToolEntries` publish status, alerts, deadlines and enabling tools.
- Settlement: `market-sale-paths.ts#settledLotPriceCents` reads persisted grade/moisture/quantity; `ledger.ts#postLedgerEntry`, `scoring.ts#scoreFarmRun` and `state/invariants.ts#assertStateInvariants` close the seam.
- Agronomy folds daily weather (rain, heat, ET, frost, hail) into `dailyQualityProduct`; flowering heat and water stress reach the realised yield factor.

## Findings at this stage

- **F-BEAN-02 (Low, Current)** — catalog 'pod set' vs Ky key 'pod_fill'. Evidence: `crop-quality.ts#ROTATION_PATHOGEN_HOST_GROUPS:1311` maps sunflower and dry_bean to 'sclerotinia' with a 3-year interval (`:1320`); `crops/dry_bean.json#water_sensitivity_peak='pod set'` (`:70`) while `yield.ts#WATER_STRESS_KY.dry_bean` uses `pod_fill` (`yield.ts:203`) and `waterStressStageFor` maps `grain_fill -> pod_fill` (`:266`).
  - Fix: Align the catalog label or the Ky stage key (and `waterStressStageFor`) so the published peak and the applied band share one name.
  - Positive: Drought at pod set applies the 1.15 Ky. Negative: The legume-credit and rotation paths remain unchanged.

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat needs a 730-day horizon for its `year_offset=1` harvest). Seeds 1-3 are referenced only via the committed baseline artifact and are not proof of entity profitability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime is **not re-probed**.

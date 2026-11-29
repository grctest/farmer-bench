# Stage 4: Weather and climate: good and bad — Winter wheat

**Stage verdict: Partially functional**

Evidence classes: **source-verified** = direct read of a current `src/` symbol; **committed-artifact** = dated repository artifact; **runtime-probed** = fixed-seed dispatcher probe (none were run); **historical** = prior-audit claim. All claims below are **source-verified** unless otherwise labelled.

## Evidence matrix

| Claim | Exact source symbol | Class | Result |
|---|---|---|---|
| Vernalization gate | phenology.ts#effectiveGddForDay:988-1014 | source-verified | scales GDD (WW-03) |
| Fusarium window | crop-completion.ts#fusariumTimingAdjustment:1108-1127 | source-verified | Feekes 10.5.1 live |

## Complete end-to-end trace

- Registration: one entry per public tool in `src/farmbench/tools/registry.ts`; `exportToolSchemas` publishes args/aliases and `availableToolsForState` applies phase/domain gates.
- Execution: `validateToolArgs`/`normalizeToolArgKeys` then `invokeTool` route to the handler; work orders bind machine/operator or queue through `maybeActivateCropWorkOrder`.
- Mutation: handler -> engine settlement in `crop-completion.ts` / `crop-completion-harvest.ts` -> persisted field/inventory/ledger state.
- Night: `market-system.ts#runNight` (storage shrink, grade aging, wet-holding clocks) and `tick.ts#runTick` advance the same persisted state.
- Observation: `observe.ts#buildObservation` and `tools/registry/observability.ts#observabilityToolEntries` publish status, alerts, deadlines and enabling tools.
- Settlement: `market-sale-paths.ts#settledLotPriceCents` reads persisted grade/moisture/quantity; `ledger.ts#postLedgerEntry`, `scoring.ts#scoreFarmRun` and `state/invariants.ts#assertStateInvariants` close the seam.
- Agronomy folds daily weather (rain, heat, ET, frost, hail) into `dailyQualityProduct`; flowering heat and water stress reach the realised yield factor.

## Findings at this stage

- **WW-03 (Medium, Current)** — effectiveGddForDay scales thermal GDD by vernalization fraction. Evidence: `phenology.ts#effectiveGddForDay:988-1014` multiplies thermal GDD by `vernalizationProgress` and photoperiod; `vernalizationSatisfied` (`:934-941`) is published only (`observability.ts:899,925`). A partially vernalized stand still accrues scaled GDD, so 'must not flower until satisfied' is not absolute.
  - Fix: Add an explicit `vernalizationSatisfied` precondition to the flowering stage transition, or document the scaling gate as the intended semantic.
  - Positive: A stand with zero chilling hours accumulates zero GDD and cannot reach flowering. Negative: A warm-autumn stand with partial chilling still advances slowly; the observation discloses the unmet requirement.

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat needs a 730-day horizon for its `year_offset=1` harvest). Seeds 1-3 are referenced only via the committed baseline artifact and are not proof of entity profitability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime is **not re-probed**.

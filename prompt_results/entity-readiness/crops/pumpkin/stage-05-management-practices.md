# Stage 5: Management practices: best and worst — Pumpkins

**Stage verdict: Partially functional**

Evidence classes: **source-verified** = direct read of a current `src/` symbol; **committed-artifact** = dated repository artifact; **runtime-probed** = fixed-seed dispatcher probe (none were run); **historical** = prior-audit claim. All claims below are **source-verified** unless otherwise labelled.

## Evidence matrix

| Claim | Exact source symbol | Class | Result |
|---|---|---|---|
| Soil gate | timing-curves.ts:118-125 min 12 C; work-order-planning.ts:222-225 | source-verified | 12 C vs 10 C design |

## Complete end-to-end trace

- Registration: one entry per public tool in `src/farmbench/tools/registry.ts`; `exportToolSchemas` publishes args/aliases and `availableToolsForState` applies phase/domain gates.
- Execution: `validateToolArgs`/`normalizeToolArgKeys` then `invokeTool` route to the handler; work orders bind machine/operator or queue through `maybeActivateCropWorkOrder`.
- Mutation: handler -> engine settlement in `crop-completion.ts` / `crop-completion-harvest.ts` -> persisted field/inventory/ledger state.
- Night: `market-system.ts#runNight` (storage shrink, grade aging, wet-holding clocks) and `tick.ts#runTick` advance the same persisted state.
- Observation: `observe.ts#buildObservation` and `tools/registry/observability.ts#observabilityToolEntries` publish status, alerts, deadlines and enabling tools.
- Settlement: `market-sale-paths.ts#settledLotPriceCents` reads persisted grade/moisture/quantity; `ledger.ts#postLedgerEntry`, `scoring.ts#scoreFarmRun` and `state/invariants.ts#assertStateInvariants` close the seam.
- Work orders bind qualified machine/operator or queue with `activate_work_order`; labelled PHI/REI and label-mode gates are derived from persisted state.

## Findings at this stage

- **F-PUMP-01 (Medium, Current)** — registered 12 C gate; 10 C prompt figure is not published. Evidence: `timing-curves.ts#PLANTING_SLOPES.pumpkin.minSoilTempC=12` (`:118-125`) while `crops/pumpkin.json#gdd.base_c=10`; `tools/work-order-planning.ts:222-225` explicitly registers 12 C as the calibrated warm-cucbit gate and states the 10 C prompt figure is not the published gate. Pumpkin has no calibrated group (`timing-curves.ts:390-401`).
  - Fix: If the 10 C design figure is intended, set `PLANTING_SLOPES.pumpkin.minSoilTempC` to 10; otherwise keep 12 C and correct the prompt/design doc.
  - Positive: A 10.5 C seedbed passes for pumpkins. Negative: A 7 C seedbed is refused.

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat needs a 730-day horizon for its `year_offset=1` harvest). Seeds 1-3 are referenced only via the committed baseline artifact and are not proof of entity profitability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime is **not re-probed**.

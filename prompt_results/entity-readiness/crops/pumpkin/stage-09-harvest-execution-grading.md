# Stage 9: Harvest execution and quality grading — Pumpkins

**Stage verdict: Fully functional**

Evidence classes: **source-verified** = direct read of a current `src/` symbol; **committed-artifact** = dated repository artifact; **runtime-probed** = fixed-seed dispatcher probe (none were run); **historical** = prior-audit claim. All claims below are **source-verified** unless otherwise labelled.

## Evidence matrix

| Claim | Exact source symbol | Class | Result |
|---|---|---|---|
| Hand harvest | registry-work-order-harvest.ts:485-550; capacity.ts:90 | source-verified | crew binding live; no runtime probe |

## Complete end-to-end trace

- Registration: one entry per public tool in `src/farmbench/tools/registry.ts`; `exportToolSchemas` publishes args/aliases and `availableToolsForState` applies phase/domain gates.
- Execution: `validateToolArgs`/`normalizeToolArgKeys` then `invokeTool` route to the handler; work orders bind machine/operator or queue through `maybeActivateCropWorkOrder`.
- Mutation: handler -> engine settlement in `crop-completion.ts` / `crop-completion-harvest.ts` -> persisted field/inventory/ledger state.
- Night: `market-system.ts#runNight` (storage shrink, grade aging, wet-holding clocks) and `tick.ts#runTick` advance the same persisted state.
- Observation: `observe.ts#buildObservation` and `tools/registry/observability.ts#observabilityToolEntries` publish status, alerts, deadlines and enabling tools.
- Settlement: `market-sale-paths.ts#settledLotPriceCents` reads persisted grade/moisture/quantity; `ledger.ts#postLedgerEntry`, `scoring.ts#scoreFarmRun` and `state/invariants.ts#assertStateInvariants` close the seam.
- Harvest settlement checks header scope and combine settings, persists an integer lot with grade/dockage, and reconciles nutrient export.

## Findings at this stage

- **F-PUMP-04 (Low, Current)** — hand-harvest crew binding live; chilling regrade not probed. Evidence: Crew-bound hand harvest is live: `tools/registry-work-order-harvest.ts:485-550` requires a qualified crew via `handHarvestLabourRequirementForCrop` (`engine/scheduler/capacity.ts:90`), returning `HAND_HARVEST_CREW_REQUIRED`; produce grades immature/chilled/rotted exist in `grade-discounts.ts` and holding handling in `grain-handling.json`. No dispatcher probe confirmed the 10 C chilling injury or holding-life regrade.
  - Fix: Run an authorised fixed-seed playthrough and assert the stated unit/binding/regrade outcome.
  - Positive: A chilled lot grades 'chilled' and earns less. Negative: A held-past-14-day lot grades 'rotted'.

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat needs a 730-day horizon for its `year_offset=1` harvest). Seeds 1-3 are referenced only via the committed baseline artifact and are not proof of entity profitability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime is **not re-probed**.

# Stage 10: Sale economics by quality grade — Sunflowers

**Stage verdict: Fully functional**

Evidence classes: **source-verified** = direct read of a current `src/` symbol; **committed-artifact** = dated repository artifact; **runtime-probed** = fixed-seed dispatcher probe (none were run); **historical** = prior-audit claim. All claims below are **source-verified** unless otherwise labelled.

## Evidence matrix

| Claim | Exact source symbol | Class | Result |
|---|---|---|---|
| Harvest grade/losses | harvest.ts#harvestGrade/#combineLossFromSettings/#headerMismatchOutcome/#rockIngestionOutcome; crop-completion-harvest.ts#harvestToInventory | source-verified | lot graded; rejected work rolls back |

## Complete end-to-end trace

- Registration: one entry per public tool in `src/farmbench/tools/registry.ts`; `exportToolSchemas` publishes args/aliases and `availableToolsForState` applies phase/domain gates.
- Execution: `validateToolArgs`/`normalizeToolArgKeys` then `invokeTool` route to the handler; work orders bind machine/operator or queue through `maybeActivateCropWorkOrder`.
- Mutation: handler -> engine settlement in `crop-completion.ts` / `crop-completion-harvest.ts` -> persisted field/inventory/ledger state.
- Night: `market-system.ts#runNight` (storage shrink, grade aging, wet-holding clocks) and `tick.ts#runTick` advance the same persisted state.
- Observation: `observe.ts#buildObservation` and `tools/registry/observability.ts#observabilityToolEntries` publish status, alerts, deadlines and enabling tools.
- Settlement: `market-sale-paths.ts#settledLotPriceCents` reads persisted grade/moisture/quantity; `ledger.ts#postLedgerEntry`, `scoring.ts#scoreFarmRun` and `state/invariants.ts#assertStateInvariants` close the seam.
- Every sale tool calls `settledLotPriceCents`; a caller-supplied price cannot override the persisted grade and moisture.

## Findings at this stage

- **F-SUN-04 (Low, Current)** — 2,200 lb/ac x 25¢/lb settlement not probed. Evidence: `sunflower.json#base_price.unit='lb'` (25¢/lb) and `yield_ceiling` 2,200 lb/ac are source-verified; `market-sale-paths.ts#settledLotPriceCents:205` prices persisted lots per unit; no dispatcher probe confirmed pounds x cents.
  - Fix: Run an authorised fixed-seed playthrough and assert the stated unit/binding/regrade outcome.
  - Positive: Clean lot cash equals 2,200 lb/ac x acres x 25¢ less published charges. Negative: A bushel conversion yields a different value and fails the unit check.

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat needs a 730-day horizon for its `year_offset=1` harvest). Seeds 1-3 are referenced only via the committed baseline artifact and are not proof of entity profitability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime is **not re-probed**.

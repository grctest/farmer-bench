# Stage 13: Profit, invariants and repeatability — Canola/rapeseed (spring type)

**Stage verdict: Not verifiable**

Evidence classes: **source-verified** = direct read of a current `src/` symbol; **committed-artifact** = dated repository artifact; **runtime-probed** = fixed-seed dispatcher probe (none were run); **historical** = prior-audit claim. All claims below are **source-verified** unless otherwise labelled.

## Evidence matrix

| Claim | Exact source symbol | Class | Result |
|---|---|---|---|
| Fallback/invariants | timing-curves.ts#contractSettlementMode/#CONTRACT_FALLBACK_FACTOR; crop-quality.ts#grainGradeAfterStorageDays; state/invariants.ts#assertStateInvariants | source-verified | no cash mint/double sale |

## Complete end-to-end trace

- Registration: one entry per public tool in `src/farmbench/tools/registry.ts`; `exportToolSchemas` publishes args/aliases and `availableToolsForState` applies phase/domain gates.
- Execution: `validateToolArgs`/`normalizeToolArgKeys` then `invokeTool` route to the handler; work orders bind machine/operator or queue through `maybeActivateCropWorkOrder`.
- Mutation: handler -> engine settlement in `crop-completion.ts` / `crop-completion-harvest.ts` -> persisted field/inventory/ledger state.
- Night: `market-system.ts#runNight` (storage shrink, grade aging, wet-holding clocks) and `tick.ts#runTick` advance the same persisted state.
- Observation: `observe.ts#buildObservation` and `tools/registry/observability.ts#observabilityToolEntries` publish status, alerts, deadlines and enabling tools.
- Settlement: `market-sale-paths.ts#settledLotPriceCents` reads persisted grade/moisture/quantity; `ledger.ts#postLedgerEntry`, `scoring.ts#scoreFarmRun` and `state/invariants.ts#assertStateInvariants` close the seam.
- Ledger, receivables, inventory and NAV post once and survive the next tick/phase/year boundary; guard paths fail safely.

## Findings at this stage

- **F-CAN-04 (Low, Current)** — hive ROI and 1,050¢/bu realisation not probed. Evidence: `bees.ts#POLLINATION_EFFECT_SENSITIVITY.fs25_boosted=0.5` (`:500`) with live `canonicalPollinationFactor` in `crop-completion-harvest.ts:1004`; observation publishes pollination status. No fixed-seed probe measured paid-hive ROI or 1,050¢/bu realisation.
  - Fix: Run an authorised fixed-seed playthrough and assert the stated unit/binding/regrade outcome.
  - Positive: A paid hive raises realised yield and cash beyond its cost. Negative: No hive leaves measurable money on the table.

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat needs a 730-day horizon for its `year_offset=1` harvest). Seeds 1-3 are referenced only via the committed baseline artifact and are not proof of entity profitability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime is **not re-probed**.

# Stage 6: Planting calendar: right, too early, too late — Sorghum (millet)

**Stage verdict: Fully functional**

Evidence classes: **source-verified** = direct read of a current `src/` symbol; **committed-artifact** = dated repository artifact; **runtime-probed** = fixed-seed dispatcher probe (none were run); **historical** = prior-audit claim. All claims below are **source-verified** unless otherwise labelled.

## Evidence matrix

| Claim | Exact source symbol | Class | Result |
|---|---|---|---|
| Window/deadline | timing-curves.ts:66 optimal 145; :910 final 170 | source-verified | live |
| Maturity | sorghum.json 1300 GDD @10 C; harvest closes Oct 31 | source-verified | not runtime-probed |

## Complete end-to-end trace

- Registration: one entry per public tool in `src/farmbench/tools/registry.ts`; `exportToolSchemas` publishes args/aliases and `availableToolsForState` applies phase/domain gates.
- Execution: `validateToolArgs`/`normalizeToolArgKeys` then `invokeTool` route to the handler; work orders bind machine/operator or queue through `maybeActivateCropWorkOrder`.
- Mutation: handler -> engine settlement in `crop-completion.ts` / `crop-completion-harvest.ts` -> persisted field/inventory/ledger state.
- Night: `market-system.ts#runNight` (storage shrink, grade aging, wet-holding clocks) and `tick.ts#runTick` advance the same persisted state.
- Observation: `observe.ts#buildObservation` and `tools/registry/observability.ts#observabilityToolEntries` publish status, alerts, deadlines and enabling tools.
- Settlement: `market-sale-paths.ts#settledLotPriceCents` reads persisted grade/moisture/quantity; `ledger.ts#postLedgerEntry`, `scoring.ts#scoreFarmRun` and `state/invariants.ts#assertStateInvariants` close the seam.
- Planting settlement applies the timing slope, soil-temperature gate and final-planting coverage; replant rebinds seed, labour and a machine.

## Findings at this stage

- **F-SOR-03 (Low, Current)** — Jul 5 maturity before frost is source-plausible but not probed. Evidence: `FINAL_PLANTING_DAYS.sorghum=170` (`timing-curves.ts:910`), 1,300 GDD at a 10 C base (`sorghum.json`), harvest window closes Oct 31; no fixed-seed dispatcher probe was run.
  - Fix: Run an authorised fixed-seed playthrough and assert the stated unit/binding/regrade outcome.
  - Positive: A Jul 5 planting reaches mature within the horizon. Negative: A post-day-170 planting voids coverage and misses maturity.

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat needs a 730-day horizon for its `year_offset=1` harvest). Seeds 1-3 are referenced only via the committed baseline artifact and are not proof of entity profitability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime is **not re-probed**.

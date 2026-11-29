# Stage 11: Storage: ideal conditions, rot by condition, spoilage-to-price — Dry beans

**Stage verdict: Fully functional**

Evidence classes: **source-verified** = direct read of a current `src/` symbol; **committed-artifact** = dated repository artifact; **runtime-probed** = fixed-seed dispatcher probe (none were run); **historical** = prior-audit claim. All claims below are **source-verified** unless otherwise labelled.

## Evidence matrix

| Claim | Exact source symbol | Class | Result |
|---|---|---|---|
| Storage branch | crop-quality.ts:1198,1224,1863; drying.ts severe gate | source-verified | live but not probed |

## Complete end-to-end trace

- Registration: one entry per public tool in `src/farmbench/tools/registry.ts`; `exportToolSchemas` publishes args/aliases and `availableToolsForState` applies phase/domain gates.
- Execution: `validateToolArgs`/`normalizeToolArgKeys` then `invokeTool` route to the handler; work orders bind machine/operator or queue through `maybeActivateCropWorkOrder`.
- Mutation: handler -> engine settlement in `crop-completion.ts` / `crop-completion-harvest.ts` -> persisted field/inventory/ledger state.
- Night: `market-system.ts#runNight` (storage shrink, grade aging, wet-holding clocks) and `tick.ts#runTick` advance the same persisted state.
- Observation: `observe.ts#buildObservation` and `tools/registry/observability.ts#observabilityToolEntries` publish status, alerts, deadlines and enabling tools.
- Settlement: `market-sale-paths.ts#settledLotPriceCents` reads persisted grade/moisture/quantity; `ledger.ts#postLedgerEntry`, `scoring.ts#scoreFarmRun` and `state/invariants.ts#assertStateInvariants` close the seam.
- Night passes shrink and regrade the lot; a badly held lot settles lower through the canonical price path.

## Findings at this stage

- **F-BEAN-04 (Low, Current)** — storage branch/severe gate source-verified but not probed. Evidence: `isStorageSensitiveCrop` is consumed by `crop-quality.ts#advanceStoredCropQuality` (`:1198,:1224`) and `grainGradeAfterStorageDays` (`1198,:1224,:1863-1872`); `grain-handling.json` dry_bean severe 22% is read by `elevator.ts#elevatorReceivingGateFor`. No dispatcher probe was run.
  - Fix: Run an authorised fixed-seed playthrough and assert the stated unit/binding/regrade outcome.
  - Positive: A hot/wet bin loses more bushels than a cool/dry one. Negative: A wet lot above the severe gate is rejected rather than settled.

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat needs a 730-day horizon for its `year_offset=1` harvest). Seeds 1-3 are referenced only via the committed baseline artifact and are not proof of entity profitability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime is **not re-probed**.

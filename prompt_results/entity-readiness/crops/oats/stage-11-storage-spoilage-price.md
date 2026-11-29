# Stage 11: Storage: ideal conditions, rot by condition, spoilage-to-price — Oats

**Stage verdict: Partially functional**

Evidence classes: **source-verified** = direct read of a current `src/` symbol; **committed-artifact** = dated repository artifact; **runtime-probed** = fixed-seed dispatcher probe (none were run); **historical** = prior-audit claim. All claims below are **source-verified** unless otherwise labelled.

## Evidence matrix

| Claim | Exact source symbol | Class | Result |
|---|---|---|---|
| Storage band | grain-handling.json oats 12-13% safe / 16% severe | source-verified | drives Night rot |

## Complete end-to-end trace

- Registration: one entry per public tool in `src/farmbench/tools/registry.ts`; `exportToolSchemas` publishes args/aliases and `availableToolsForState` applies phase/domain gates.
- Execution: `validateToolArgs`/`normalizeToolArgKeys` then `invokeTool` route to the handler; work orders bind machine/operator or queue through `maybeActivateCropWorkOrder`.
- Mutation: handler -> engine settlement in `crop-completion.ts` / `crop-completion-harvest.ts` -> persisted field/inventory/ledger state.
- Night: `market-system.ts#runNight` (storage shrink, grade aging, wet-holding clocks) and `tick.ts#runTick` advance the same persisted state.
- Observation: `observe.ts#buildObservation` and `tools/registry/observability.ts#observabilityToolEntries` publish status, alerts, deadlines and enabling tools.
- Settlement: `market-sale-paths.ts#settledLotPriceCents` reads persisted grade/moisture/quantity; `ledger.ts#postLedgerEntry`, `scoring.ts#scoreFarmRun` and `state/invariants.ts#assertStateInvariants` close the seam.
- Night passes shrink and regrade the lot; a badly held lot settles lower through the canonical price path.

## Findings at this stage

- **F-OAT-01 (High, Current)** — straw lot books other_income at creation, before any straw sale. Evidence: `crop-completion-harvest.ts:283-312` books an inventory debit plus an `other_income` credit when the straw lot is created; `crop-operations.ts#applyFieldOperationCompletion` (`bale_straw`, `:1795`) repeats it. Income is recognised with no signed buyer.
  - Fix: Defer `other_income` until a straw lot is actually sold; keep only an inventory entry at creation and add a double-count guard in `market-sale-paths.ts#settledLotPriceCents`.
  - Positive: Harvest a straw-yielding oat field and assert zero `other_income` until a straw sale settles. Negative: Call harvest/bale twice on the same order and assert no second income credit.

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat needs a 730-day horizon for its `year_offset=1` harvest). Seeds 1-3 are referenced only via the committed baseline artifact and are not proof of entity profitability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime is **not re-probed**.

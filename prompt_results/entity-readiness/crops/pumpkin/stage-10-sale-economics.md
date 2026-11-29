# Stage 10: Sale economics by quality grade — Pumpkins

**Stage verdict: Partially functional**

Evidence classes: **source-verified** = direct read of a current `src/` symbol; **committed-artifact** = dated repository artifact; **runtime-probed** = fixed-seed dispatcher probe (none were run); **historical** = prior-audit claim. All claims below are **source-verified** unless otherwise labelled.

## Evidence matrix

| Claim | Exact source symbol | Class | Result |
|---|---|---|---|
| Contract gate | timing-curves.ts:991-1016,1027-1033; crop-completion-harvest.ts:656-662 | source-verified | priced fallback, not hard gate |

## Complete end-to-end trace

- Registration: one entry per public tool in `src/farmbench/tools/registry.ts`; `exportToolSchemas` publishes args/aliases and `availableToolsForState` applies phase/domain gates.
- Execution: `validateToolArgs`/`normalizeToolArgKeys` then `invokeTool` route to the handler; work orders bind machine/operator or queue through `maybeActivateCropWorkOrder`.
- Mutation: handler -> engine settlement in `crop-completion.ts` / `crop-completion-harvest.ts` -> persisted field/inventory/ledger state.
- Night: `market-system.ts#runNight` (storage shrink, grade aging, wet-holding clocks) and `tick.ts#runTick` advance the same persisted state.
- Observation: `observe.ts#buildObservation` and `tools/registry/observability.ts#observabilityToolEntries` publish status, alerts, deadlines and enabling tools.
- Settlement: `market-sale-paths.ts#settledLotPriceCents` reads persisted grade/moisture/quantity; `ledger.ts#postLedgerEntry`, `scoring.ts#scoreFarmRun` and `state/invariants.ts#assertStateInvariants` close the seam.
- Every sale tool calls `settledLotPriceCents`; a caller-supplied price cannot override the persisted grade and moisture.

## Findings at this stage

- **F-PUMP-02 (High, Current)** — contract gate is priced 0.8x fallback, no no-sale gate. Evidence: `timing-curves.ts#CONTRACT_GATED_CROPS` aliases `CONTRACT_DISCOUNTED_CROPS` (`:991-1016`); the source comment explicitly says 'no hard no-sale gate' (`:984-989`) and `contractSettlementMode:1027-1033` returns `'spot_fallback'`. Pumpkin is a member and is consumed at harvest (`crop-completion-harvest.ts:656-662`). The prompt asserts a signed buyer is a prerequisite.
  - Fix: If a hard prerequisite is intended, add a fail-closed sale gate keyed on signed-buyer state in `market-sale-paths.ts#settledLotPriceCents`; otherwise document priced-fallback semantics.
  - Positive: A contracted pumpkin lot earns the full band. Negative: An uncontracted lot takes the 0.8x fallback and cannot earn the premium.

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat needs a 730-day horizon for its `year_offset=1` harvest). Seeds 1-3 are referenced only via the committed baseline artifact and are not proof of entity profitability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime is **not re-probed**.

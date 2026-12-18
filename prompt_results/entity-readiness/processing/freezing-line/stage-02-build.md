# Stage 2 — Build and capital (`build_processing_line`)

**Verdict: Fully functional.** All claims source-verified; runtime behavior not re-probed.

## Evidence matrix

| Gate | Status | Evidence / exact symbol |
|---|---|---|
| Exposed | Pass | `tools/registry/value-added-processing.ts#valueAddedToolEntries` `build_processing_line`, order 144.2, `field_work`, `M/A/E`. |
| Reachable | Pass | Handler reads `kind`/`lineKind` via `stringArgAny`; `isProcessingLineId('freezing')` is true. Opening cash 10,000,000¢ (`engine/scenario.ts#STARTING_CASH_CENTS` = 10_000_000) exceeds 5,600,000¢, so a default-opening agent can afford the build. |
| Executed | Pass | `invoke` calls `buildProcessingLine(state, kind, state.clock)` and returns the replacement state on success (`tools/registry/value-added-processing.ts:95-105`). |
| Effective — capital charged from state | Pass | `buildProcessingLine` posts `debit equipment / credit cash` for `profile.capitalCents` and sets `finance.cashCents = accountBalanceCents(ledger, 'cash')` (`value-added-processing.ts:759-793`). |
| NAV-bearing structure | Pass | Appends `StructureState{ id, name, capacity:300, capacityUnit:'kg/day', condition:100, resaleValueCents:5_600_000 }` (`:776-783`). |
| Idempotence guard ahead of posting | Pass | `lines.some(line => line.kind === kind)` returns `ALREADY_INSTALLED` **before** the ledger write (`:749-751`); six-line cap and cash check follow (`:752-757`). |
| Failed build posts nothing | Pass | All refusal branches return `{ ok:false, code, state unchanged }`; the tool handler returns the original `state` on failure. |
| Settled/durable | Pass | Line ID is deterministic from year/day/count; `assertValueAddedState` rejects duplicate/blank line ids. |
| Repeatable | Pass | `decommissionProcessingLine` is the supported release while the structure row persists as the single `sell_structure` salvage path (`:836-883`). |

## Complete trace

- **Public tool/action and schema**: `build_processing_line`, argument `kind` (alias `lineKind`); fallback keys via `TOOL_ARG_KEYS_BY_NAME`/`COMMON_TOOL_ARG_KEYS`.
- **Registration/availability**: one entry, `field_work`, `M/A/E`, agent-admitted, no hidden prerequisite.
- **Handler**: `tools/registry/value-added-processing.ts:95-105`.
- **Engine mutation**: `buildProcessingLine` (`value-added-processing.ts:739-813`) — ledger pair, structure append, line append, cash recompute.
- **Scheduler/Night caller**: none for the build itself; the structure is subsequently subject to `structuresWearNight` (monthly condition write-down) via the finance Night composer.
- **Persisted state/invariants**: `extendedSystems.valueAdded.lines[]`, `structures[]`, `ledger`, `finance.cashCents`; `assertValueAddedState` guards caps and ids.
- **Observation/alert**: `get_value_added_status` lists owned lines with `resaleValueCents` and `resaleSettlement`.
- **Ledger/NAV settlement**: equipment debit is a capital asset recorded once in structures NAV; cash credit reduces the cash NAV bucket by the same amount (balanced).
- **Evidence class**: source-verified.

No open finding at this stage. **Resolved since prior audit** (CF1): repeat build now returns `ALREADY_INSTALLED` before any posting — verified at `:749-751`.

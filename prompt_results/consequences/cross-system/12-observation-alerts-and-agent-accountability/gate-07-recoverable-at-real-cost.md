# Gate 7 — Recoverable at real cost

**Verdict: Pass (source-verified).** The advertised enabling action is callable with its schema, charged once, and a domain refusal surfaces as a retryable `rejected` envelope rather than aborting the attempt.

## Trace tuple

| Field | Evidence |
|---|---|
| Public tool/action and schema | The `enablingTool` name (e.g. `manage_livestock`, `schedule_delivery`, `sell_spot`, `contain_spill`, `get_food_safety_status`) with the schema from `exportToolSchemas`; `validateToolArgs` validates the args |
| Registration/availability predicate | Dispatcher re-checks `findTool` + `isAgentAdmitted`, `isToolAvailableInPhase`, `hasDomain(prerequisite)`, `availableToolsForSession` |
| Handler | `tools/registry*.ts` handler receives a cloned arg record (`normalizeToolArgKeys` mirrors snake_case to camelCase without deleting the original) |
| Engine mutation | Handler returns `{state, code, data}`; `invokeToolCore` commits `session.run = nextRun` and runs `assertStateInvariants` + `assertNoCatalogReferences` |
| Scheduler/Night caller | Handler-created work orders settled by the scheduler/Night tick; direct-charge actions debit immediately |
| Persisted state | Post-recovery state on the same `FarmState` |
| Observation/alert | The alert disappears on the next `buildObservation` once its source state clears; `invokeToolInternal` reports `cashBeforeCents`/`cashAfterCents` on failure receipts |
| Recovery action | The tool call itself; optional `dry_run` supported only where `toolAcceptsDryRun` |
| Buyer/disposal gate | Recovery state is read by the sale gate on the next action |
| Ledger/NAV settlement | `postLedgerEntry` inside the handler; `computeNav` reconciles; `invokeTool` caches the successful envelope by idempotency key so a replay does not re-post |
| Exact source symbol | `runner/tool-validation.ts#validateToolArgs`, `tools/registry-types.ts#normalizeToolArgKeys`, `runner/dispatcher.ts#invokeTool`, `runner/dispatcher.ts#invokeToolCore` |
| Evidence class | source-verified |

## Supporting checks

- **Idempotent charge:** `invokeTool` computes `idempotencyKey(session, name, args, callId)`; `invokeToolDispatch` returns the cached envelope when the key exists, and a `callId` reused with different args returns `VALIDATION_ERROR` + `CALL_ID_CONFLICT` without running. `invokeBatch` only stores successful envelopes in `session.idempotency`.
- **Retryable refusal:** `classifyToolError` maps typed `FarmBenchError` codes to `harness:false`; `toolStatusForCode` returns `rejected` for `DOMAIN_REJECTION_CODES`, boundary codes and `VALIDATION_ERROR`/`NOT_FOUND`. `failureCounts` locks only after three identical failing calls (`LIMIT_REACHED`).
- **Arg aliases:** `normalizeToolArgKeys` also normalizes legacy `lot_id`→`inventoryLotId` and `quantity`→`quantityL`/`quantityKg`, so the advertised snake_case schema matches legacy spellings.

## Gaps logged

- None blocking. `validateRegisteredToolReferenceStrict` is unwired (F-03), but the runtime reference resolution used to build the hint still fails closed after registry install.

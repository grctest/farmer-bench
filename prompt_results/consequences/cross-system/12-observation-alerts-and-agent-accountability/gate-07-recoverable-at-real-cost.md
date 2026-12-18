# Gate 7 - Recoverable at real cost

**Verdict: PASS WITH CAVEATS**

The advertised enabling action is callable through the dispatcher with its schema, is bounded by round/args limits, and is charged once by idempotency keys and ledger once keys. The frost-gate parity assertion that is supposed to protect one recovery path is a tautology (OBS-02), and strict tool-reference validation is uncalled (OBS-03).

## Chain under test

Machine-breakdown recovery: a paused operator order -> alert naming `repair_machine` and `activate_work_order` -> dispatcher call -> repair cost and condition gain -> scheduler resume. The frost path (`frostHarvestGateForField`) is the second chain because the audit prompt names `assertFrostHarvestGateParity` as a hardened gate.

## Trace tuple

| Element | Value | Evidence class |
|---|---|---|
| Public tool/action and schema | `repair_machine`, `activate_work_order`, `resume_work_order`; closed schemas from `exportToolSchemas`; `dry_run` only for the eleven `DRY_RUN_DOMAINS` | source-verified (registry export, `tool-validation.ts:259-273`); committed-artifact (`lat.md/tool-domains.md#Dry run`) |
| Registration/availability predicate | Phase `M/A/E` for the repair/activation entries; machine prerequisite | committed-artifact; `availableToolsForState` source-verified |
| Handler | `src/farmbench/tools/registry/machinery.ts` / `machinery-repair.ts` entries and `registry-work-order-activation.ts#activateOperationWorkOrder` | committed-artifact (`lat.md/tool-catalog.md`); activation parity documented in `lat.md/scheduler.md` |
| Engine mutation | `src/farmbench/engine/machinery.ts#repairMachine` returns units to service; `#machineRepairQuote` prices parts+labour; paused order ids persist as `repairResumeWorkOrderIds` | committed-artifact (`lat.md/machinery-labor.md#Machinery wear`) |
| Scheduler/Night caller | `src/farmbench/engine/machinery-system.ts#createMachinerySystem` resumes exactly the persisted record | committed-artifact |
| Persisted state | Machine condition/hours, `outOfService`/`readyTick`, repair record, work-order status |
| Observation/alert | A `paused_operator` order with reason `machine breakdown` surfaces an alert naming both `repair_machine` and `activate_work_order` (`src/farmbench/engine/observe-views.ts:4960-4979`) | source-verified |
| Recovery action | Dispatcher validates args (`validateToolArgs`), rejects `dry_run` on unsupported tools, locks after three identical failures, keeps domain refusals as `rejected` | source-verified (`dispatcher.ts:1328-1381,1555-1588`; `tool-validation.ts`; `tool-codes.ts:434-451` mapping in `registry-types.ts`) |
| Buyer/disposal gate | A repaired machine is still subject to capability/lease/condition gates (`machineCapabilityVerdict`) | committed-artifact (`lat.md/scheduler.md`) |
| Ledger/NAV settlement | Repair posts parts (inventory credit) + labour (cash), once keyed (`postOnceKeyedLedgerEntry`/`hasLedgerOnceKey` documented) | committed-artifact (`lat.md/machinery-labor.md#Fuel and logistics`) |
| Exact source symbols | `repairMachine`, `machineRepairQuote`, `pausedWorkOrderIdsForMachine`, `activateOperationWorkOrder`, `machineCapabilityVerdict`, `frostHarvestGateForField`, `assertFrostHarvestGateParity`, `frostHarvestGate` | source-verified for frost; committed-artifact for repair internals |
| Evidence class | source-verified for dispatch guards and frost parity; committed-artifact for repair/scheduler internals | - |

## Proof

- Idempotency: `idempotencyKey` hashes tool name, stripped args, phase, day and year, scoped by `callId` or `roundsUsed` (`dispatcher.ts:921-940`); a cached envelope is returned without re-running the handler (`dispatcher.ts:1039-1043`), so a retried identical call cannot double-charge.
- Refusals stay retryable: `classifyToolError` maps agent input to `VALIDATION_ERROR`, typed domain errors to their registered code and only true faults to `HARNESS_ERROR` (`tool-codes.ts:1017-1030`); `toolStatusForCode` maps every known non-harness code to `rejected` (`registry-types.ts:434-452`).
- Dry-run is a real preview on cloned state (`lat.md/tool-domains.md#Dry run`), so an agent can validate before paying.
- Frost parity: `frostHarvestGateForField` computes `candidate = frostHarvestGate(input)` and then calls `assertFrostHarvestGateParity(candidate, input)`, which recomputes `canonical = frostHarvestGate(input)` from the same input (`water-operations.ts:811-850`; `weather.ts:1528-1556`). Because `frostHarvestGate` is pure and deterministic, the two values are identical by construction and the assertion can never throw.

## Gaps

- **OBS-02 (Medium)** - the frost-gate parity check is self-comparison, so it proves nothing about another path's threshold. The `lat.md/weather.md` claim that it "recomputes the canonical verdict and throws when the candidate gate differs" is not what the source does.
- **OBS-03 (Low)** - the strict reference validator is not called; recovery hints rely on the non-strict check after registry install.

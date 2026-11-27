# Stage 2 — Acquisition (solo)

**Stage verdict:** Partially functional.

**Scope:** `order_input`, `buy_machine`/`lease_machine`, `hire_contractor`/`get_contractor_market` boundary, delivery, machine condition/fuel, cash and owner installation/operating hours.

## Evidence chain

| Link | Current symbol / entry | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/registry/inputs.ts#inputsToolEntries`, `src/farmbench/tools/registry/machinery.ts`, `src/farmbench/tools/registry/labor.ts:79` | source-verified | Input/machine/contractor tools registered. |
| Provider schema / aliases | `src/farmbench/tools/registry.ts:504-506` | source-verified | `hire_contractor` gated by `externalLaborAllowed`. |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool` | source-verified | Cash gate. |
| Handler | `src/farmbench/tools/registry/inputs.ts:494-560` | source-verified | Lot creation/value decrement. |
| Engine mutation | `src/farmbench/engine/equipment-acquisition.ts`, `src/farmbench/engine/machinery.ts` | source-verified | Machine condition/fuel persisted. |
| Scheduler / Night caller | `src/farmbench/engine/labor-system.ts#runNightDomainPasses` | source-verified | Delivery/upkeep passes. |
| Persisted state / invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | source-verified | Machine/inventory bounds. |
| Observation | `src/farmbench/engine/observe.ts#buildObservation` | source-verified | `pendingInputs`. |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#scoreFarmRun` | source-verified | Capital in NAV buckets. |

## Positive path

Inputs and machines are bought/leased through public tools with catalog-derived prices; `hire_contractor` is hidden when `runConfig.allowExternalLabor` is false, so a strict solo run can avoid it.

## Negative / guard path

Some exposed contractor paths remain source-verified only and are out of persona; custom-work income is now engine-computed with caps (`src/farmbench/tools/registry/finance.ts:1774-1997`), so the prior caller-priced ancillary concern is closed in current source.

## Findings

- None stage-unique source-verified; see [findings-and-fixes.md](findings-and-fixes.md).

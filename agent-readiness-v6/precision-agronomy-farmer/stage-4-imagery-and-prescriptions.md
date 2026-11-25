# Stage 4 — Imagery and prescriptions (precision agronomy)

**Stage verdict:** Partially functional.

**Scope:** `order_imagery`, `get_imagery_status`, `apply_imagery_prescription`, `set_variable_irrigation`, `schedule_irrigation`, `schedule_fertigation`; fresh reading changes per-zone rates, `NO_MANAGEMENT_ZONES` names `soil_test` with `samplingMode:precision_grid`, and irrigation/fertilizer work orders require activation.

## Evidence chain

| Link | Current symbol / entry | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/registry/imagery.ts` (35–89), `src/farmbench/tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries` | source-verified | Imagery/VRI tools registered. |
| Provider schema / aliases | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` | source-verified | Generated. |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool` | source-verified | Phase gate. |
| Handler | `src/farmbench/tools/registry/imagery.ts:63-69` | source-verified | Drops failure payload on rejection. |
| Engine mutation | `src/farmbench/engine/imagery.ts#orderImagery` (140), `#applyImageryPrescription` (253), `#imageryAlerts` (356), `src/farmbench/engine/variable-irrigation.ts#setVariableIrrigation` (137), `#settleVariableIrrigation` (99) | source-verified | Per-zone settlement live. |
| Scheduler / Night caller | `src/farmbench/engine/labor-system.ts#runNightDomainPasses`, `src/farmbench/engine/scheduler/index.ts#runScheduler` | source-verified | Irrigation work orders settle. |
| Persisted state / invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | source-verified | Zone rates bounded. |
| Observation | `src/farmbench/engine/imagery.ts#imageryAlerts` (356) | source-verified | Freshness notices. |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry` | source-verified | Imagery/irrigation postings. |

## Positive path

A fresh imagery reading is turned into per-zone irrigation multipliers by `applyImageryPrescription`, and `settleVariableIrrigation` is called from irrigation completion; VRI and work orders require activation.

## Negative / guard path

When the engine rejects with `NO_MANAGEMENT_ZONES` and an enabling payload, the registry handler returns only `{ orderId }` (`imagery.ts:66-68`), so the agent does not receive the named `soil_test` / `precision_grid` remedy.

## Findings

- PRC-01 (Medium): imagery rejection payload dropped — [findings-and-fixes.md](findings-and-fixes.md).

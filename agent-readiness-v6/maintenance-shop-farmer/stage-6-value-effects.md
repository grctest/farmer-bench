# Stage 6 — Value effects

## Stage verdict

Partially functional. Stable value and quote helpers are wired into sale quotes and NAV; upkeep debt is hidden in standard runs and event damage leaves resale stale (source-verified; runtime not re-probed).

## Scope

Compare `fullConditionValueCents`, `withRecomputedResale`, `repairQuoteCents`, `dealerRepairQuoteCents` and `machineSaleQuoteCents`; verify stable basis, condition applied once, shop-versus-dealer economics and no NAV compounding from repeated low-condition repairs.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | `machineryToolEntries`, `repairToolEntries`, `financeToolEntries` (`get_upkeep` :518). | source-verified |
| Provider schema / fallback / aliases | `machineId`, `vendor` keys. | source-verified |
| Dispatcher validation | `validateToolArgs` → `invokeTool`. | source-verified |
| Handler | Sale-quote and upkeep invokes. | source-verified |
| Engine mutation | `src/farmbench/engine/machinery.ts#fullConditionValueCents`, `#withRecomputedResale`, `#repairQuoteCents`, `#dealerRepairQuoteCents`, `#machineSaleQuoteCents`; `src/farmbench/engine/machinery-system.ts#machineryLedgerDebtPoints` (:949, realism-only at :950). | source-verified |
| Scheduler / Night caller | Night resale recompute on service completion. | source-verified |
| Persisted state / invariants | Machine resale/condition; `assertStateInvariants`. | source-verified |
| Observation | `get_upkeep` hides debt ledger unless `realism_v1` (`finance.ts:540`). | source-verified |
| Ledger / NAV / scoring | `scoreFarmRun` reads raw `resaleValueCents` (:458). | source-verified |

## Positive path

A shop repair at a stable full-condition basis raises `resaleValueCents` once, and `machineSaleQuoteCents` reflects it without NAV compounding.

## Negative / guard path

Repeated low-condition repairs do not mint NAV; in standard runs the upkeep debt ledger is hidden (MSH-06), and event damage leaves resale stale (MSH-12).

## Citations

`src/farmbench/engine/machinery.ts#fullConditionValueCents`, `#withRecomputedResale`, `#repairQuoteCents`, `#dealerRepairQuoteCents`, `#machineSaleQuoteCents`; `src/farmbench/engine/machinery-system.ts#machineryLedgerDebtPoints` (:949-950); `src/farmbench/tools/registry/finance.ts:518-540`; `src/farmbench/engine/scoring.ts:458`.

## Stage findings

- **MSH-06 — Medium — still-open:** upkeep debt hidden in standard runs; see findings-and-fixes.md.
- **MSH-12 — Low — still-open:** event-damage resale staleness; see findings-and-fixes.md.

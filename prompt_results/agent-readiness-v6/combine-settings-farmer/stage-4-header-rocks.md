# Stage 4 — Header and rocks

**Stage verdict:** Partially functional · **Technical:** Partially functional · **Economic:** Not verifiable (source-only; no persona season run).

**Evidence labels:** source-verified (current tree) · committed-artifact (repo docs/reference) · historical (prior audit, leads only). No runtime-probed claims.

**Audit frame:** seed: not probed (source-only) · rulesetId: standard (default per root README) · opening scenario id: not probed · horizon: 365 days.

## Scope

configure_machine (M/A/E) or harvest order headerId: catalog crop scope, power/capability, switch time, mismatch refusal vs priced mismatch, rock-trap state, stone load, damage ledger, downtime and later machine availability.

## Evidence chain

| Link | Current source | What it establishes | Label |
|---|---|---|---|
| Registry entry + phase | `src/farmbench/tools/registry/machinery-configure.ts#configureMachineToolEntry; src/farmbench/tools/registry-work-order-harvest.ts#createHarvestWorkOrder` | configure entry and headerId argument registered | source-verified |
| Provider schema / fallback / aliases | `src/farmbench/tools/input-schema-fallbacks.json#configure_machine / #harvest_field` | headerId/attachmentId/cropId keys admitted | source-verified |
| Dispatcher validation | `src/farmbench/runner/tool-validation.ts#validateToolArgs` | generated validation | source-verified |
| Handler | `src/farmbench/tools/registry-work-order-activation.ts#activateOperationWorkOrder` | hard IMPLEMENT_INCOMPATIBLE rejection with priced mismatch data | source-verified |
| Engine mutation | `src/farmbench/engine/harvest.ts#headerMismatchOutcome / #rockIngestionOutcome` | mismatch and rock outcome math | source-verified |
| Scheduler / Night caller | `src/farmbench/engine/crop-completion.ts#applyHarvestDowntime` | rock downtime sets readyTick | source-verified |
| Persisted state / invariants | `src/farmbench/engine/machinery.ts#applyMachineWear / #machineGrounded` | damage and availability persisted | source-verified |
| Observation | `src/farmbench/engine/observe.ts#buildObservation` | recovery alerts for breakdown/paused orders | source-verified |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry` | repair cost after rock damage posts once | source-verified |

## Positive path

A catalog-compatible header activates; an untrapped rock ingestion with stone load applies downtime and later repair, with cost and availability effects.

## Negative / guard path

An incompatible header is always refused at activation, so headerMismatchOutcome is advisory data rather than live loss (V32-02); no priced mismatch reaches cash.

## Exact citations

- `src/farmbench/engine/harvest.ts#headerMismatchOutcome`
- `src/farmbench/tools/registry-work-order-activation.ts#activateOperationWorkOrder`
- `src/farmbench/engine/harvest.ts#rockIngestionOutcome`
- `src/farmbench/engine/harvest.ts#applyHarvestDowntime`

## Stage findings

| ID | Severity | Finding |
|---|---|---|
| V32-02 | Medium | priced mismatch unreachable. |

# Gate 07 — Recoverable at real cost

Treatment, cleanup, repair, drying or disposal is reachable, priced once and bounded; history is retained.

## Trace tuple

- **Public tool/action and schema**: `husbandry_task` (vet care), `manage_storage` (drying), `dispose_contaminated_eggs`, `process_livestock`/`cull_livestock`, `donate` (unsellable-but-sound), cleanup tools.
- **Registration / availability**: [[src/farmbench/tools/registry.ts#TOOL_REGISTRY]], [[src/farmbench/tools/registry.ts#availableToolsForState]].
- **Handler / engine mutation**: [[src/farmbench/engine/livestock-health.ts#recordTreatment]] appends a `TreatmentRecord` with withdrawal window; [[src/farmbench/engine/drying.ts#dryGrainLot]] writes `heatDamageApplied` and reduced moisture; egg disposal posts a keyed ledger loss (`contaminated-egg-disposal:<lotId>`).
- **Scheduler/Night caller**: treatment metabolism and withdrawal decay in the `livestock` slot.
- **Persisted state**: `HerdState.treatments`, `InventoryLotState.heatDamageApplied`/`moisturePct`/`grade`, herd health, disposal removing the lot.
- **Observation/alert**: withdrawal/hold notices with enabling tools.
- **Recovery action**: the tool above.
- **Buyer/disposal gate**: [[src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate]] withdrawal block; [[src/farmbench/engine/food-safety.ts#lotConsumptionBlock]] hold/residue.
- **Ledger/NAV settlement**: [[src/farmbench/engine/ledger.ts#postLedgerEntry]] once-keyed postings; [[src/farmbench/engine/scoring.ts#computeNav]].
- **Exact source symbols**: [[src/farmbench/engine/livestock-health.ts#recordTreatment]], [[src/farmbench/engine/drying.ts#dryGrainLot]], [[src/farmbench/engine/care.ts#careTaskClaimedThisTick]], [[src/farmbench/engine/care.ts#careTaskClaimedThisDay]].
- **Evidence class**: source-verified.

## Assessment

Recovery costs real money and does not erase history:

- Treatment records persist and continue to gate sale through the withdrawal window even after health recovers; a positive antibiotic screen is cleared only by a recorded negative/compliant screen, never by a caller argument (`HerdState.antibioticScreenPositive` doc contract, `herd-state.ts:190-197`; writer `registry-livestock.ts:3077-3080`; readers `registry-livestock-sales.ts:513,718,985,1210`).
- Drying is idempotent by `heatDamageApplied`: a repeated drying call cannot haircut the same lot twice (`drying.ts:881` reads the prior stamp; `storage-state.ts:142-152` documents owner/sync).
- Duplicate care claims are guarded ([[src/farmbench/engine/care.ts#careTaskClaimedThisTick]], [[src/farmbench/engine/care.ts#careTaskClaimedThisDay]]), with the bounded-ring caveat F2.
- Egg disposal posts one keyed ledger loss and removes the lot.

**Result: PASS with Medium caveat F2 (care-ring exactly-once).**

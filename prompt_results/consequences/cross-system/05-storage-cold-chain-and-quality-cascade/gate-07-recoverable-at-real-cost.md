# Gate 07 — Recoverable at real cost

Drying, aeration, cooling, cleanout and disposal are priced once and bounded; history remains.

## Trace tuple

- **Public tool/action and schema**: `manage_storage` (dry/aerate), `configure_root_store`, flower cooler repair, `process_livestock`, `collect_waste`, `dispose_contaminated_eggs`.
- **Registration / availability predicate**: [[src/farmbench/tools/registry.ts#TOOL_REGISTRY]].
- **Handler**: storage/processing handlers.
- **Engine mutation**: moisture down, `heatDamageApplied` stamp, equilibrium target, lot removal, disposal duty.
- **Scheduler/Night caller**: Night reads the stamps.
- **Persisted state**: `moisturePct`, `heatDamageApplied`, `aerationEquilibriumTargetPct`, `lotHoldUntilTick`, waste state.
- **Observation/alert**: recovery notice.
- **Recovery action**: the tool.
- **Buyer/disposal gate**: n/a.
- **Ledger/NAV settlement**: [[src/farmbench/engine/ledger.ts#postLedgerEntry]]; keyed egg-disposal memo `contaminated-egg-disposal:<lotId>`.
- **Exact source symbols**: [[src/farmbench/engine/drying.ts#dryGrainLot]], [[src/farmbench/engine/drying.ts#aerateGrainLot]], [[src/farmbench/engine/drying.ts#clearWetClockIfDry]].
- **Evidence class**: source-verified.

## Assessment

- Drying charges a rate and stamps `heatDamageApplied` with the pre-dry moisture/share, so a retry cannot double-haircut.
- Aeration persists the equilibrium target the risk curve reads, so its gain is recorded, not free.
- Cleaning/regrading and disposal are paid actions; disposal removes the lot and posts a keyed loss once.
- History (grade, heat stamp, residue result) remains after recovery; the dry path only clears the wet clock once the lot is actually dry.

**Result: PASS.**

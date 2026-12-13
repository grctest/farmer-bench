# Gate 05 — Persistent

Grade, hold, residue, wet clock and shrink survive their documented boundaries.

## Trace tuple

- **Public tool/action and schema**: `end_phase`, rollover, lot split.
- **Registration / availability predicate**: [[src/farmbench/tools/registry.ts#TOOL_REGISTRY]].
- **Handler**: [[src/farmbench/engine/facade.ts#endPhase]].
- **Engine mutation**: clock advance.
- **Scheduler/Night caller**: `clock`.
- **Persisted state**: `wetHoldingHours`, `heatDamageApplied`, `lotHoldUntilTick`, `residueTestResult`, `storageQuality.*` with `storedYearIndex`/`storedDay`, `lastFlowerDecayOrdinal`, `donRiskPct`, `expiryDay`.
- **Observation/alert**: cross-year deadlines.
- **Recovery action**: n/a.
- **Buyer/disposal gate**: n/a.
- **Ledger/NAV settlement**: [[src/farmbench/engine/scoring.ts#computeNav]].
- **Exact source symbols**: [[src/farmbench/engine/state/storage-state.ts#InventoryLotState]], [[src/farmbench/engine/state/storage-state.ts#InventoryStorageQualityState]].
- **Evidence class**: source-verified.

## Assessment

Lot damage fields are persisted objects/scalars with absolute day/year stamps or monotone ordinals. `lastFlowerDecayOrdinal` prevents a repeated Night from decaying the same bunch twice. Splits copy the quality/heat/hold fields (`crop-haul.ts:608-661`). Holds are tick ordinals, so they survive rollover. `expiryDay`/`productExpiryDay` are persisted deadlines.

No silent reset was found. No replay was executed.

**Result: PASS.**

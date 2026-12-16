# Gate 5 - Persistent

Prompt `02-feedlot-cattle` | Evidence: **source-verified**; no runtime probe authorized.

Trace tuple:

- **Surviving state**: health, weight, condition, disease severity/prevalence, quarantine,
  withdrawal, pen bedding stamps, manure load, treatment records, carcass lot provenance and
  removal history on `HerdState` and inventory lots.
- **Carrier**: `src/farmbench/engine/state/herd-state.ts#HerdState`; `InventoryLotState` for lots.
- **Movement**: `src/farmbench/engine/livestock-movements.ts#migrateHerdHealthStamps` preserves
  quarantine/withdrawal across a herd replacement; material-vector markers expire after
  `#MATERIAL_VECTOR_MARKER_FRESH_DAYS` (14) rather than clearing instantly.
- **Observation**: status and sale gate read the same fields.
- **Recovery**: paid only.
- **Gap**: a new batch cannot inherit a clean slate while the old batch's disposal liability is
  unposted because the disposal clock is per herd/movement and the liability posts to the ledger;
  but the disposed movement keys are capped at `MAX_DISPOSAL_SETTLEMENT_KEYS` (512), so a very
  long run could evict old keys (theoretical, bounded).

Result: **PASS**.

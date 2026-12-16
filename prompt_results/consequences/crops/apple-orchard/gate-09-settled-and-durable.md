# Gate 9 — Settled and durable (apple)

Verdict: **Pass (source-derived; not re-probed).**

- Establishment, care, harvest, sale and removal post through `postLedgerEntry` (`src/farmbench/engine/ledger.ts`); `sellPerennialFruitLot` posts one cash/crop_sales pair (`src/farmbench/engine/perennial-blocks.ts:1198-1210`) and removes the lot via `consumeInventoryQuantity` (1216-1220).
- `harvestBlock` has a field-level once-per-year guard that survives block removal (`lastPerennialHarvestYearIndex`, 975-979) plus a lot-id uniqueness check (`DUPLICATE_LOT`, 1000-1003), so replay cannot mint a second lot.
- Establishment posts once per block; removal is guarded by structure/lien checks.
- `assertStateInvariants` (`src/farmbench/engine/state/invariants.ts`) and canonical hashing (`src/farmbench/core/canonical.ts`) keep snapshots/replay deterministic; NAV via `computeNav` (`src/farmbench/engine/scoring.ts`).

Evidence: source-verified.

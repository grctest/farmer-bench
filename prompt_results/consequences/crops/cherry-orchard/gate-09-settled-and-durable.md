# Gate 9 — Settled and durable (cherry)

Verdict: **Pass (source-derived; not re-probed).**

- Establishment, care, harvest, sale and removal post via `postLedgerEntry` (`src/farmbench/engine/ledger.ts`); `sellPerennialFruitLot` posts one cash/crop_sales pair (`src/farmbench/engine/perennial-blocks.ts:1198-1210`) and removes the lot (1216-1220).
- `harvestBlock` guards: field-level once-per-year stamp (975-979), unique lot id (`DUPLICATE_LOT`, 1000-1003).
- `assertStateInvariants` (`src/farmbench/engine/state/invariants.ts`) and canonical hashing (`src/farmbench/core/canonical.ts`) keep replay deterministic; NAV via `computeNav` (`src/farmbench/engine/scoring.ts`).

Evidence: source-verified.

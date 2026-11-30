# Stage 5 — Haul and compost — manure and nutrient-plan farmer

**Stage verdict: Fully functional by source.** Evidence: **source-verified**; runtime **not re-probed**.

## Evidence matrix

| Gate | Status | Evidence | Label |
|---|---|---|---|
| Exposed | Functional | `tools/registry/manure-storage.ts#manureStorageToolEntries` (`haul`/`sell`, `pile`, `turn`, `apply`) | source-verified |
| Reachable | Functional | M/A/E, facility inventory | source-verified |
| Executed | Functional | `haulManure`, `buildCompostPile`, `turnCompost` | source-verified |
| Effective | Functional | freight-derived export economics; feedstock drawdown; `applyFinishedCompost` → `engine/soil-amendments.ts#applySoilAmendment` | source-verified |
| Observable and recoverable | Functional | `manureAlerts`, cured-state in status | source-verified |
| Settled and durable | Functional | ledger posting; persisted soil amendment | source-verified |
| Repeatable and economical | Not verifiable | no fixed-seed 365-day run | not re-probed |

## Complete trace

Compost reaches persisted soil through the single soil-amendment writer (MF-07 resolved). `sell_bulk_lot` is not substituted for facility inventory without proving the lot exists. No stage-5 finding is open.

No findings raised in this stage. See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional — no still-open finding in `findings-and-fixes.md` maps to this stage. Current relevant symbols: `src/farmbench/engine/manure-management.ts#mmpCadenceStatus`, `src/farmbench/engine/manure-management.ts#MmpCadenceStatus`. Historical stage analysis above is retained; no runtime probe was run.

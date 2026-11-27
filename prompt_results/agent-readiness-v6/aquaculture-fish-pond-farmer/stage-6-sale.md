# Stage 6 — Sale

Stage verdict: Partially functional — lien guard, integer pounds, health-derived value, and one-time cash are wired, but the caller's `lotId` is used only for the lien check, not for lot consumption.

## Scope

`sell_fish`; lien guard, integer pounds, exact lot consumption, health-derived grade/value, cash/ledger synchronization, and whether the requested `lotId` is honored.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | `src/farmbench/tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries` (`sell_fish`, phase `M/A/E`, domain markets) | source-verified |
| Provider schema / fallback / aliases | `lotId`/`lot_id`, `quantityLb` aliases via `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME` | source-verified |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeToolCore`; `src/farmbench/runner/tool-validation.ts#validateToolArgs` | source-verified |
| Handler | `sell_fish` passes requested lot id to `lienSaleGuard` only, then calls `sellFish(state, quantityLb, clock)` | source-verified |
| Engine mutation | `src/farmbench/engine/animal-enterprises.ts#sellFish` consumes fish lots FIFO, prorates `valueCents` per lb, posts cash/other_income via `src/farmbench/engine/ledger.ts#postLedgerEntry` | source-verified |
| Scheduler / Night caller | sale is synchronous | source-verified |
| Persisted state / invariants | integer quantity guard; `src/farmbench/engine/state/invariants-extra.ts#assertExpansionState` | source-verified |
| Observation | `get_fish_pond_status`, sale response `revenueCents` | source-verified |
| Ledger / NAV / scoring | cash from ledger `accountBalanceCents`; `src/farmbench/engine/scoring.ts#computeDetailedNav` | source-verified |

## Positive path

`sellFish` requires a safe-integer positive quantity, checks total available fish inventory, consumes lots with per-lb value derived from the graded lot, and posts cash/other_income once.

## Negative / guard path

`INVALID_QUANTITY`, `INSUFFICIENT_INVENTORY`, and `SALE_REQUIRES_LIEN_RELEASE` reject before mutation. A requested `lotId` that is valid but not the oldest fish lot is still ignored during consumption, so the caller cannot target a specific graded lot. No catalog-backed price is read; `FISH_CENTS_PER_LB = 180` is an engine constant used by harvest (`fishGrade` multiplier) and status.

## Source citations

- `src/farmbench/engine/animal-enterprises.ts#sellFish`, `#FISH_CENTS_PER_LB`, `#fishGrade`
- `src/farmbench/tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries`
- `src/farmbench/engine/lender.ts#lienSaleGuard`

## Findings

- **F14-04 (Medium)** — `sell_fish` ignores the requested `lotId` for actual lot consumption.
- **F14-05 (Low)** — fish sale price is an engine constant, not catalog-backed provisional data. See findings-and-fixes.md.

# Stage 2 — Balancing (mineral farmer)

**Stage verdict: Fully functional.** `manage_livestock action=minerals` with aliases debits inventory, accepts published products, applies `clearDeficiencies` behaviour and changes health via Night reserve consumption.

## Evidence matrix

| Claim | Source symbol / file | Evidence class | Status |
|---|---|---|---|
| Mineral action aliases and handler reads | `manageLivestock:161`, `manageLivestockFollowups:76` (`registry-livestock-followups.ts`) | source-verified | pass |
| Dose / inventory debit / clear flags / health | `mineralBalancingDose:260`, `supplementMinerals:184`, `applyMineralTick:109` (`livestock-nutrition.ts`) | source-verified | pass |
| Positive integer quantity and lot validation | handler validation with `quantityKg`, `inventoryLotId` | source-verified | pass |

## Complete trace

- **Public tools / exact schema:** `manage_livestock action=minerals` (aliases `mineral`, `mineral_supplement`, `supplement_minerals`) with `inventoryLotId`, positive `quantityKg`, product `mineral-mix`/`sheep-mineral`.
- **Registration / availability predicate:** `livestockToolEntries:81`; `availableToolsForState:715`; inventory/cash gate.
- **Handler → engine:** `mineralBalancingDose:260`, `supplementMinerals:184` → inventory debit and health.
- **Scheduler / Night caller:** `applyMineralTick:109` in `advanceHerdForTick`.
- **Persisted state / invariants:** mineral inventory/flags; `assertLivestock`.
- **Observation / alert:** mineral status readout.
- **Ledger / NAV:** purchase/debit posting; `postLedgerEntry:141`.
- **Repeatability:** second dosing cycle.

No open finding at this stage.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. **Fully functional by source** — no still-open finding in `findings-and-fixes.md` maps to this stage. Implementation context: New/relevant symbols: `src/farmbench/engine/livestock-welfare.ts#WELFARE_MINIMUM_STANDARD`, `src/farmbench/engine/livestock-nutrition.ts#assessCopperRisk`.
Changed files: `src/farmbench/engine/livestock-nutrition.ts`, `src/farmbench/engine/livestock-welfare.ts`, `src/farmbench/engine/livestock-constants.ts`, `src/farmbench/tools/livestock/registry-livestock.ts`. Historical stage analysis above is retained; no runtime probe was run.

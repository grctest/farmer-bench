# Stage 6 — Settlement

Loss-adjusted yield, grade, cracked-grain report, lot quantity/value,
fuel/wear/repair ledger, and NAV.

## Evidence matrix

| Gate | Result | Evidence class | Symbol / file:line |
| --- | --- | --- | --- |
| Exposed | Pass | source-verified | settlement runs inside completion, no separate tool needed |
| Reachable | Pass | source-verified | any activated harvest order settles |
| Executed | Pass | source-verified | `applyCropWorkOrderCompletion` `src/farmbench/engine/crop-completion.ts` → harvest branch |
| Effective | Pass | source-verified | quantity factor from rotor loss + dockage folded into lot `src/farmbench/engine/crop-completion-harvest.ts:1312-1324,1349` |
| Observable | Pass | source-verified | `CropHarvestReport` rotor/cracked/dockage `src/farmbench/engine/harvest.ts:154-158` |
| Settled/durable | Pass | source-verified | one lot `L-<order.id>`; `combineLossApplied` stamp; `assertLedgerBalanced` `src/farmbench/engine/ledger.ts` |
| Repeatable | Pass | source-issued | replay cannot re-mint (lot id + stamp) |

## Trace

- Engine mutation: persisted lot via `harvestToInventory`
  (`src/farmbench/engine/harvest.ts:811-969`).
- Scheduler/Night caller: Night `settleCombineSettingsLoss` fallback
  (`src/farmbench/engine/machinery-system.ts:1480-1547`) skips stamped lots.
- Persisted state: lot quantity, `valueCents`, grade, `harvestReport`,
  `combineLossApplied`.
- Ledger/NAV: fuel/wear/repair from the machinery and scheduler passes;
  `computeNav` `src/farmbench/engine/scoring.ts` includes the lot.
- Sale parity: `sellSpotLot` `src/farmbench/engine/markets.ts` and elevator
  channels price the persisted lot, not caller labels.
- Source symbols: `src/farmbench/engine/harvest.ts#harvestToInventory`,
  `src/farmbench/engine/scoring.ts#computeNav`.

Stage verdict: **fully functional** (source-verified).

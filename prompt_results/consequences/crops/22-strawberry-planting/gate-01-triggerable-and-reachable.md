# Gate 1 — Triggerable and reachable (strawberry)

Every strawberry omission, delay, overload, exposure, skipped harvest and removal is reachable through a public perennial tool or Night path; helper-only scenarios were not counted.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | `establish_perennial_block`, `prune_perennial_block`, `thin_perennial_fruit`, `harvest_perennial_block`, `sell_perennial_fruit`, `remove_perennial_block`, `get_perennial_profiles`, `get_perennial_status` | `src/farmbench/tools/registry/perennial-blocks.ts#perennialBlockToolEntries` |
| Registration/availability predicate | Ordered tool entries registered in the provider-visible registry; care tools reject out-of-window and duplicate-year calls with `PRECONDITION_FAILED` | `src/farmbench/tools/registry/perennial-blocks.ts#perennialBlockToolEntries`, `#careWindowData` |
| Handler | Prune/thin/harvest/sell/remove handlers call `pruneBlock`, `thinFruit`, `harvestBlock`, `sellPerennialFruitLot`, `removeBlock` | `src/farmbench/tools/registry/perennial-blocks.ts#perennialBlockToolEntries` |
| Engine mutation | Window check via `inWindow`; once-per-year guards on `lastPruneYearIndex` / `lastThinYearIndex`; bearing gate `age >= bearingAgeYears` | `src/farmbench/engine/perennial-blocks.ts#pruneBlock`, `#thinFruit`, `#harvestBlock`, `#inWindow` |
| Scheduler/Night caller | Perennial alerts feed Night observation; owner-hour gate caps same-day care via `perennialCapacityGate` | `src/farmbench/tools/registry/perennial-blocks.ts#perennialCapacityGate`, `#chargePerennialHours`, `#PERENNIAL_OWNER_HOURS` |
| Persisted state | `field.perennialBlock` (cropId, trainingSystem, stamps, cropLoadPct, yieldHistory capped at 4) | `src/farmbench/engine/perennial-blocks.ts#establishBlock`, `#MAX_BLOCK_YIELD_HISTORY` |
| Observation/alert | Overdue prune/thin alerts with window, lateness and enabling tool | `src/farmbench/engine/perennial-blocks.ts#perennialBlockAlerts` |
| Recovery action | In-window prune, thin, harvest, sell, remove tools listed above | `src/farmbench/tools/registry/perennial-blocks.ts#perennialBlockToolEntries` |
| Buyer/disposal gate | Lien guard on fruit sale; no disposal path exists (gap F-C4) | `src/farmbench/engine/perennial-blocks.ts#sellPerennialFruitLot`, `#lienSaleGuard` |
| Ledger/NAV settlement | Establishment/care/removal/sale post once via `postLedgerEntry`; NAV via `computeNav` / `forcedLiquidationNav` | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#computeNav` |

Neglect is triggerable by omission (simply never calling prune/thin/harvest), delay
(calling after the window closes), overload (thinning above 75), and removal; frost,
disease and stand-loss triggers have no reachable damage path (gaps F-C1, F-C2).

Verdict: **Fully functional**

Evidence class: source-verified

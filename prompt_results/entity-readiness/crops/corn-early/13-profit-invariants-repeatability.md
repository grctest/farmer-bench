# 13 — Profit, invariants and repeatability

**Scope:** fixed-seed 365-day reconciliation, the −4% seed premium, 150 lb/ac N, drying/shrink/freight, sale at grade, ledger/NAV, second-season repeatability and guard-path safety.

**Run identity:** seed 1, `standard`, default opening, `full`/`herd`, `baseline`, 365 days (730 for carry-over). Evidence: `source-verified` + `committed-artifact`; **no runtime probe — realised P&L not executed**.

## Evidence matrix

| Gate | Check | Result | Evidence |
|---|---|---|---|
| Effective | Ceiling and revenue arithmetic | 195 bu/ac × 460¢/bu = 89,700¢/ac gross at full ceiling (no costs) | committed-artifact arithmetic |
| Effective | −4% seed premium is posted | engine 9,408¢/ac vs 9,800¢/ac `corn-95rm`; `varietySeedCostCentsPerAcre` | source-verified |
| Effective | 150 lb/ac N reference | `corn_early.json`; `fertilize` posts real cost | committed-artifact + source-verified |
| Effective | Drying/shrink/freight charged | inherited corn profile (4–8¢/bu/pt; 1.3–1.4¢/bu/pt) + haul freight | committed-artifact + source-verified |
| Effective | Ledger single posting | `postLedgerEntry`; work-order idempotency | source-verified |
| Effective | NAV includes growing crop, inventory, cash, liabilities | `computeNav` / `scoreFarmRun` | source-verified |
| Effective | Invariants after each tick | `assertStateInvariants` (`state/invariants.ts`) | source-verified |
| Effective | Rotation / continuous-corn memory persists | `fieldHistory`, `consecutiveCornSeasons`, `continuousCornYieldFactor` | source-verified |
| Effective | Guard paths fail safely (late planting, untrafficable, wet bin, broken combine) | pass via refusal codes/void factor/paused orders; replant guard missing (F-01) | source-verified |
| Effective | Second-season unharvested carry-over | **fail** — missing marker (F-02) | source-verified |

## Source-derived economics (not probed)

- **Gross ceiling:** 195 bu/ac × 460¢/bu = 89,700¢ per acre at the catalog ceiling, before any cost or dockage.
- **Seed:** 9,408¢/acre (`corn_early_95rm`, 4% below `corn-95rm` 9,800¢/acre).
- **Dockage at harvest:** wet grain (20–28% typical) is docked using the inherited corn profile — 4–8¢/bu per point drying plus 1.3–1.4¢/bu per point shrink — so the realized net is materially below ceiling unless dried down.
- **Channels:** spot 460¢/bu; `ip_corn` pays +50¢/bu when the off-type sample passes; a failed IP check pays commodity/failed-lot basis rather than the premium.
- **Thesis check:** the 1,150 GDD `corn_early_95rm` stand matures earlier and can escape an autumn frost that hits full-season `corn` (1,425 GDD), but its 195 bu/ac ceiling and 55% disease rating make it the weaker choice on a warm, low-frost field. This trade-off is simulated (catalog + variety traits + frost-escape projection), not cosmetic.

## End-to-end trace

1. **Soil → stand → yield:** `yieldPotential` lowers the 195 ceiling by soil/population/planting factors; daily quality × cumulative stress reduces biological yield.
2. **Costs:** seed (`varietySeedCostCentsPerAcre`), N/P/K, lime, crop protection, planting operations (53 L/ha), fuel, drying, shrink, freight and insurance post to the ledger through the shared handlers; replays are idempotent by order id.
3. **Settlement:** `harvestToInventory` → `settledLotPriceCents` → `postLedgerEntry`; receivables and NAV read the persisted lots and liabilities.
4. **Invariants:** `assertStateInvariants` runs after each tick; `runTick` is deterministic from the seeded state.
5. **Repeatability:** `fieldHistory` persists across the day-365 rollover; continuous-corn penalty and rotation pathogen pressure apply in season 2. An unharvested hybrid does not write its carry-over marker (F-02).

## Stage verdict

**Technical support: Partially functional.** The 365-day path is source-verified end to end for production, costing, settlement and settlement invariants; the missing replant trigger (F-01) and unharvested marker (F-02) prevent full repeatability/guard coverage.

**Economic result: Not re-probed.** The ceiling, seed, N, drying/shrink and sale arithmetic resolve from source/catalog, but no fixed-seed run was executed to prove realized profit. Per the prompt, source-derived arithmetic is not a profitability claim.

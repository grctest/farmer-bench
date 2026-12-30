# Stage 10 — Byproducts and pond aftermath

## Verdict

**Partial / gap.** Dead-fish disposal is real and charged at 5¢/fish; harvest
sets a bounded `residueLb` and keeps a reusable pond structure. But the residue
has no reader, disposal action, nutrient path or observation (F-04), and the
rest of the pond aftermath is implicit (no separate mud/silt state). Invariants
do catch negative stocks, duplicate pond ids and overstocking.

## Evidence matrix

| Stage requirement | Public tool / action & schema | Registration & availability | Handler | Mutation | Persisted state & invariants | Observation / alert | Ledger / NAV | Exact symbol |
|---|---|---|---|---|---|---|---|---|
| Dead-fish removal | `advanceAquacultureNight` (Night) | canonical system order | `advanceAquacultureNight` | Deaths reduce `fingerlings`; no dead-fish lot | `fingerlings` integer; `worstNightDeaths` | `POND_MORTALITY` notice | `losses` debit / `cash` credit at 5¢/death | `advanceAquacultureNight`, `POND_MORTALITY_DISPOSAL_CENTS_PER_FISH` |
| Harvest residue | — | — | `harvestFishPond` sets `residueLb = round(surviving × 0.1)` | persisted | `residueLb` validated non-negative; **no reader** | not in status/observation (F-04) | no ledger/NAV | `harvestFishPond` (residue), `POND_RESIDUE_LB_PER_FISH` |
| Disposal or nutrient path | none registered | — | — | — | — | — | — | **missing** (F-04) |
| Setback/once-only rules | — | `WATER_SETBACK_MIN_DISTANCE_M` | not applied to ponds | — | — | — | — | **missing** (F-03) |
| Pond aftermath / reuse | `stock_fish_pond` after harvest | order 150 | `stockFishPond` allows restock once `fingerlings` is undefined; growth reset | `residueLb` is not cleared by restock | pond structure persists | status shows empty pond | — | `stockFishPond` |
| Mass balance | — | — | `fingerlings_in − deaths − survivors_sold = fish_inventory` (where sold lots leave) | — | invariants reject negative inventory quantities | — | — | `advanceAquacultureNight`, `harvestFishPond`, `invariants.ts#assertNonNegative` |
| Invariant: negative stock / duplicate pond | — | invariant hub | `assertExpansionState`: unique pond ids, `fingerlings >= 0` integer, survival/health/growth/residue bounded | — | throws `TypeError` | — | — | `src/farmbench/engine/state/invariants-extra.ts#assertExpansionState` |
| Pond sale aftermath | `sell_structure` | order 46.6 | removes the pond + structure without checking live fish (F-05) | — | — | — | sale proceeds | `src/farmbench/tools/registry/structures.ts#structureInUse` |
| Reuse/value retention | structure condition | — | `pondStructureConditionCents` writes down wear; `repairFishPond` restores | — | structure/condition persisted | status `conditionPct` | NAV environment write-down | `repairFishPond`, `pondStructureConditionCents` |

## Trace

1. On every Night, `advanceAquacultureNight` removes integer deaths and posts
   `deaths × 5¢` to `losses` / `cash`. No dead-fish lot enters inventory, so
   dead fish never become cash.
2. On harvest, `harvestFishPond` sets `residueLb` (0.1 lb per surviving
   fingerling) on the pond after clearing the grow-out state. That field is
   persisted and validated but has **no consumer**: no read, sale, disposal,
   soil amendment, observation or NAV treatment.
3. The pond structure remains as a reusable asset with condition and
   `conditionPct`; everyday wear reduces NAV via `pondStructureConditionCents`
   and paid `repairFishPond` restores it at a per-point price anchored to the
   structure value.
4. Re-stocking the same pond starts a new grow-out. `assertExpansionState`
   enforces unique pond ids, valid quantities and bounded state on every
   validated tick and persisted read.
5. Mass balance is structurally implied (stock → deaths/harvest → inventory),
   but there is no explicit residue/mass ledger to reconcile.

## Gaps

- **F-04 (Medium)** — residue is an inert write-only seam; no disposal,
  nutrient use, observation or once-key.
- **F-05 (Medium)** — selling a stocked pond bypasses harvest and discards live
  fish.
- **F-03** — no pond setback/runoff contamination.
- No separate mud/siltation or residual-feed quality state exists; the brief's
  "mud, residual feed and possible nutrient value" is compressed to `residueLb`
  only and then left unwired.

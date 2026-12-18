# Stage 4 — Growth or milk reach

**Stage result: Partially functional.** A complete ration reaches gain and milk
**volume** through the live `herdDiscipline` → `finalizeHerdTick` path, and TMR
top-dress adds a persisted 1.1× milk-volume factor. It does **not** change milk
fat/protein, which are priced components (TMR-06).

## Gate classification

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | feed/mix tools; `manage_dairy` collect path |
| Reachable | pass | dairy herd + TMR lot + parlor/tank per `livestock.md#Dairy and processing` |
| Executed | pass | `herdDiscipline` multiplies gain/yield by `outputMultiplier` |
| Effective | partial | gain and milk volume respond; `deriveMilkComponents` ignores ration entirely (`rationBasis:'volume-only'`) |
| Observable | pass | `get_herd_status` ration card, `milkFatPct`/`milkProteinPct` readouts |
| Settled / durable | pass | feed reserve/value and product units persist; feed expense posted |
| Repeatable / economical | pass mechanics / not evidenced economics | TMR-07 |

## Complete trace

| Public tool | Handler | Mutation | Night caller | Observation | Ledger effect | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|
| `manage_livestock action=feed` | `registry-livestock.ts#feed handler` | stamps `feedReserveKg/ValueCents`, `feedLot`, `fedTMRUntilDay/Year` | `livestock-tick.ts#advanceHerdForTick` → `herdDiscipline` (l.855) | `herdRationProjection`, `get_herd_status` | feed expense at consumption | `livestock-husbandry.ts#herdDiscipline` (l.278–315), `livestock-ration.ts#evaluateRation` | source-verified |
| gain | n/a (engine) | `avgWeightKg` updated | `livestock-tick.ts#finalizeHerdTick` l.549–563 | `growth_curve` readout | none directly | `livestock-growth.ts#dailyGainCeilingKg` (l.206) via `#cohortGrowthPotentialKg`, multiplied by `discipline.gainMultiplier` (l.559) | source-verified |
| milk volume | `manage_dairy action=collect` (sales path) | `productUnits` accrues | `livestock-tick-helpers.ts#dailyProductForHerd` (l.536–564) | bulk tank / `get_dairy_status` | milk sale at settlement | `livestock-tick-helpers.ts` l.551–556 (`fedTMRUntilYear/Day` → 1.1×), `#yieldMultiplier` | source-verified |
| milk components | `registry-livestock.ts` l.1738; `registry-livestock-sales.ts` l.1190; `foundation.ts` l.678; `livestock-tick.ts` l.1726 | stores `milkFatPct`/`milkProteinPct` | `livestock-tick.ts#advanceHerdForTick` | component readouts | `milkSettlementMultiplier` prices fat/protein | `dairy-operations.ts#deriveMilkComponents` (l.1158–1191), `#milkSettlementMultiplier` (l.1200) | source-verified |

## Evidence matrix

| Claim | Class | Source symbol | Result |
|---|---|---|---|
| Completeness scales gain via live species path | source-verified | `livestock-husbandry.ts` l.281–297 `rationOutput = completeness.outputMultiplier*(1-rationDebit)` → `gainMultiplier`; `livestock-tick.ts` l.559 applies it to gain | **supports** |
| `dailyGainCeilingKg` participates in gain | source-verified | `livestock-growth.ts#dailyGainCeilingKg` (l.206); `livestock-tick.ts#finalizeHerdTick` uses `cohortGrowthPotentialKg` (l.558) which calls the ceiling (`livestock-cohorts.ts` l.702) | **supports** |
| Completeness scales milk volume | source-verified | `livestock-husbandry.ts` l.298–307 (`yieldMultiplier *= rationOutput` for dairy) → `dailyProductForHerd` l.558 | **supports** |
| Top-dress stamp persisted and consumed | source-verified | `herd-state.ts#fedTMRUntilDay/Year` (l.215–216), `invariants-livestock.ts` l.130, `livestock-tick-helpers.ts` l.551–556 | **supports** |
| Ration changes milk fat/protein | source-verified | `dairy-operations.ts#deriveMilkComponents` inputs only `daysInMilk, scc, mastitisCases`; returns `rationBasis:'volume-only'` | **contradicts** (TMR-06) |
| Component premium is economically live | source-verified | `dairy-operations.ts#milkSettlementMultiplier` l.1222–1226 applies fat/protein adjustment (clamped 0.7–1.25) | **supports the impact of TMR-06** |
| Species identity authority for ration paths | source-verified | `calibrated-livestock.ts#normalizeCalibratedSpeciesId` (l.173) has no `dairy_cow` key in `ENGINE_SPECIES_TO_CALIBRATED` (l.151–164); `evaluateRation` keys `SPECIES_RATIONS` by the raw species id, so the dairy ration path is unaffected | **supports (no dairy ration defect from this)** |
| Economics evidenced | none | no TMR-vs-single-feed lens artifact; no probe | **not established** (TMR-07) |

## Resolved since prior audit

- "Completeness scales gain/milk volume" remains source-verified.
- TMR-05 ("top-dress stamp not persisted") is **resolved**: the stamp is persisted,
  invariant-checked, and consumed by the live tick.
- TMR-06 remains open (now stated precisely: volume-only, not component reach).

## Findings touching this stage

TMR-06 (Medium), TMR-07 (Low). See [findings-and-fixes.md](findings-and-fixes.md).

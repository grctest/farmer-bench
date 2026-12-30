# Stage 8 — Profit, invariants and repeatability

## Scope

Reconcile a fixed-seed year for `seed-* / variety ids` through purchase and application cost against the yield/quality gained, repeat a second season to prove state persistence, and check `assertStateInvariants`. Report technical support and economics separately.

## Verdict

**Not evidenced economically** (no fixed-seed dispatcher probe executed). Technical support is source-verified as partially functional; source arithmetic exposes a live cost impossibility for four crops (F-S2).

## Evidence matrix

| Gate | Claim | Source symbol / file | Evidence class | Result |
|---|---|---|---|---|
| Settled | Purchase → deliver → plant posts a balanced chain | `placeInputOrder` (prepaid/cash), `deliverDueInputOrders` (inventory/prepaid), `postPlantingSeedExpense` (seed/inventory) | source-verified | Pass |
| Settled | Inventory and prepaid enter NAV | `scoring.ts#computeNav` (`:852`, `:911`, `:1141`); `FORCED_HAIRCUTS` inventory 0.85 | source-verified | Pass |
| Settled | Terminal scoring includes the run's assets | `scoring.ts#scoreFarmRun` (`:1408`) | source-verified | Pass |
| Invariants | Full hub runs every validated tick | `tick.ts#runTick` (`:118-121`), `invariants.ts#assertStateInvariants` | source-verified | Pass |
| Invariants | Plant work-order seed bounds | `invariants.ts:1102` (`seedUnits > 0`, `0 < populationFactor <= 1`) | source-verified | Pass |
| Invariants | Scheduled input-delivery shape | `invariants-extra.ts#assertScheduledItems` (`:807`) | source-verified | Pass |
| Invariants | Seed-consumption work-order ids unique | `invariants-extra.ts:3059` | source-verified | Pass |
| Persistence | Inventory, ledger, scheduled, stand, work orders are core state | `engine/state/types.ts#FarmCore` | source-verified | Pass |
| Repeatability | Second season can re-order seed and replant the same field | `fieldHistory` / `cropStand` cleared by harvest; `order_input` → `plant_field` | source-verified | Pass in source; not runtime-probed |
| Repeatability | Harvest year rollover uses stable crop-year keys | `harvest-summary.ts`; `scheduled.dueYearIndex` rollover in `placeInputOrder` | source-verified | Pass |
| Economic | Fixed-seed 365-day seed cost reconciliation | not executed | — | **Not evidenced** (F-S2) |

## Source-only reconciliation (seed entity)

1. **Fixed persona:** seed `1`, `realism_v1`, canonical `buildStartingState` opening (lease `F-001`, 40 ac, two zones, 1 m grid), 365-day horizon.
2. **Purchase chain per 40 ac corn:** 33,500 seeds/ac × 40 = 1,340,000 seeds at 1 c/seed = 13,400 c ($134) debit `prepaid_expenses`/credit `cash`; next morning `inventory`/`prepaid_expenses`; at planting `seed`/`inventory` for the consumed lot value. NAV is unchanged by the prepaid→inventory move (both at par) and drops by the seed expense at planting; the remaining inventory is marked at 1.0 holding / 0.85 forced.
3. **Yield effect:** `populationFactor = 1` for the exact target; `varietyYieldFactor` (e.g. `corn_full_110rm` 1.05) raises `yieldPotentialPerAcre`; `cumulativeQuality` multiplies at harvest.
4. **Source-derived impossibility (F-S2):** the *live* purchase price is `base_price × seedUnits`, not the 10%-of-gross indicator. For soybean (140,000 seeds/ac), dry bean (~105,000), sorghum (~70,000) and winter wheat (1,350,000), live seed cost per acre exceeds `yield_ceiling × base_price` per acre (1.74×, 1.50×, 1.41×, 28.1× respectively). No fixed-seed run was executed, so the exact net is not reported; the arithmetic alone shows the seed line cannot be recovered from gross revenue for those crops.
5. **Invariants on a tick:** `runTick` advances the clock, runs systems, then asserts summary invariants and `assertStateInvariants(current)`; a corrupt seed lot (`germinationPct` out of 0..100), duplicate inventory id, or consumed work-order id would throw at the phase boundary. A broken `effectData.populationFactor` or `seedUnits <= 0` is rejected there too.
6. **Second season:** harvest completion writes `fieldHistory` and clears the stand; a second `order_input`→`plant_field` cycle can reuse the same field. The persisted `inputMarketSeedConsumption.workOrderIds` is bounded to work-order ids (a new work order gets a new id), so the second season is not blocked; the harness invariant requires uniqueness, not emptiness.

## Technical vs economic result

- **Technical support:** Partially functional — the loop is traceable end to end in source, but F-S1 (seed-lot quality drop) and F-S3 (zoned target population) mean two advertised seed variables do not reliably reach the stand.
- **Economic result:** Not evidenced. No 365-day fixed-seed run was executed; source arithmetic indicates four crops have live seed cost above gross revenue.


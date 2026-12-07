# Stage 08 - Harvest timing: right, too early, too late

**Stage question:** Does `corn_early` harvest inside its Sep 5-Oct 15 window at a moisture priced from the inherited corn handling profile, with early (wet/immature) and late (shatter, lodging, sprout, mycotoxin) costs both real and visible before the combine is booked?

**Evidence base:** source-only; no runtime probe.

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|---|---|---|---|
| Exposed | PASS | source-verified | `harvest_field` is registered with moisture/combine settings; `get_field_status` publishes the harvest window, predicted harvest moisture, yield ceiling and drydown data. |
| Reachable | PASS | source-verified | Harvest requires a mature stand, trafficability and a machine/operator; the order can queue. |
| Executed | PASS | source-verified | `applyHarvestCompletion` computes moisture, coupled loss, shatter, lodging and mycotoxin inputs at settlement. |
| Effective | PARTIAL | source-verified | Moisture and delay losses are real, but the catalog harvest window is advisory-only for `corn_early`, so the exact window has no settlement gate. |
| Observable & recoverable | PASS | source-verified | Predicted harvest moisture is a 7-day estimate with a basis string; `CROP_NOT_MATURE`, `FIELD_NOT_TRAFFICABLE` and frost override are explicit. |
| Settled & durable | PASS | source-verified | Moisture, grade and test weight persist on the lot; wet-holding clock is stamped at harvest. |
| Repeatable & economical | NOT PROBED | - | No season run. |

## Evidence matrix

| Claim | Evidence (file:line / symbol) | Class | Verdict |
|---|---|---|---|
| Catalog harvest window Sep 5-Oct 15, year offset 0 | `catalog/data/crops/corn_early.json:48-56` | source-verified | confirmed |
| Harvest requires a mature stand | `tools/registry-work-order-harvest.ts:286-301`; `engine/crop-completion-harvest.ts:415-419` | source-verified | confirmed |
| Harvest window is enforced only for dry bean/sugar beet/year-offset crops | `tools/registry-work-order-harvest.ts:322-370` | source-verified | `corn_early` is not gated (F-10) |
| Outside-window is a non-blocking warning | `tools/work-order-planning.ts:265-...` `outsideCatalogWindowWarning`; used at `tools/registry-work-order-harvest.ts:629` | source-verified | confirmed |
| Harvest settlement resolves the corn handling profile for `corn_early` | `engine/crop-completion-harvest.ts:510-514` | source-verified | confirmed |
| Moisture is estimated from maturity moisture, drydown and rewet | `engine/crop-completion.ts:597-686` `estimateHarvestMoisture`; `engine/harvest-moisture.ts:30-54` | source-verified | confirmed |
| Corn/early drydown uses the calibrated corn rate | `engine/harvest-moisture.ts:235-254` `calibratedFieldDrydownRate` | source-verified | confirmed |
| Wet and delayed harvest add handling loss | `engine/harvest-moisture.ts:373-402` `moistureCoupledHarvestLossPct`; consumed `engine/crop-completion-harvest.ts:576-587` | source-verified | confirmed |
| Shatter loss rises with delay and dryness | `engine/timing-curves.ts:720-734` `shatterLossFactor`; consumed `engine/crop-completion-harvest.ts:588-602` | source-verified | confirmed |
| Lodging is priced through the live stress path, not the advisory helper | `engine/yield.ts:172-177` `lodgingStressFactor`; `engine/timing-curves.ts:743-748` advisory; `engine/crop-completion-harvest.ts:818-828` | source-verified | confirmed |
| Drydown moisture and moisture discount exist | `engine/harvest.ts:250` `drydownMoisture`, `:300` `moistureDiscountCents` | source-verified | confirmed; `moistureDiscountCents` is preview-oriented while cash dockage is the elevator terms |
| Severe moisture gate ~22% comes from the corn profile | `catalog/data/grain-handling.json:6-27`; `engine/elevator.ts:456-514` (alias at `:482`) | source-verified | confirmed |
| Wet-holding clock stamped at harvest from the inherited profile | `engine/crop-completion-harvest.ts:1491-1509` `withWetHoldingClockAtHarvest` | source-verified | confirmed |
| 7-day predicted harvest moisture is published | `tools/registry/w3-read-tools.ts:133-199` `predictedHarvestMoistureFor` (alias at `:144`); `tools/registry/observability.ts:1151-1160` | source-verified | confirmed |
| Harvest delay days are measured past maturity | `engine/crop-completion.ts:555` `harvestDelayDays`, `:689` `findMaturityOrdinal` | source-verified | confirmed |

## End-to-end trace

1. **Public tool.** `harvest_field` (order 17); `get_field_status`; `get_crop_guide`; `manage_harvest` for straw/cart.
2. **Schema / availability.** `harvest_field` is phase `*`, accepts header/combine settings and `frostOverride`/`trafficOverride`; the field must carry a mature stand.
3. **Handler.** `createHarvestWorkOrder` checks stage, trafficability, price compatibility and pending work, then creates/activates the order.
4. **Engine mutation.** `applyHarvestCompletion` (`crop-completion-harvest.ts:357`) estimates moisture from the resolved profile, applies moisture-coupled loss, shatter, lodging, combine loss, disease and frost risk, settles nutrients and mints the graded lot (`harvestToInventory` at `:1298`).
5. **Scheduler / Night.** The scheduler completes the order; the market Night pass advances wet-holding clocks and shrink (stage 11).
6. **Observation.** Field status exposes the window, ceiling, predicted moisture; harvest result carries moisture, grade, dockage and losses.
7. **Ledger / NAV.** Harvest itself posts no sale; machinery fuel/wear and the lot inventory hit the ledger/NAV.
8. **Invariants.** Inventory lot, moisture and storage fields are bounded by the invariant hub.

## Source-verified specifics

- The inherited corn profile is used at the two places that matter: moisture estimation in harvest settlement (`:510-514`) and the elevator severe-moisture gate (`elevator.ts:482`). The 20-28% typical harvest moisture, 15-20% ideal, 13-15% safe storage, 22% severe gate, 1.3-1.4% shrink and 4-8c/bu/pt drying fee all come from `catalog/data/grain-handling.json:6-27`.
- Early harvest is priced by wet-loss and drying/shrink, and late harvest by delay loss + shatter + lodging + stored-grain risk; the window itself is only a warning for this crop.
- `corn_early`'s earlier window (Sep 5 vs Sep 20) is catalog-backed and visible in `get_field_status`/`get_crop_guide`, but no code distinguishes an early-window harvest from a late-window one beyond the natural moisture/delay arithmetic.

## Gaps

- **F-10 (Low).** The catalog harvest window is advisory-only for `corn_early` (unlike dry bean/sugar beet), so "exact harvest window" is not enforced.
- `moistureDiscountCents` is a preview estimate; the cash dockage is the elevator buyer terms and scale ticket (`observability.ts:1929-1930`).

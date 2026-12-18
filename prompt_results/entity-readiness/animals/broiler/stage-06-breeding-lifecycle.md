# Stage 6 - Breeding and lifecycle timing (too early, on time, too late)

**Verdict: partially functional.** The 21-day hatch, placement and 63-day curve are live, but a full liquidation deletes the hatchery state, placement resets the herd's age/weight, and the egg cost is stranded in the livestock asset. Findings: **BR-03 (High), BR-18 (Medium), BR-07 (Medium), BR-08 (Medium, cross-referenced)**.

Run identity as in `README.md`; no run was executed.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `manage_poultry` actions `register`, `set_eggs`, `place`, `light`, `molt`, `status`; broiler herd via `buy_livestock`. |
| Reachable | pass | A broiler herd can register a cycle, set eggs (120c/egg, max 12 batches x 500 eggs), wait 21 days, and place hatched chicks. |
| Executed | pass | `src/farmbench/engine/poultry.ts#advanceHatcheryNight` resolves hatches on the `hatchery` stream; `#advanceLayerProgramNight` transitions rearing -> finish at `BROILER_GROWOUT_DAYS` 63 and keeps herd age aligned to placed batches. Both are called by `src/farmbench/engine/labor-system.ts#runNightDomainPasses`. |
| Effective | partial | Weight reaches the 3.5 kg cap on the live tick at about day 57 (feed-limited at 0.11 kg/day and FCR 1.8), while `weightAtAgeKg` reaches 3.5 exactly at day 63. Too-early sale is bounded by `IMMATURE_BATCH` (49 days and 90% weight) on the processing outlets, with the documented immature bypass on live/auction. Too-late sale is priced by `applyLateSaleDiscountCents` after day 77. But placement resets the aggregate age/weight (BR-03), and a full sale destroys the hatchery seam (BR-18). |
| Observable | partial | `poultryBatches`, `flock`, `daysToMolt`, `poultryNextActions` and `broilerPhaseReadout` are visible; there is no finish/process/late-sale alert (BR-08). |
| Settled | partial | Egg cost hits cash and the `livestock` asset account but is not capitalized into herd value (BR-07). |
| Repeatable | partial | The functions are reusable, but their persisted state dies with a zero-head herd; a second hatchery cycle needs a keeper bird or a fresh herd. |

## Trace

| Step | Exact source symbol | Evidence class | Detail |
|---|---|---|---|
| Tool/schema | `src/farmbench/tools/registry/poultry.ts#poultryToolEntries` (`manage_poultry`) | source-verified | Closed TypeBox schema with per-action `anyOf`; `place` accepts herd/batch id aliases; `set_eggs` accepts `eggs`. |
| Availability | no `available`/`prerequisite` in the entry | source-verified | Visible in M/A/E whenever the registry admits the domain. |
| Handler | `src/farmbench/engine/poultry.ts#registerPoultryCycle`, `#setIncubatorEggs`, `#advanceHatcheryNight`, `#placeChicks`, `#advanceLayerProgramNight` | source-verified | Hatch rate = 0.85 x (0.85-1.15 seeded) x contamination 0.6. |
| Engine mutation | `poultryCycle.batches[]`, `incubatorCapacityEggs`, `moltCount`, herd `head`, `daysSinceBirth`, `avgWeightKg` | source-verified | Placement at day 0; Night pass re-derives age from placement.
| Scheduler/Night caller | `advanceHatcheryNight` then `advanceLayerProgramNight` in labor Night passes | source-verified | Runs after the livestock tick.
| Persisted state/invariants | `src/farmbench/engine/state/invariants-livestock.ts#assertPoultryState` | source-verified | <=12 batches, unique ids, bounded phases, hatched <= eggsSet, placed broiler batch requires an age stamp.
| Observation | `poultryBatches`, `flock`, `poultryAlerts`, `poultryNextActions`, `broilerPhaseReadout` | source-verified | - |
| Ledger/NAV | `pay` on set_eggs: debit `livestock`, credit `cash`; placement no value | source-verified | Herd value is not raised (BR-07). |

## Published cycle arithmetic (source-derived)

- `INCUBATION_DAYS = 21`, `BROILER_GROWOUT_DAYS = 63`, `HATCH_FERTILITY_RATE = 0.85`, `HATCHING_EGG_COST_CENTS = 120`, `DEFAULT_INCUBATOR_CAPACITY_EGGS = 500`, `MAX_POULTRY_BATCHES = 12`.
- `SPECIES_GROWTH_CURVES.broiler`: birth 0.04 kg, market 3.5 kg, daysToMarket 63, FCR 1.8, mortality 0.0007/day.
- Feed-limited live growth: 0.0275 kg feed/tick / 1.8 = 0.01528 kg gain/tick = 0.0611 kg/day; 3.15 kg at day 51 and 3.5 kg at day 57 (reimplemented from the exact source formulas; not a runtime probe).
- Whole cycle fits the 365-day horizon many times over; two batches are possible if hatchery state survives.

## Findings

- **BR-03 (High)** - placement resets the herd age and weight.
- **BR-18 (Medium)** - full liquidation deletes the poultry cycle.
- **BR-07 (Medium)** - egg cost stranded in the livestock asset account.
- **BR-08 (Medium)** - no finish/processing/late-sale alerts.

## Notes

- Too-early sale forfeits live weight: nothing accrues daily (`daily_product_units_per_head` is 0 and `enterpriseDailyOutput` labels broiler `live_sale_only`), so revenue moves only at a live/processing sale.
- The mature-weight plateau means feed past ~day 57 buys no gain; the late-sale haircut only starts after day 77, so there is a 20-day unalerted overfeed window (BR-08).
- Not re-probed: an actual hatch or placement.

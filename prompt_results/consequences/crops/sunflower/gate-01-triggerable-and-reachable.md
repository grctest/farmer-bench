# Gate 1 — Triggerable and reachable

Re-verified against the current checkout on the audit date. **Verdict: Partially functional (source-verified).**

The public surface reaches every sunflower omission named by the prompt
(out-of-window planting, frost, no harvest, no hives, missed head-rot spray,
bird exposure, damp bin, skip N). One reachability gap: sunflower has no
published population replant trigger, so a thinned (not failed) stand never
sets `replantRecommended`.

## Trace tuple

| Link | Evidence |
|---|---|
| Public tool/action & schema | `field_work` (`plant_field`, `harvest_field`, `spray_field`, `fertilise_field`), `manage_storage` (`store`, `dry_batch`, `aerate`, `set_drying_temp`), `manage_bees` (`establish`, `plan_move`, `harvest`), `sell_spot`, `sell_direct`, `settle_specialty_contract`, `get_field_status`, `get_replant_advice`, `get_upcoming_obligations`. Schemas in `src/farmbench/tools/registry/field-work.ts`, `storage.ts`, `markets.ts`, `markets-tool-sell-spot.ts`, `markets-specialty.ts`, `observability.ts`, `finance.ts`. |
| Registration & availability predicate | `src/farmbench/tools/registry.ts#TOOL_REGISTRY`; `availableToolsForState` hides livestock-only mutations until `hasDomain(state,'livestock')`; most field-work tools are phase-gated (`M/A/E` or `E`) or `'*'`. |
| Handler | `src/farmbench/tools/registry-work-order-planting.ts` (whole-field + zoned), `registry-work-order-harvest.ts`, `registry-work-order-spray.ts`/field-work, `registry/storage.ts#storageToolEntries`, `tools/livestock/registry-livestock-bees.ts`, `registry/market-channels.ts`. |
| Engine mutation | `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` → `applyPlantCompletion` / `crop-completion-harvest.ts#applyHarvestCompletion`; `engine/agronomy.ts#createAgronomySystem` for stand/tick mutations; `engine/market-system.ts` Night pass for storage shrink/heating. |
| Scheduler / Night caller | `src/farmbench/engine/scheduler/work-orders.ts#createWorkOrder` + activation; `engine/tick.ts#runTick` → `createAgronomySystem`, `createMarketSystem`. |
| Persisted state | `field.cropStand` (`stage`, `gddAccrued`, `cumulativeQuality`, `pollinationFactor` daily record, `infectionPressure`, `leafWetnessHours`, `shatterPct`), `field.fieldHistory`, `field.weedSeedbank`, `inventory[]` lot (`unit`, `quantity`, `moisturePct`, `grade`, `valueCents`, `storageQuality`, `wetHoldingHours`, `birdDamagePct`), `market-apiary`/`apiaryContracts`. |
| Observation / alert | `engine/observe.ts#buildObservation`; `engine/observe-alerts.ts` (head-rot, bird, frost, flowering heat, standing shatter, silo heating notices); `observe-views.ts` field `harvestWindow`, `pollinationPlan`, `wildlifeObservation.birdExposure`. |
| Recovery action | replant (`plant_field` with `replant:true` for a `failed` stand), `spray_field`, `manage_storage` dry/aerate, `terminate_crop`, disposal. |
| Buyer / disposal gate | `engine/market-sale-paths.ts#settledLotPriceCents`; `markets.ts#sellSpotLot`; `market-channels.ts` direct channels incl. `oil_crush`; `markets-specialty.ts` `sunflower_oil`; `engine/elevator.ts#buildSettlementTicket`; `food-safety.ts#disposeRefusedLot`. |
| Ledger / NAV | `engine/crop-completion-harvest.ts#postHarvestLedger` (repairs, not revenue); `markets.ts#sellSpotLot` posts `cash`/`receivables`; `engine/ledger.ts#postLedgerEntry`; `engine/scoring.ts#computeNav` with forced-liquidation haircut `inventory: 0.85`; `engine/state/invariants.ts#assertStateInvariants`. |
| Source symbols | `work-order-planning.ts#plantingWindowsForCrop`, `#outsideCatalogWindowWarning`, `#plantingWindowDeadlines`, `#plantingFrostStandFails`; `crop-kill-gates.ts#evaluateCropKillGates`; `timing-curves.ts#frostKillFactor`, `#PLANTING_SLOPES`, `#REPLANT_TRIGGERS`; `pests.ts#sclerotiniaDiseasePressure`; `wildlife.ts#birdDamagePctForExposure`. |
| Evidence class | source-verified (catalog values committed-artifact) |

## Reachability checks

- **Out-of-window plant.** `outsideCatalogWindowWarning` emits a non-blocking
  `outside_catalog_window:plant:sunflower...` warning on `plant_field`
  (`registry-work-order-planting.ts:1486`); the catalog window (May 1–Jun 15)
  is a warning, not a rejected booking.
- **Frost at flowering/seed fill.** `evaluateCropKillGates` runs on every
  agronomy tick with `FROST_CROP_HARDINESS_C.sunflower = 0`
  (`weather.ts:72`); a hard frost (≤ −2.2 °C) kills non-mature stages, a
  milder frost grades them; mature stands skip the kill gate.
- **No harvest / late harvest.** `harvestWindowBlock` does **not** include
  sunflower (`harvest-gates.ts:53-77` — only dry_bean/sugar_beet/year-offset);
  harvesting after Nov 10 is allowed with the catalog-window warning, and
  `phenology.ts` accrues standing shatter past maturity.
- **No hives.** `pollinationFactor` is always called for a pollination-sensitive
  crop; with `effectiveHives = 0` it returns 0.925. The hive decision is
  observable through `pollinationPlan` before flowering and `pollination` during
  flowering.
- **Missed head-rot spray.** `sclerotiniaHarvestSettlement` is reached for
  `sunflower` in `applyHarvestCompletion`; `sclerotiniaDiseasePressure` uses
  `stand.infectionPressure`/`leafWetnessHours`.
- **Bird exposure.** `birdDamagePctForExposure` is called at harvest and by the
  observation alert when the stand is mature.
- **Damp bin.** `store_grain` accepts a lb oilseed lot into a bu bin
  (`storage.ts:2661`); `wetHoldingHours`/`wetHoldingLimitHours` are stamped at
  harvest above the 10% safe ceiling.
- **Skip N.** `applyCropNutrientUptake` runs each agronomy tick against the
  soil pool; no sunflower-specific oilseed default masks the 50 lb/ac reference
  (`nutrient-demand.ts` has a sunflower baseline at 2,500 lb/ac).

## Reachability gap

- `REPLANT_TRIGGERS` (`timing-curves.ts:484`) lists corn, soybean, oats,
  barley, pumpkin, canola, potato, sugar_beet only. `hasReplantTriggerForCrop('sunflower')`
  is false, so `cropWeatherStress` never sets `replantRecommended` for a
  thinned sunflower stand, and `get_replant_advice` returns
  `replantRecommended: stand?.replantRecommended ?? (trigger && feasible)`
  → false. A `stage: 'failed'` sunflower stand is still replantable through
  the `replant:true` request path (`registry-work-order-planting.ts:873-922`).

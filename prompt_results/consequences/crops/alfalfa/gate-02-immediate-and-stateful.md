# Gate 2 — Immediate and stateful

**Verdict: Partially functional.**

Every reachable failure mutates persisted state on the tick that settles it:
`cropStand` (yield potential, cumulative quality, GDD reset, `cutIndex`),
`extendedSystems.forage` (windrow `moisturePct`/`qualityPct`/`rainHits`, lot
`moisturePct`/`qualityPct`/`combustionRiskPct`), `inventory` (grade, quantity,
`storageQuality`), `notices` and `ledger`. The winterkill and stand-thinning
failures have no first mutation because no such state exists.

## Trace tuple

| Slot | Evidence |
|---|---|
| Public tool / action and schema | `plant_field` (seeding timing); `manage_forage` (`operation` = `mow_forage` / `rake_forage` / `bale_forage`); `harvest_field`; `sell_forage` |
| Registration / availability predicate | phase `M/A/E` (`plant_field`, `manage_forage`, `sell_forage`); `harvest_field` phase `*`; no state predicate |
| Handler | `applyCropWorkOrderCompletion` (`crop-completion.ts`) → `alfalfaEstablishmentFactor`; `applyForageWorkOrderCompletion` → `beginForageCut` / `baleForage`; `applyHarvestFieldChanges`; `sell_forage` |
| Engine mutation | `yieldPotentialPerAcre` scaled at planting; `cumulativeQuality` folded nightly; `ForageFieldRecord` (windrow) appended; `ForageLotRecord` + `InventoryLotState` minted; `cropStand` reset on perennial harvest |
| Scheduler / Night caller | work-order completion (`scheduler`), `advanceForageNight` (`labor-system.ts`), `advanceFieldCrop` (`crop-completion.ts`) |
| Persisted state | `fields[].cropStand.yieldPotentialPerAcre`, `.cumulativeQuality`, `.cutIndex`, `.gddAccrued`; `fields[].lastForageCutYearIndex`; `extendedSystems.forage.fields[]`; `extendedSystems.forage.lots[]`; `inventory[]`; `notices[]`; `ledger` |
| Observation / alert | `get_field_status` stand-age fields; `forage.lots`; `forageAlerts` (rain / ready / combustion / aging) |
| Recovery action | `manage_forage` bale/rake; `terminate_crop`; `sell_forage` |
| Buyer / disposal gate | `forageLotSaleBlockReason`; `lotSettlementGuard`; `chargeUnsafeForageDisposalOnce` |
| Ledger / NAV settlement | planting seed cost via `postLedgerEntry`; bale storage fee `pay(..., 'storage')`; Night spoilage/combustion `losses`/`inventory`; `perennialStandValueCents` in `computeNav` |
| Exact source symbol | `alfalfaEstablishmentFactor` (`crop-quality.ts:611`), `alfalfaStandAgeFactor` (`:632`), `alfalfaForageQuality` (`:638`), `harvestQualityOverlay` (`:892`), `forageMaturityFeedFactor` (`:2166`), `beginForageCut` / `baleForage` (`forage.ts`), `advanceCropStandTick` (`phenology.ts`) |
| Evidence class | source-verified |

## First material mutations (per failure class)

1. **Late seeding** — at planting completion `yieldPotentialPerAcre` is multiplied
   by `alfalfaEstablishmentFactor({populationFactor, soilWaterFraction, plantingDay: completedClock.day})`,
   clamped `[0.55, 1.05]`; the late branch fires only for `plantingDay > 250`
   (run day), so the immediate persisted effect is a lower
   `yieldPotentialPerAcre` and lower future `biologicalYieldPerAcre`.
2. **Skipped harvest** — no work order → `cropStand.gddAccrued` keeps accruing
   and `cumulativeQuality` keeps folding nightly; `stage` stays `mature`. The
   stand is not destroyed; the mutation is the persisted maturity/delay state
   carried into the delay pricing at the eventual cut or into next season.
3. **Late cut** — `harvestDelayDays` writes `daysDelayed`; the alfalfa branch of
   `harvestQualityOverlay` writes `grade` (`US No. 1` / `US No. 2` / `sample`)
   and `harvestReport.forageFeedFactor`, `rainDamagePct`.
4. **Rain on windrow** — `advanceCuring` increments `rainHits` and drops
   `qualityPct` by 6 per rained night; `baleForage` stamps `rainDamagePct =
   min(1, rainHits*0.5)` into the grade, and `foragePriceFactor` takes 0.85.
5. **Wet baling (18.1–21.9%)** — `baleForage` stamps `combustionRiskPct =
   ((moisture-18)/(22-18))*100`, `valueCentsPerKg` takes `moistureFactor 0.75`
   (above the safe band), and the `hay` inventory row stores
   `storageQuality.moisturePct`.
6. **Repeated cutting pressure** — `harvest_field` on the perennial stand resets
   `stage:'planted'`, `gddAccrued:0`, `cumulativeQuality:1` and increments
   `cutIndex`; `manage_forage` refuses a second cut in the same crop-year.
   No thinning state is written (F-04).
7. **Machine misuse** — `machineCapabilityVerdict` returns
   `CROP_SCOPE_MISMATCH` / `NO_CAPABLE_EQUIPMENT` at activation; nothing is
   mutated because the order is refused.

## Persisted-state shape (source-verified)

```text
ForageFieldRecord = { fieldId, cropId, cutYearIndex, cutDay, cutAcres,
                      cutYieldKgHa, moisturePct, qualityPct, rainHits,
                      status: 'curing' | 'ready' | 'baled' }
ForageLotRecord   = { id, inventoryLotId, fieldId, cropId, storageId,
                      harvestedYearIndex, harvestedDay, moisturePct,
                      qualityPct, quantityKg, valueCentsPerKg, testedRfv?,
                      heatingRisk?, combustionRiskPct?, foragePriceFactor?,
                      unsaleable?, depleted }
InventoryLotState = { id, productId:'hay', quantity, unit:'kg', valueCents,
                      grade?, foragePriceFactor?, storageQuality: {
                        cropId, curingDays, storability, storageLossPct,
                        handlingClass:'forage', moisturePct, storageId,
                        nightlySpoilageOwned: true, ... } }
```

## Gate 2 evidence summary

- Immediate persisted state: present for seeding timing, delay, rain, wet
  baling, cutting pressure (cutIndex), storage spoilage and combustion.
- Missing: no persisted winterkill or stand-thinning mutation.

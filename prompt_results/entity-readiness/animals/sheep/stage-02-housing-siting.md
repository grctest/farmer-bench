# Stage 2 - Housing and siting (best and worst)

**Status: Partially functional (source-verified).** Pasture, paddock rotation,
rest, overstocking penalties and shorn-fleece heat relief are live. A buyer still
gets no pre-purchase siting/heat disclosure, and the engine housing-cap mirror has
no direct buy-side caller.

## Evidence matrix

| Claim | Public surface | Source symbol | Persisted state | Observation | Settlement | Evidence |
|---|---|---|---|---|---|---|
| Housing cap 80 is a real denominator | `buy_livestock`, welfare/heat reads | `src/farmbench/engine/livestock-constants.ts#HERD_HOUSING_CAPS` consumed by `livestock-welfare.ts#herdWelfare`, `livestock-husbandry.ts#ammoniaPpmForHerd`, `livestock-ration.ts#heatFactorForHerd` (densityRatio) | derived | `get_herd_status` welfare band, heat danger | welfare premium at sale | source-verified |
| Buy-side cap mirrors the engine cap | `buy_livestock` | `#HERD_CAPACITY_CAPS` vs `#HERD_HOUSING_CAPS`; drift detector `#divergentHerdCapacitySpecies` has no live caller | n/a | n/a | n/a | source-verified |
| Structure headroom enforced | `buy_livestock`, `move_herd` | `housing.ts#checkHousingCapacity`, `buyLivestock` housing branch | `housing.capacityHead` | `HOUSING_FULL` | none | source-verified |
| Paddock move/rotation/rest | `move_herd`, `rotate_pasture`, `graze_paddock`, `manage_pasture` | `src/farmbench/tools/registry/housing.ts` entries; `grazing.ts#checkRotation`, `#grazePaddock`, `#restPaddockGrowth`, `#PARASITE_DECAY_PER_REST_DAY`, `#advancePaddocksNight` | `herd.paddockId`, paddock rest/forage | paddock readouts | none | source-verified |
| Overgrazing cuts forage and condition | grazing tick | `housing-grazing.ts#stockingDensityAuHa`, `#overstockingConditionPenalty`, `#overstockingMortalityUplift` consumed in `livestock-tick.ts#advanceHerdForTick`; `livestock-tick-helpers.ts#pastureIntake` | `conditionScore`, `forageKgHa` | `get_herd_status` condition | mortality via `settleMortality` | source-verified |
| Shorn fleece is real heat relief | `manage_livestock`, `husbandry_task`, `shear_wool` | `livestock-husbandry.ts#shearReliefActive` (`SHEAR_RELIEF_DAYS=120`), consumed by `livestock-tick.ts#thermalReserveForHerd` and `herdDiscipline` through `heatFactorForHerd` (`shorn` lever, `SPECIES_HEAT_RECOVERY_SHARE.sheep=0.5`) | `care.lastShearYearIndex/Day`, `woolLastShearYearIndex` | heat relief note in notices | none | source-verified |
| Wet/overstocked pen raises strike and disease | fly season | `livestock-husbandry.ts#WELFARE_SPECIES_BANDS.sheep` (`flyStrike 0.4`, `flyMortality 0.001`), `programmePenalties` in the live tick; `predation.ts#checkBarnHygiene` | health, bedding condition | notices "fly control not set" | health/mortality | source-verified |
| Siting/heat disclosed before buying | `buy_livestock` description, `get_livestock_guide` | `livestock.ts#livestockGuide` is dairy-only; `buy_livestock` description mentions housing/fox only | n/a | n/a | n/a | source-verified |

## Trace

Housing/siting has two authorities. The **structure** cap is enforced at purchase and
movement (`checkHousingCapacity`). The **species** cap is enforced only on the buy
side (`HERD_CAPACITY_CAPS`) while the engine copy drives welfare, ammonia and heat
density. Both are 80 for sheep today, but they are separate literals kept in sync
only by a detector with no live caller. Grazing pressure is real: density over the
grazeable acres feeds condition loss and a capped mortality uplift; paddocks rest
and regrow nightly and a herd may only graze the paddock it stands in. Shearing
within 120 days is a genuine heat-intake and flystrike relief.

## Findings

- **SHP-08 (Medium):** no pre-purchase sheep siting/heat/ration disclosure.
  `get_livestock_guide` returns dairy data only; `buy_livestock` says nothing about
  pasture capacity, heat exposure or the copper trap. Fix: parameterise
  `livestockGuide` by `species` and publish, for sheep, pasture stocking density vs
  `SUSTAINABLE_AU_PER_HA`, the 32 C heat onset, `shearReliefActive`, and the
  `mineral-mix` prohibition.
- **SHP-11 (Low):** `divergentHerdCapacitySpecies` has no live caller, so the two
  80-head maps could drift silently. Fix: call it from the catalog check (or a
  startup assertion in `buildCatalogBundle`) and fail closed on a mismatch.

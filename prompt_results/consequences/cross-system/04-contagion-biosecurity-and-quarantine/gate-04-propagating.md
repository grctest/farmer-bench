# Gate 04 — Propagating

## Verdict

**Partial** (source-verified). Pen-level SEIR keeps exposure inside its own pen and rolls prevalence up to the herd health/mortality path; movement evasion can expose a contacted avian flock; material-vector and lot holds reach the sale gate. Neighbour-herd spread is only a probabilistic introduction multiplier, and event outbreaks do not propagate.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool / action and schema | `manage_livestock action=movement` (`unreported`, `toPremisesId`), `manage_livestock action=feed` (`inventoryLotId`), `manage_livestock action=report_disease`, `manage_bees` harvest/treat; schemas in tool registry entries. |
| Registration and availability predicate | Livestock actions require `state.livestock.length > 0`; movement and feed in `M/A/E`; harvest honey requires evening. |
| Handler | `movementFollowup` (`src/farmbench/tools/livestock/registry-livestock-followups.ts:145`, evasion spread at `:290-330`); `feed` path (`src/farmbench/tools/livestock/registry-livestock.ts:1010-1040`); `harvestApiaryHoney` (`src/farmbench/tools/livestock/registry-apiary-harvest.ts:55`). |
| Engine mutation | `advanceAnimalsSeir` with per-cohort `penPressure` (`src/farmbench/engine/livestock-detail-tick.ts:343-380`; `src/farmbench/engine/livestock-cohorts.ts:560-625`); `penSeirPrevalencePct` rollup (`src/farmbench/engine/livestock-detail-tick.ts:72`); `neighbourIntroductionMultiplier` (`src/farmbench/engine/livestock-disease.ts:466`); `transferMaterialVectorExposure` (`src/farmbench/engine/livestock-movements.ts:648`); `honeyLotHoldUntilTick` stamped onto the harvest lot (`src/farmbench/tools/livestock/registry-apiary-harvest.ts:265-268`). |
| Scheduler / Night caller | `advanceHerdDetail` inside `advanceHerdForTick` (`src/farmbench/engine/livestock-tick.ts:1960-2024`); `advanceHerdDisease` uses `neighbourIntroductionMultiplier` (`:1155-1166`). |
| Persisted state | `HerdState.individuals[].healthStatus`, `cohortId`; `HerdState.disease.withinHerdPrevalencePct`; `healthEpisodes`; `materialVectorEpisodeIds`; `InventoryLotState.lotHoldUntilTick`, `residueTestResult`; `apiary[].honeyWithdrawalUntilTick`. |
| Observation / alert | `HERD_PREVALENCE` notice (`src/farmbench/engine/livestock-tick.ts:1216`); `MATERIAL_VECTOR_EXPOSURE` notice (`:2001`); `EVASION_SPREAD` notice (`src/farmbench/tools/livestock/registry-livestock-followups.ts:318`); `HERD_INFECTION` notice (`src/farmbench/engine/livestock-tick.ts:1168`). |
| Recovery action | Treat and isolate the affected pen/cohort; `manage_livestock action:treat` supports `animalIds`/`cohortId` scope (`parseAnimalScope`), `manage_livestock action:depopulate`, `husbandry_task action:dispose`. |
| Buyer / disposal gate | `livestockSaleGate` reads herd `disease` and material episodes; `sharedOutletLotBlock` and `apiarySaleBlocked` read lot-level holds. |
| Ledger / NAV settlement | `settleMortality` → `updateLivestock` → `removeHeadAndValue`; `settleHerdBookValue`; no special spread ledger. |
| Exact source symbols | `advanceAnimalsSeir`, `penSeirPrevalencePct`, `withinHerdIncidencePct`, `neighbourIntroductionMultiplier`, `transferMaterialVectorExposure`, `activeMaterialVectorEpisode`. |
| Evidence class | `source-verified` |

## Spread-path assertions

- **Pen isolation** — `advanceHerdDetail` initialises every cohort's pressure to 0 and gives `firstPen = 0.9` only on a new herd infection; `advanceAnimalsSeir` reads only the animal's own `cohortId` pressure (`src/farmbench/engine/livestock-cohorts.ts:571-576`). Clean pens see 0.
- **Herd rollup** — `advanceHerdForTick` replaces aggregate prevalence with `penSeirPrevalencePct` whenever a detail seam exists (`src/farmbench/engine/livestock-tick.ts:1190-1204`), so the single health/mortality path prices the pen result.
- **Cross-herd** — `neighbourIntroductionMultiplier` (`src/farmbench/engine/livestock-disease.ts:466`) adds a bounded uplift (cap 1.5) to the next infection draw; it does not itself stamp disease on a neighbour or record a transmission edge.
- **Movement evasion** — an unreported HPAI avian movement imposes a `HerdDiseaseState` with `severity: 0.6`, `daysRemaining: REPORTABLE_STANDSTILL_DAYS` and `quarantined: true` on one contacted avian flock on the destination premises (`registry-livestock-followups.ts:300-325`).
- **Material vector** — `resolveMaterialVectorExposure` reads the herd's active `feedLot`/`feedQuality.sourceId` and the persisted inventory lot, not a caller verdict.
- **Apiary** — `harvestApiaryHoney` stamps the colony's `honeyWithdrawalUntilTick` onto the minted lot (`registry-apiary-harvest.ts:265-268,362`), and `apiarySaleBlocked` blocks any honey sale while any colony hold is active.

## Propagation gaps

- `livestock_disease` event `diseaseOutbreak` sets `diseaseHealthPenalty`/`diseaseMortality` for a confined herd but does not write `herd.disease`, so it is not visible to the sale gate or to neighbours.
- A purchased herd's `purchase` row does not transmit disease from a source farm; `buy_livestock` has no source-herd health link.


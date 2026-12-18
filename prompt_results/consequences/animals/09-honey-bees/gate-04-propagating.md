# Gate 4 - Propagating

Prompt `09-honey-bees` | Evidence: **source-verified** | Runtime: **not probed**

A real path must carry colony damage to nearby colonies, crops needing pollination, neighbour
beekeepers, buyers, spray work orders and shared labour.

## Trace tuple

- **Tool/action and schema**: `manage_bees` (spray-day tick, contract actions),
  `manage_sprayer` (`notify` pollinator notice), `spray_field` work orders.
- **Registration and availability predicate**: `manage_bees` always admitted; spray tools
  phase-gated by the scheduler.
- **Handler**: `bees.ts#createApiarySystem` reads `state.workOrders`, `state.apiarySeams`,
  `state.neighbours`; `sprayer-hygiene.ts#notifyPollinators` writes the notice.
- **Engine mutation**: drift health loss, `BEEKEEPER_FALLOUT` notice and
  `recordNeighbourComplaint`; herd `healthPct` loss from `assessHiveSiting`; crop pollination
  through `pollinationFactor`; contract delivery moves beekeeper standing.
- **Scheduler/Night caller**: apiary slot every phase; agronomy slot applies pollination at
  flowering and zoned harvest; spray order status read in the same tick.
- **Persisted state**: `lastDriftExposureOrdinal`, `driftExposureFactor`, neighbour
  `standing`, herd `healthPct`, crop stand quality/pollination, `buyerStanding`,
  contract `bloomSpray`/`sprayOrderId`.
- **Observation/alert**: `HIVE_STOCK_HAZARD`, `HIVE_WATER_HAZARD`, `BEEKEEPER_FALLOUT`,
  `APIARY_CONTRACT_CANCELLED`, apiary alerts; crop explain block `pollinationPct`.
- **Recovery action**: `notifyPollinators`, reposition away from spray/lanes, cancel contract.
- **Buyer/disposal gate**: honey buyer channel; hive sale.
- **Ledger/NAV settlement**: standing cents in the NAV bucket; crop yield at harvest.
- **Exact source symbols**: `bees.ts#beesDriftExposureFactor` (exported
  `beeDriftExposureFactor`), `#pollinationFactor`, `#effectiveHives`, `#rentedHivesForField`;
  `apiary-quality.ts#beekeeperFallout`, `#assessHiveSiting`;
  `community.ts#recordNeighbourComplaint`, `#postCustomWorkStanding`;
  `agronomy-field-weather.ts#canonicalPollinationFactor`;
  `crop-completion-harvest.ts#harvestPollinationValueFactor`;
  `crop-zone-commit.ts#settleZonedHarvest`.
- **Evidence class**: source-verified.

## What actually propagates

| Coupling | Live path | Verdict |
|---|---|---|
| Spray work order -> colonies | Active/complete-this-tick spray order sets `sprayFieldId`; `beeDriftExposureFactor` geometry + `spray_drift_exposure_probability` 0.1 per colony per day; health -5; beekeeper complaint (12 standing points each) and `BEEKEEPER_FALLOUT`. A pollinator notice suppresses the complaint (`coordinated`). | **Implemented.** |
| Colonies -> herds | `stock_route`/`water_point` siting costs `herdHealthPerDay/4` from **every** herd's health (no spatial herd lookup). | **Implemented, but not localized.** |
| Colonies -> crops | `effectiveHives` + `rentedHivesForField` feed `pollinationFactor` at whole-field flowering, zoned harvest, and the harvest explain read; pumpkins/soybeans/canola/etc. have published sensitivities. | **Implemented.** |
| Contract -> buyer/beekeeper standing | Delivered contracts call `postCustomWorkStanding` on the nearest `beekeeper` neighbour (the opening catalog ships one). | **Implemented.** |
| Colony -> colony (mites, disease) | Each colony's `miteLevel` grows independently; no draw or state transfer between colonies. Shared effects are only lot commingling at harvest (one lot across colonies) and a shared spray order. | **Not implemented** - the prompt's "spreads to nearby colonies" is refuted. |
| Bloom spray -> honey taint | Drift only deducts 5 health and standing. No path writes `chemicalResidueViolation` or raises `smokeTaintPct` from a spray. Residue is written only by a forced treatment with supers on. | **Not implemented** - honey taint from pesticides is absent (BE-17). |
| Weak/queenless colony -> pollination/contract | `effectiveHives` weights health and placement but **not** queen status; contract delivery accepts any colony with `population > 0 && healthPct > 0`. | **Partial** - queenless hives still pollinate and fulfil contracts (BE-18). |
| Shared labour | `beeChoreWorkerAvailable` gates every chore on an available hand/owner; within the 8-chore cap no worker or owner hours are consumed (only the 900-cent overtime posting after the cap). | **Partial.** |
| Nearby neighbours | Drift complaints and contract standing reach the `beekeeper` neighbour; smoke/taint never moves to neighbours. | **Partial.** |

Result: **PARTIAL** - crop pollination, spray drift/standing and herd interaction propagate;
mite/disease spread between colonies and pesticide honey taint do not exist.

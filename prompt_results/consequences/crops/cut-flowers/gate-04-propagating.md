# Gate 4 — Propagating

Run identity: seed `1`, ruleset `standard`, standard opening, observability `full`, detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365 days. Runtime **not re-probed**.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action and schema | Plant/harvest/hold/sell/fertilise/irrigate tools (`field-work.ts:291,470,589,646`; `storage.ts:2348`; `market-channels.ts:466`), `manage_bees`, `build_structure`/`repair_structure` (`structures.ts:360`, `machinery-repair.ts:502`). |
| Registration / availability predicate | Phase and farm-state filtered from `TOOL_REGISTRY` (`registry.ts:844`, `:969`). |
| Handler | `createAgronomySystem` (`agronomy.ts:1256`), `advanceAllZones` (`crop-zones.ts:851`), `advanceZoneTick` (`crop-zones.ts:686`), `refinedRotationQualityFactor` (`crop-quality.ts:643`), `rotationPathogenPressure` (`crop-quality.ts:1722`), `flowerCoolingGate`/`flowerCoolerCapacityGate` (`infrastructure-assets.ts:435,506`), `pollinationFactor` (`bees.ts:688`), `postFlowerCutLabour` (`labor.ts:253`). |
| Engine mutation | Field quality product (`phenology.ts:700-828`); zone quality product (`crop-zones.ts:800-830`); cooler-held lot setpoints (`storage.ts:1826-1843`); demand settlement keyed by crop/day (`flower-enterprise.ts:496-500`); cut labour posting keyed by crop/year/cut/scope (`labor.ts:217-225`). |
| Scheduler / Night caller | Agronomy pass per phase (`agronomy.ts:1256`), Night storage pass (`:2196`), Night flower notices (`labor-system.ts:534`), cooler cost (`market-system.ts:551`). |
| Persisted state | Field and zone history (`fieldHistory`, `zoneHistories`, `priorCropHistory`), cooler load, `flowerDemand.settlements`, `flowerCutLabour.postings`, worker pay accrual. |
| Observation / alert | `rotationPathogenPressure` in `get_field_status` (`observability.ts:689-695`), cooler alerts (`observe-alerts.ts:2666-2705`), enterprise cull share and headroom (`flower-enterprise.ts:917-923`, `:948-967`). |
| Recovery action | Rotate to a non-host, add/rent hives, sell to free cooler capacity, repair the cooler, hire a cutter or buy gloves. |
| Buyer / disposal gate | All outlets read `persistedFlowerSaleGrade` (`flower-quality.ts:235-250`); cooler failure forces cull at settlement (`infrastructure-assets.ts:554-576`). |
| Ledger / NAV settlement | Cooler cost allocation (`flower-enterprise.ts:350-368`), cut wages, sale cash, disposal loss. |
| Exact source symbol | `crop-quality.ts#ROTATION_PATHOGEN_HOST_GROUPS` (`:1652`, `cut_flowers: 'sclerotinia'` at `:1669`); `crop-quality.ts#rotationPathogenPressure`; `infrastructure-assets.ts#flowerCoolerLoadBunches`. |
| Evidence class | source-verified; committed-artifact for the host-group table. |

## Real propagation paths (pass)

- **Shared-cooler contention.** `flowerCoolerLoadBunches` sums every held flower lot in the structure (`infrastructure-assets.ts:401-415`); the capacity gate refuses a lot that would overflow (`:506-548`), so holding one cut constrains the next. A cooler failure (`condition <= STRUCTURE_FAILED_CONDITION_PCT` or asset failed) makes every held lot read `no_cooler` in the Night decay (`crop-quality.ts:1296-1308`).
- **Shared florist headroom.** Settlements are summed per crop/year (`flower-enterprise.ts:454-467`), so one sale reduces the cap available to the next on the same day/season, and the once-key `${yearIndex}:${cropId}:${day}` blocks a second settlement (`:496-500`).
- **Cutting crew.** `postFlowerCutLabour` charges the worker's daily shift (`labor.ts:304-318`) and keys postings so two fields/zones cannot dedupe into one posting (`:217-225`); a missing crew or PPE refuses the cut on the whole-field path (`crop-completion.ts:1518-1541`).
- **Rotation pathogen pressure on whole-field stands.** `ROTATION_PATHOGEN_HOST_GROUPS.cut_flowers = 'sclerotinia'` (`crop-quality.ts:1669`) and `rotationPathogenPressure` counts prior same-host entries (`:1722-1734`); `refinedRotationQualityFactor` multiplies `1 - 0.08 × pressure` into management quality (`:675`), consumed by the whole-field agronomy advance (`agronomy.ts:2038-2046`). A prior `dry_bean`/`sunflower`/`sunflower_flowers` season therefore lowers a successor cut-flower stand through the same table.

## Broken propagation

1. **Zone stands receive no rotation pressure.** The zone advance passes no `managementQuality` (`agronomy.ts:2124-2170`), so `refinedRotationQualityFactor`, `zonedRotationPenaltyFactor` and `ROTATION_PATHOGEN_HOST_GROUPS` never reach a zoned cut-flower stand. This is the default field layout. See F1.
2. **Bees/hives never reach grade.** `pollinationFactor` adjusts only `biologicalYieldPerAcre` (`phenology.ts:818-824`), it is not computed for zones, and `evaluateFlowerQuality` has no pollination input (`flower-quality.ts:56-130`). An apiary failure cannot lower the florist grade. See F6.
3. **Whole-field lots are insulated from cooler failure.** Their stamped holding setpoints have no `storageStructureId` (`crop-completion.ts:1542-1549`), so a cooler breakdown does not change their decay mode, and `flowerLotHoldingFailed` returns false for them (`infrastructure-assets.ts:554-576`). See F2.

## Verdict

**Partially functional.** Cooler capacity, florist headroom, crew hours and whole-field rotation pressure propagate through real callers. Zone-level rotation/water/nutrient/pollination propagation and the whole-field cold-chain propagation are missing.

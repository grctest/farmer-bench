# Gate 4 — Propagating

Re-verified against the current checkout on the audit date. **Verdict: Partially functional (source-verified).**

Failure paths do propagate to neighbouring fields, shared bins, buyers and the
apiary, but one host-group path does not feed the in-season infection pressure.

## Trace tuple

| Link | Evidence |
|---|---|
| Public tool/action & schema | `field_work`, `manage_bees`, `manage_storage`, `sell_*`, `get_field_status`. |
| Registration & availability predicate | `registry.ts`; apiary tools appear with apiary/crop domain; `sell_product` redirects crop lots to sale channels. |
| Handler | `registry-work-order-planting.ts` (rotation warnings), `registry/observability.ts` (`get_field_status`), `registry/market-channels.ts`. |
| Engine mutation | `crop-quality.ts#rotationPathogenPressure` / `#rotationWeedPressure`; `field-history.ts`; `soil.ts#advanceWeedSeedbank`; `market-system.ts` bin mixing; `bees.ts` hive service. |
| Scheduler / Night caller | `tick.ts#runTick`; `market-system.ts` Night shrink; `bees.ts#createApiarySystem`. |
| Persisted state | `field.fieldHistory[]`; `field.weedSeedbank`; `field.cropStand.qualityHistory`; `inventory` bin membership (`storageStructureId`) and `storageQuality`; `apiaryContracts`/`apiarySeams`. |
| Observation / alert | `get_field_status` rotation in `observability.ts:728-735`; `fieldDecisionProjection`; head-rot alert; `binMixingSpreadPct`/`SILO_HEATING` notice. |
| Recovery action | Rotate host crop (interval 2), spray fungicide, clean/prep bins, move hives. |
| Buyer / disposal gate | Grade ceiling `US No. 2`/`sample` at all outlets via `settledLotPriceCents`. |
| Ledger / NAV | Management-quality penalty reduces yield; lot grade reduces price; bin mixing/silo heating reduce inventory. |
| Source symbols | `crop-quality.ts#ROTATION_PATHOGEN_HOST_GROUPS`, `#rotationPathogenPressure`, `#diseaseIntervalInoculum`, `#refinedRotationQualityFactor`; `crop-zones.ts#cropWeatherStress`; `pests.ts#sclerotiniaDiseasePressure`; `bees.ts#effectiveHives`, `#rentedHivesForField`; `storage-logistics.ts#binMixingSpoilageShare`. |
| Evidence class | source-verified |

## Propagation paths (live)

- **Host group → rotation fitness.** `ROTATION_PATHOGEN_HOST_GROUPS.sunflower =
  'sclerotinia'` groups dry bean, canola and sunflower. A preceding dry bean
  raises `rotationPathogenPressure`, which multiplies `managementQuality` by
  `1 − 0.08·p` (`refinedRotationQualityFactor`), lowering yield potential.
  `diseaseIntervalInoculum` also uses the host group at planting
  (`registry-work-order-planting.ts:380`).
- **Weed seedbank.** `advanceWeedSeedbank` persists a seedbank, `weedStageFromSeedbank`
  feeds pest quality, and `mechanicalSeedbankAfter` charges a mechanical pass.
- **Shared bins.** `binMixingSpoilageShare` uses the live moisture spread
  between co-located lots; `siloHeatingRiskLots` is bin-level.
- **Hives.** `effectiveHives` counts all unreserved, healthy colonies and
  `rentedHivesForField` adds contracted colonies seamed to a field; removing or
  moving a colony changes the pollination factor of every field.
- **Buyers.** A `sample` grade/`birdDamagePct`/`diseasePressure` persisted on the
  lot is read by `settledLotPriceCents` (all outlets), so the loss travels to
  spot, direct, crush and IP settlement.

## Propagation gap

`crop-zones.ts#cropWeatherStress` builds the season inoculum as
`(field.fieldHistory ?? []).filter(record => record.cropId === stand.cropId).length / 3`
(`crop-zones.ts:2088-2096`). A preceding `dry_bean` is **not** counted, so the
shared Sclerotinia inoculum does not raise the in-season `infectionPressure`
that `sclerotiniaDiseasePressure` / `sclerotiniaHarvestSettlement` consume.
Neighbour-field spread is therefore only a rotation-quality (`−8%·p`) effect,
not a head-rot pressure effect. This is recorded as Finding F6.

# Gate 4 — Propagating (`sunflower_flowers`)

Verdict: **Partial** (source-verified; runtime not re-probed). Real coupling exists to the hive,
the sclerotinia rotation group, the shared cooler, the cutting crew and the florist headroom;
the sclerotinia harvest-timing grade is not consumed by the flower path (F6), and cooler
capacity is bypassable (F1).

## Trace tuple

- **Public tool/action and schema.** `manage_bees`, `plant_field` (rotation read),
  `manage_storage action=hold_flowers`, `settle_florist_demand`, `sell_direct`, `end_day`.
- **Registration/availability predicate.** `manage_bees` appears with the apiary domain;
  rotation is read at plant completion; the cooler/florist tools are core.
- **Handler.** `tools/livestock/apiary.ts#apiaryToolEntries`;
  `crop-completion.ts#applyPlantCompletion`; `storage.ts#holdFlowers`;
  `diversification.ts` (`settle_florist_demand`); `market-channels.ts`.
- **Engine mutation.** `pollinationFactor` folds into the stand's daily quality product;
  `refinedRotationQualityFactor` folds pathogen pressure into planting fitness;
  `flowerCoolerLoadBunches`/`flowerCoolerCapacityGate` read shared cooler occupancy;
  `postFlowerCutLabour` shares the operator shift cap; `flowerDemandHeadroom` shares the cap.
- **Scheduler/Night caller.** `agronomy.ts` (pollination at flowering, lines 1401-1412;
  rotation at planting); `scheduler/index.ts`; `labor-system.ts:534`.
- **Persisted state.** Stand quality history, `floweringHotDays`, field history,
  `flowerCutLabour.postings`, `flowerDemand.settlements`, cooler inventory links.
- **Observation/alert.** `pollinationPct` in `harvestExplainView`; hive coverage read in
  `fieldDecisionProjection`; rotation factors in field status; cooler capacity alert;
  `flowering-heat` alert.
- **Recovery action.** Place/hire hives, rotate out of the host group, free cooler capacity,
  hire more cutters, sell through another channel.
- **Buyer/disposal gate.** Florist/cull channels and the annual cap.
- **Ledger/NAV settlement.** Hive cost, cut wages, channel revenue.
- **Exact source symbols.** `bees.ts#CROP_POLLINATION` (618-639),
  `#POLLINATION_EFFECT_SENSITIVITY` (594-600), `#pollinationFactor` (688);
  `crop-quality.ts#ROTATION_PATHOGEN_HOST_GROUPS` (1652-1677),
  `#rotationPathogenPressure` (1722), `#sclerotiniaTimingGrade` (2092);
  `infrastructure-assets.ts#flowerCoolerCapacityGate` (506);
  `labor.ts#postFlowerCutLabour` (253);
  `flower-enterprise.ts#floristDemandCapBunches` (430).
- **Evidence class.** source-verified; committed-artifact for the catalog rows.

## Propagation paths (source-derived)

- **Hive.** `sunflower_flowers` is `[0.5 hives/ac, sensitivity 0.5]`, so
  `factor = 1 + 0.15×0.5×(2×coverage×forage − 1)`, clamped to 0.925–1.075, applied only while
  the stand is `flowering`. Coverage is `min(1, effectiveHives/(acres×0.5))`. The gain is real
  but bounded to ±7.5 % of that cut's yield.
- **Sclerotinia rotation.** `sunflower_flowers` is in the `sclerotinia` host group with
  `sunflower`, `dry_bean` and `cut_flowers`; `rotationPathogenPressure` feeds
  `refinedRotationQualityFactor` (`factor *= 1 − 0.08 × pressure`, clamped overall to
  0.72–1.05). No bushel alias was found: the flower row has its own catalog entry, Ky, heat
  rule and hardiness.
- **Adjacent fields.** Adjacency alone spreads nothing: off-farm spread is out of scope
  (`OFF_FARM_SPREAD_SCOPE`/`offFarmSpreadPolicy`); a shared uncleaned sprayer is the real
  cross-field path, as for other crops.
- **Shared cooler.** Capacity is 2,400 bunches on one structure; every held lot counts toward
  `flowerCoolerLoadBunches`. A failed cooler applies `flowerCoolerSpoilageFactor` ×1.25 to every
  linked lot and forces `cull` at `settleFloristDemand` for each.
- **Cutting crew.** The hand-harvest requirement and `postFlowerCutLabour` draw on the same
  worker day and daily shift cap as other chores; two cuts cannot exceed it.
- **Florist headroom.** One annual cap per crop (`120–480` bunches) is consumed by every
  settlement; `florist_direct` direct sales use a separate daily counter.

## Per-entity verdicts

| Sub-entity | Immediate damage | Delayed degradation | Propagation | Persistence | Observation | Paid recovery | Valuation/refusal | Settlement |
|---|---|---|---|---|---|---|---|---|
| Crop | Yes | Yes | Yes — hive, rotation | Partial | Yes | Yes | Yes | Yes |
| Stand | Yes | Yes | Yes — crew/heat | Partial | Yes | Yes | Yes | Yes |
| Bunch lot | Yes | Yes | Partial — shared cooler only | Yes | Yes | Yes | Partial (F7) | Yes |
| Rotation/outlet | Yes | Yes | Partial — grade seam missing (F6) | Yes | Yes | Yes | Yes | Yes |

## Notes

- No flower-to-flower disease contagion on stored lots exists; co-storage coupling is the shared
  cooler condition, not a flower mold model. The greenhouse mold anchor
  (`greenhouseDiseaseFactorForDay`, `MOLD_HUMIDITY_THRESHOLD`) has no flower caller.
- The pollination shortfall is not alerted (F10); only `pollinationPct` and the heat/spray
  readouts disclose it.

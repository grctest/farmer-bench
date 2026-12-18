# Gate 1 — Triggerable and reachable (cherry)

Verdict: **Partial.** Technical reachability: pass. Economic reachability on the shipped opening:
fail. Evidence: source-verified; no runtime probe.

Run identity: seed 1, `standard`, observability `full`, livestock detail `herd`, perturbation
`baseline`, difficulty `standard`, stance `pragmatist`, 365 days (730 for multi-year claims),
`realism_v1` where weather seams matter. Runtime **not re-probed**.

## Trace tuple

| Required item | Cherry block evidence |
|---|---|
| Public tool/action and schema | `establish_perennial_block` (closed schema: fieldId/field_id, cropId/crop/crop_id, trainingSystem/training_system, dry_run); `prune_perennial_block`; `thin_perennial_fruit` (cropLoadPct); `harvest_perennial_block`; `sell_perennial_fruit` (no hand-written schema; generated from lotId/lot_id); `record_block_yield` (yieldScore); `remove_perennial_block`; reads `get_perennial_profiles`, `get_perennial_status` |
| Registration/availability predicate | `perennialBlockToolEntries` spread into `TOOL_REGISTRY` (`src/farmbench/tools/registry.ts:159`). Entries carry no `available`/`prerequisite` gate; phase `M/A/E` for mutations, `*` for the two reads. `cherry` passes `isPerennialCropId` (`perennial-blocks.ts:264-266`); it is absent from `CROP_IDS` (`catalog/schemas.ts:44-62`) |
| Handler | `src/farmbench/tools/registry/perennial-blocks.ts#perennialBlockToolEntries` (establish 201-236, prune 271-293, thin 333-355, harvest 390-419, sell 431-438, record 474-502, remove 537-549, profiles 562-606, status 619-704) |
| Engine mutation | `establishBlock` 398-509; `pruneBlock` 512-563; `thinFruit` 566-609; `applyBlockWork` 612-645; `harvestBlock` 962-1118; `sellPerennialFruitLot` 1125-1248; `removeBlock` 1325-1463 |
| Scheduler/Night caller | No scheduler work order for blocks (synchronous tools with owner hours). Night caller: `winterInjuryStampedField` from the agronomy tick, `src/farmbench/engine/agronomy.ts:1370`, one Night pass per day |
| Persisted state | `FieldState.perennialBlock` (`PerennialBlockState`, `state/field-state.ts:292-303`, augmented in `perennial-blocks.ts:34-91`); structure `PERENNIAL-<fieldId>` in `state.structures`; `FRUIT-<fieldId>-<year>` in `state.inventory`; field `lastPerennialHarvestYearIndex`/`lastPerennialRemovalYearIndex`; `fieldHistory` row on removal |
| Observation/alert | `perennialBlockView` 1524-1602; `perennialBlockAlerts` 1648-1785 (`perennial:prune:<fieldId>`, `perennial:thin:<fieldId>`, `perennial:frost:<fieldId>`, `perennial:disease:<fieldId>`, `perennial:harvest:<fieldId>`); `perennialPaybackAlerts` (`observe-alerts.ts:1112-1143`); fan-in `observe-views.ts:5049-5050`; `get_perennial_status` registry 619-704 |
| Recovery action | Paid prune (clears frost injury, re-opens season), paid thin (sets load), harvest, sell, `remove_perennial_block` (capital exit) |
| Buyer/disposal gate | `sellPerennialFruitLot` grade refusal `QUALITY_REFUSED` (`FRUIT_REFUSED_GRADES = ['sample']`), lien guard `SALE_REQUIRES_LIEN_RELEASE`, `INSTANT_SALE_ONLY`, `INVALID_SALE`; paid `disposePerennialFruitLot` 2,500¢ |
| Ledger/NAV settlement | Establishment: equipment debit / cash credit; care: labor debit / cash credit; sale: cash debit / crop_sales credit; disposal: losses debit / cash credit; removal: cash debit / equipment credit at worn resale. NAV: structure bucket + condition write-down (`scoring.ts:431-458, 790-796`), inventory lot, cash |
| Exact source symbol | `PERENNIAL_PROFILES.cherry` (`perennial-blocks.ts:162-177`), `establishBlock`, `harvestBlock` |
| Evidence class | source-verified |

## Reachability analysis

- **Tool reachability (pass).** All nine entries exist in the registry and the dispatcher admits them in
  `M/A/E`; `get_perennial_*` are `*` reads. `plant_field` is the only annual door and refuses a block
  field with `PRECONDITION_FAILED` / `BLOCK_FIELD_OCCUPIED` / enabling `remove_perennial_block`
  (`tools/registry/field-work.ts:309-319`), so the block identity cannot be confused with an annual crop.
- **Establishment affordability (fail on the shipped opening).** `establishBlock` refuses when
  `state.finance.cashCents < costCents` (`perennial-blocks.ts:435-438`). Standard opening cash is
  10,000,000¢ (`engine/scenario.ts:82`) and the operating line is 5,000,000¢ (`:83`). One 40-ac cherry
  block at `open_center` costs 40 × 2,000,000 = 80,000,000¢ (minimum training factor 0.92 →
  73,600,000¢). The cheapest parcel that could become a field is 35 ac (`catalog/data/parcels.json`,
  `crp_ready_strip_35`), i.e. 70,000,000¢. The lender borrowing base is 60% of eligible collateral
  (grain receipts, id'd livestock, prepaid inputs, insured growing crop, owned-land equity)
  (`lender.ts:313-341`), which cannot bridge a ~55,000,000¢ gap on the opening farm: even advancing
  60% against the entire opening NAV (35,110,638¢, `docs/reference/scripted-year-baseline.json`,
  committed-artifact) would add only ~21,066,383¢ to the 10,000,000¢ cash. Result:
  `INSUFFICIENT_FUNDS`, so no cherry block can exist in a standard benchmark run without first
  accumulating multi-decade profits.
- **Bearing reachability (fail inside horizon).** `harvestBlock` requires
  `age = yearIndex − establishedYearIndex + 1 ≥ 5` (`perennial-blocks.ts:980-981`), so the first
  possible cherry harvest is year index 4, i.e. ≥ 1,461 days after opening. It is unreachable in
  both 365- and 730-day audited runs.
- **Frost/winter exposure (pass, one seam).** The Night agronomy pass stamps persisted injury through
  `winterInjuryStampedField` (`agronomy.ts:1370`) using `FROST_CROP_HARDINESS_C.cherry = -2`
  (`weather.ts:81`) and the provisional list (`water-rights.ts:1280-1288`). The block-aware harvest
  gate `frostHarvestGateForField` (`water-operations.ts:810-842`) has **no live caller**, so it does
  not gate `harvest_perennial_block` (finding C3).
- **Removal reachability (pass).** `remove_perennial_block` is reachable once a block exists; the
  block structure cannot be sold through `sell_structure` (`tools/registry/structures.ts:51-72`),
  and it can be pledged as collateral (`lender.ts:706-741`), so the lien branch is reachable in
  principle.

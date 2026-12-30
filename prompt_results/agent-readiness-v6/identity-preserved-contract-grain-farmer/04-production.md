# Stage 4 — Production

**Verdict: Partially functional (source-verified).** Planting under a signed contract, staged nitrogen/protein generation and spray/hygiene are implemented and wired to real work-order completion. The cleanout arm of the same identity system is not reachable from the production tools: the only cleanout stamps written for planters/combines are either refused by the hygiene tool or ignored by the identity reader.

Evidence provenance: seed `static-audit-2026-12-28`, rulesetId `realism_v1`, opening scenario canonical default, 365-day horizon. No runtime probe.

## Evidence matrix

| Requirement | Anchor | Evidence | Result |
|---|---|---|---|
| Plant with contractId, seedLotId, machine, operator | `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder` (line 668) | `programmeIdForContract` + `seedSkuGateMet`; seed consumed on bind | Pass |
| Seed inventory gate | `input-market.ts#requireSeedInventoryForPlantOrder` (1420) | `INSUFFICIENT_INVENTORY` names `order_input` | Pass |
| Work-order completion | `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` (1743) | plant completion writes stand; scheduler consumes seed once | Pass |
| Staged N and protein | `fertilise_field` → `crop-operations.ts#applyFertilizerWorkOrder` (line 621) | accumulates `passes`, writes `proteinPct` from `barleyProteinPctFromNitrogen` | Pass |
| Protein formula | `crop-nutrients.ts#barleyProteinPctFromNitrogen` (129) | `9.5 + (effectiveN-60)*0.022`, top-dress 1.6 / side-dress 1.2, 7–16% clamp | Pass |
| Malting N guidance | `observability.ts#get_malting_n_guidance` (2292) | response surface, rate band, germination from seed lot | Partial — schema omits `field_id` (F25-11) |
| Spray / label gates | `field-work.ts#spray_field` → `registry-work-orders.ts#createSprayWorkOrder` (2001) → `crop-operations.ts#applySprayWorkOrder` (1384) | label/changeover gates and residue settlement exist | Pass |
| Sprayer hygiene | `sprayer-hygiene.ts#manage_sprayer` (48) → `engine/sprayer-hygiene.ts#registerSprayer` (226) / `cleanSprayer` (639) | registers only sprayer-capability machines | Pass for sprayers; **cannot register planter/combine** |
| Implement cleanout | `machinery-logistics.ts#cleanImplementToolEntry` (order 69.5) | stamps `state.machinery.machines[].lastCleanout{Year,Day}` | Pass as machinery mechanic, but not read by identity (F25-02) |
| Cleanout evidence for identity | `markets-specialty.ts#deriveIdentityRecord` (289) | reads only `hygieneFor(state).machines` | **Fail (F25-02)** |

## Trace

### `plant_field` / `createPlantingWorkOrder`

- **Provider schema:** includes `field_id`, `crop_id`, `seed_lot_id`, `seed_units`, `contract_id`, `variety`, `machine_id`, `operator_id`, zone scope keys.
- **Registration / availability:** `field-work.ts`, order 11, phase `*`; provider-visible; available at opening.
- **Handler:** resolves the catalogue crop, seed rate/products, field, optional `contractId`. With a signed contract, `programmeIdForContract` resolves the programme and `seedSkuGateMet` rejects a disallowed SKU (`UNKNOWN_PRODUCT`).
- **Bound vs queued:** `maybeActivateCropWorkOrder` binds a machine/operator when supplied; only a bound order calls `consumeSeedInventoryForPlantOrder` (seed leaves inventory once). A `QUEUED` order keeps its seed until the scheduler binds it (`engine/scheduler/index.ts` line 1466).
- **Engine mutation:** work order (`plant_crop`), stand via `applyPlantCompletion` (`phenology.createCropStand`), seed inventory, seed expense ledger entry, field history.
- **Observation:** `SEED_INVENTORY_SHORTAGE` alerts on active un-consumed orders; field stand/status.
- **Ledger/NAV:** seed expense (`seed` debit / `inventory` or `cash` credit); growing crop carries in NAV.
- **Exact symbols:** `createPlantingWorkOrder`, `requireSeedInventoryForPlantOrder`, `consumeSeedInventoryForPlantOrder`, `applyCropWorkOrderCompletion`.
- **Evidence class:** `source-verified`.

### `fertilise_field` and malting protein

- **Registration:** `field-work.ts`, order 16, phase `M/A/E`; `createFertilizerWorkOrder`.
- **Handler/completion:** `applyFertilizerWorkOrder` (`crop-operations.ts` ~540–685) consumes N inventory, posts `fertilizer`/`inventory`, and for a barley stand writes `field.proteinInputs`: each pass `{rateLbAc, timing}`; `proteinPct = barleyProteinPctFromNitrogen({nitrogenRateLbAc: effectiveN, soilNSupplyLbAc})` where `effectiveN` sums `rate × timingUplift`. Soil supply is latched from the first pass to avoid double counting the rising soil pool.
- **Harvest effect:** `maltingBarleyHarvestSettlement` (`crop-completion-harvest.ts` line 373) reads `field.proteinInputs.proteinPct`, `harvestMoisturePct`, germination and cumulative quality; `maltingBarleyQuality` (`crop-quality.ts` 2114) accepts only protein 9–12.5%, moisture ≤13.5%, germination ≥95% and quality ≥0.75; missing protein inputs => grade `feed` with factor 0.7 and no protein spec.
- **Observation:** `get_field_status` and `get_malting_n_guidance` expose the response surface and current persisted protein inputs.
- **Ledger/NAV:** fertilizer expense; inventory decrement; no direct revenue.
- **Evidence class:** `source-verified`.

### `get_malting_n_guidance` schema gap (F25-11)

- Handler reads `fieldId`/`field_id` and, when present, computes `soilNSupplyLbAc` from `field.soil.nitrogenKgHa` (`kgHaToLbAc`). Without a field it falls back to 20 lb/ac.
- Exported provider schema (verified from `exportToolSchemas`) is: `action`, `days`, `fromDay`, `grainLotId`, `inventoryLotId`, `limit`, `lot_id`, `mineralLotId`, `mode`, `proteinLotId`, `rate_card_id`, `seed_lot_id`, `sourceLotId`, `toDay`, `yearIndex`, `zone_id`. **`field_id`/`fieldId` is absent.**
- Because the provider schema is closed (`additionalProperties: false`), an agent following the published schema cannot request field-tailored soil-N guidance; the read silently uses the 20 lb/ac default. The `seed_lot_id` path is expressible via `lot_id`.
- **Evidence class:** `source-verified` (module-import schema inspection).

### Spray and hygiene path

- **`spray_field`:** `field-work.ts` order 12.x, phase `M/A/E`; `createSprayWorkOrder` enforces product support, stage, changeover (`UNCLEANED_CHANGEOVER` unless `uncleanOverride`), and label checks; completion `applySprayWorkOrder` settles residue and cost.
- **`manage_sprayer`:** order 93.1, phase `M/A/E`; actions `register`, `clean`, `rinsate`, `notify`, `inventory`, `residue_test`, `status`.
  - `registerSprayer` rejects any machine whose `equipmentId` does not contain `sprayer` (`VALIDATION_ERROR` at `sprayer-hygiene.ts`:245). Opening fleet: `sprayer_pull_60ft` registers; `planter_8row` and `combine_class7` do not.
  - `cleanSprayer` stamps `lastCleanoutYearIndex/lastCleanoutDay` on the hygiene machine record; cost `CLEANOUT_COST_CENTS = 4,000` plus water/disposal as applicable.
- **`clean_implement`:** order 69.5, domain `machinery`; accepts catalogue kinds `tillage`/`planter`; stamps the *machinery* record (`state.machinery.machines[]`), not the hygiene seam.
- **Identity reader (F25-02):** `deriveIdentityRecord` builds the set of machine ids bound to `plant_crop`/`harvest_crop` orders on the field (opening fleet: `planter_8row`, `combine_class7`, or `CONTRACTOR`), then counts only those ids present in `extendedSystems.sprayerHygiene.machines` with a current-year cleanout. The two sets are disjoint in normal play, so `cleanoutHoursLogged` comes only from `preppedBins` (if the lot is in a prepped structure) and `cleanoutHoursRequired` is at least `2 × machineCount + bins`. `cleanoutEvidenceStatus` returns `no_evidence` for zero hours and `short` otherwise; neither is `met`.
- **Consequence:** every IP/malting grain programme lists `cleanout_log` in its required documents, so `specialtyIdentityGates(...).cleanout === false` and settlement returns `IDENTITY_GATES_FAILED`. This is Core-loop blocker F25-02.

## Findings identified in this stage

- F25-02 (Critical): cleanout gate unsatisfiable.
- F25-11 (Medium → reclassified Low/Medium: provider schema omits `fieldId`) — carried in findings as Medium because it removes the only state-specific soil-N input.


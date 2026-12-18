# Stage 5 - Replant execution

Design basis: `lat.md/scheduler.md`, `lat.md/tool-domains.md#Work-order tools`,
`lat.md/spatial-realism.md#Field zones`.

## What works (source-verified)

- `plant_field` accepts `replant: true`
  (`src/farmbench/tools/registry-work-order-planting.ts`, lines 841-884): a stand
  whose stage is `failed` **or** whose `replantRecommended` is true counts as a
  failed stand; without `replant` the tool returns `REPLANT_REQUIRED` with
  `replantEconomics(...)`. With `replant` it books a fresh planting order, and
  `src/farmbench/engine/crop-completion.ts#applyPlantCompletion` (lines 784-804,
  1117-1139) replaces the stand with a new one stamped at the completion day, so
  planting-date fitness, a fresh population factor and a fresh quality product
  all apply.
- Second-pass seed and labour are real: dispatch posts seed expense once per
  bound order (`scheduler/index.ts#runScheduler`), and the replant order consumes
  machine/operator capacity like any other order.
- Zoned replant is routed through `createZonedPlantingWorkOrder`: failed zones
  are plantable (`crop-zones.ts#validateZonePlant`, lines 347-357) and
  `crop-zone-commit.ts` calls `replantZone` for a replant order (lines 867-973).
- The `replant_squeeze` incident playbook
  (`src/farmbench/engine/emergency-response.ts#INCIDENT_PLAYBOOKS`, lines
  137-154) offers paid `get_replant_advice`, `order_seed` and `replant_field`
  actions, charged once through a ledger once-key
  (`respondToIncident`, lines 443-548).

## Gaps for an agent

- Replant quote is wrong in two ways (M7): the seed cost passed as
  `replantCostCentsPerAcre` is the whole-field total
  (`provisionalCropSeedCostCents` multiplies by acres,
  `src/farmbench/engine/crop-valuation.ts` lines 21-37), inflating cost by the
  field's acreage in the comparison; and `replantAssumptionsFor`
  (registry-work-order-planting.ts lines 634-656) falls back to the planted
  `populationFactor` when emerged/target are absent, so a dead stand can quote as
  ~100% surviving and recommend `hold`.
- Incident replant is still field-agnostic (L2): `applyPlaybookAssetEffect`
  (emergency-response.ts lines 191-287) picks the first field with a failed
  stand - the incident carries only `eventId`, never a field - and `order_seed`
  picks the first failed field's crop (or corn) and mints a lot decremented by
  any `seed-replant-` lot. `src/farmbench/engine/water-operations.ts#applyReplantFieldCompletion`
  (lines 844-859) additionally no-ops unless the target is that first failed
  field, while the action has already been charged; it and
  `#replantFieldWorkOrderAlias` (861-877) have no production caller. The minted
  lot is `unit: 'kg'`; no catalog crop's seed rate is in kg (corn/soybean are
  `seeds/ac`, canola/potato `lb/ac`, oats `bu/ac`), so ordinary matching cannot
  consume it. Re-audit correction: an explicitly named `seedLotId` bypasses the
  unit and product checks in `src/farmbench/engine/input-market.ts#seedLotsForPlantOrder`
  (line 1386), so the incident lot can still be consumed as if it were in the
  crop's own seed unit (N5).
- Incident replant does not really recover a stand (L3): it spreads the previous
  stand, keeps `targetPlantsPerAcre`, `emergedPlantsPerAcre`,
  `replantRecommended`, `crustLossPct` and `crustRain48hMm`, cuts
  `populationFactor` by 0.85 and sets `cumulativeQuality` to 0.85
  (emergency-response.ts lines 228-241). The thinned emergent count and the
  replant flag survive, so the trigger can immediately advise another replant.
- `REPLANT_SEED_UNITS` is a flat 100 kg regardless of acres or crop, and the
  stand is reset even when no `seed-replant-` lot exists (L4; the map at lines
  242-246 simply finds nothing).
- Zoned replant feasibility is enforced by a throw at completion, not by a
  booking gate (L9): `crop-zones.ts#replantZone` (lines 1043-1083) throws
  `NO_REPLANT_WINDOW` (not a registered tool code) inside
  `applyZoneDECommit`, which the scheduler rethrows (crop-zone-commit.ts lines
  996-1003) - classified as a harness error. The whole-field replant has no
  feasibility gate at all.
- Redundant planting on an occupied zoned field leaks seed (H2): when no zone is
  plantable, `bookedIds` falls back to all scope zones
  (registry-work-order-planting.ts line 1975), seed is consumed and posted, and
  then the per-zone commit returns early for active stands
  (crop-zone-commit.ts lines 780-793) or throws `ZONE_OCCUPIED` when
  `replant: true` (crop-zones.ts lines 1054-1061).

## Verdict

**Reachable and functional through the normal whole-field planting tool**; the
zoned and incident paths are where execution diverges from the quote and from
the stated intent.

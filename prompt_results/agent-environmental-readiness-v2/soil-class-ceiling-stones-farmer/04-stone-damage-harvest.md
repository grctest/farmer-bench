# Stage 4 — Stone damage and bruise dockage at harvest

> Stones damage work and dock quality at settlement.

## What works

- **Seeded stone load.** `src/farmbench/engine/soil-grading.ts#initialStoneLoadForTexture` derives a 0–3 load from soil texture and a seeded draw; the opening field `F-001` (loam, seed 1) starts at `stoneLoad: 2`.
- **Bruise dockage.** `stoneBruiseDockagePct(load) = round(0.04 * load, 4)`, and `stoneQualityFactor` applies crop sensitivity (`root 1.5×`, `small grain 0.5×`, `pumpkin 0.6×`, `oilseed 0.7×`, otherwise 1) floored at `0.7`. `stoneDockageSensitivityForCrop` and the crop sets `STONE_SENSITIVE_CROPS`, `SMALL_GRAIN_STONE_SENSITIVE_CROPS`, `FRUIT_STONE_SENSITIVE_CROPS`, `OILSEED_STONE_SENSITIVE_CROPS` are the published authority.
- **Damage roll.** `stoneDamageProbability(load) = min(0.3, 0.1 * load)`. At harvest, `crop-completion-harvest.ts` (around line 576) and `crop-zone-commit.ts` (around line 1020) roll the `stones.damage` stream; on a hit the engine posts `repairs/cash` of `8,500 * max(1, load)` cents and reduces combine condition via `withRecomputedResale`. `rockIngestionOutcome` / `applyHarvestDowntime` handle the untrapped rock case.
- **Stone picking.** `stoneCeilingByCrop` publishes the pick ceiling; `src/farmbench/engine/crop-operations.ts` `order.operation === 'stone_pick'` removes one load class (clamped at 0), tramples young stands, and adds wet/frozen compaction. `start_work_order` with `operation:'stone_pick'` creates the order; a below-ceiling pass is refused with `BELOW_STONE_CEILING` before any mutation.
- **Observation.** The field observation exposes `stoneLoad`, `stoneCeiling`, `stoneBruiseRiskPct`, `stoneBruiseDockageShare`, `stoneStrikeOddsPct`, `stoneAfterPick` and `stoneBruiseRiskAfterPickPct`, so the agent can compare the cost of a pick pass before committing.
- **Docs.** `lat.md/enterprise-economics.md` documents the 0–3 load, 0.04/load dockage, 0.1/load damage probability and the four crop sensitivity multipliers. `lat.md/web-client.md` documents the stone-pick pricing in the human UI; `lat.md/scoring.md` includes compaction/stone in the environmental quality bucket.

## Runtime probe (`seed=1`)

- Observation for `F-001` (`seed=1`): `stoneLoad:2`, `stoneCeiling:1` (corn stand absent → default), `stoneBruiseRiskPct:8`, `stoneBruiseDockageShare:0.08`, `stoneStrikeOddsPct:20`, `stoneAfterPick:1`, `stoneBruiseRiskAfterPickPct:4`.
- Direct graded values: load 3, crop potato → `stoneBruiseDockagePct = 0.12`, `stoneQualityFactor = 0.82`, `stoneBruiseRiskPct = 18`, `stoneDamageProbability = 0.3`; same load on corn → `stoneQualityFactor = 0.88` (the corn stand is not in a stone-sensitive set, so the harvest path (`isStoneSensitiveCrop`) passes `stoneLoad: undefined` and no dockage applies).
- `start_work_order {operation:'stone_pick', field_id:'F-001'}` → `OK`, creating a `stone_pick` work order with `status:'proposed'` (the machine/operator args were ignored; the order must be activated separately). On a clean field with load ≤ ceiling the operation is refused before mutation.

## What is broken or missing for an AI agent

### Finding F-04 (Medium) — stone picking is not discoverable

- There is no dedicated stone-pick tool; the only path is `start_work_order` with the undocumented `operation: 'stone_pick'`. Its tool description says only "Create a proposed field work order. Fertilizing requires ..." and never lists `stone_pick`.
- The observation shows `stoneAfterPick` / `stoneBruiseRiskAfterPickPct` but provides no `enablingTool` hint (unlike `limeAdvice.enablingTool`). A text-only agent is unlikely to find the action.
- The starting fleet has no `stone_picker`; buying one is a separate `buy_machine` gate that is not hinted from the observation either.

### Finding F-06 (Medium) — stone dockage is applied twice on the whole-field path and not at all in the zoned value factor

- Whole-field harvest: `crop-completion-harvest.ts` computes `stoneDockage` and multiplies `harvestedQuantity` by `(1 - stoneDockage)` (around line 1512), **and** `gradingFactor = soilGradingQualityFactor({stoneLoad, cropId})` includes `stoneQualityFactor` and multiplies `settledValueFactor`, which scales the lot's value/price (lines ~1001–1452).
  - Example: potato, load 3 → `stoneDockage = 0.18`; quantity × 0.82 **and** price × 0.82 → ~0.672 combined, a 33% hit from a single 12% dockage.
- Zoned harvest: `crop-zone-commit.ts` computes `stoneDockage` (lines ~453–457) and applies it only via `crop-zones.ts#zoneHarvestYieldPerAcre` to quantity. Its `valueFactor` (crop-zone-commit ~line 781) does **not** call `soilGradingQualityFactor`, so the same stone load gets a different total deduction between whole-field and zoned harvests; compaction and lime status are likewise absent from the zoned value factor.

## Fixes

- **F-04:** Register a first-class `stone_pick_field` tool (or expose an `operation`/`enablingTool` discriminator in the observation) and add an `enablingTool: 'stone_pick_field'` / `nextTool` hint beside `stoneAfterPick`. Alternatively document `stone_pick` in the `start_work_order` description and have it accept `machine_id`/`operator_id` for one-call activation. Include the `stone_picker` requirement in the hint payload.
- **F-06:** Pick one settlement location per consequence. Either keep dockage purely as a quantity haircut and drop `stoneQualityFactor` from `soilGradingQualityFactor` at harvest, or keep it purely as a value/grade haircut and remove the explicit `(1 - stoneDockage)` multiplier. Then route both whole-field and zoned harvests through the same `soilGradingQualityFactor` call so compaction, lime and stone quality reach zoned lots identically. Add parity tests comparing a 1-zone field harvested whole-field vs zoned.

## Cited files

- `lat.md/enterprise-economics.md` (Varieties and soil grading)
- `lat.md/scoring.md` (environmental quality / stone bucket)
- `lat.md/web-client.md` (stone pick UI price)
- `src/farmbench/engine/soil-grading.ts#initialStoneLoadForTexture`, `#stoneBruiseDockagePct`, `#stoneQualityFactor`, `#stoneDamageProbability`, `#stoneCeilingByCrop`
- `src/farmbench/engine/crop-completion-harvest.ts`
- `src/farmbench/engine/crop-zone-commit.ts`
- `src/farmbench/engine/crop-zones.ts#zoneHarvestYieldPerAcre`
- `src/farmbench/engine/crop-operations.ts` (`stone_pick`)
- `src/farmbench/engine/observe-views.ts` (stone observation fields)
- `src/farmbench/tools/registry-work-orders.ts` (`stone_pick` ceiling gate)

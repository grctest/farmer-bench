# Honey grade

Trace `honeyGrade`; does the grade mutate onto a sellable lot and change price?

## What works

- `honeyGrade` ([`apiary-quality.ts:179`](/workspace/farmer-bench/src/farmbench/engine/apiary-quality.ts:179)) grades A/B/C/processing from moisture, floral purity, crystallization, residue and smoke taint, with multipliers 1 / 0.9 / 0.72 / 0.4.
- `honeyGradeFromHiveState` ([`apiary-quality.ts:817`](/workspace/farmer-bench/src/farmbench/engine/apiary-quality.ts:817)) adds a health penalty (`(70 - health) * 0.2` purity points) for readouts and the sale.
- `harvestApiaryHoney` ([`registry-apiary-harvest.ts:64`](/workspace/farmer-bench/src/farmbench/tools/livestock/registry-apiary-harvest.ts:64)) grades the harvested entries and stamps `grade: lotGrade` and the grade-scaled `valueCents` on the inventory lot ([`registry-apiary-harvest.ts:350-367`](/workspace/farmer-bench/src/farmbench/tools/livestock/registry-apiary-harvest.ts:350)). Probe: 100 kg → 220 lb lot, grade A value 110,000c, B 99,000c, C 79,200c, processing 44,000c.
- The sale re-derives the worst of lot grade and persisted hive grade ([`registry-livestock-sales.ts:764-794`](/workspace/farmer-bench/src/farmbench/tools/livestock/registry-livestock-sales.ts:764)) and passes it to `settledLotPriceCents`.
- Probe `gradeA/B/C/gradeP` (seed 1, traceable lot): payable 500 / 450 / 360 / 200 cents per lb, cash delta 49,875 / 44,887 / 35,910 / 19,950c on 100 lb. Grade really does change cash.

## What is broken

1. **The public harvest lot is not sellable.** `harvestApiaryHoney` builds the lot at [`registry-apiary-harvest.ts:350-367`](/workspace/farmer-bench/src/farmbench/tools/livestock/registry-apiary-harvest.ts:350) with `id/productId/quantity/unit/valueCents/grade` and **no `origin`**, `seedLotId`, `harvestReport` or apiary lineage. `sellLivestockProduct` filters `traceabilityComplete(lot)` for residue-tested products ([`registry-livestock-sales.ts:851-864`](/workspace/farmer-bench/src/farmbench/tools/livestock/registry-livestock-sales.ts:851)) and refuses `honey_extracted` with `TRACEABILITY_INCOMPLETE`. Probe `blockedNoOrigin`: harvest OK → `sell_product` refused, cash delta 0. The unit test at `tests/unit/runner/apiary-tools.test.ts:52-60` silently injects `origin: { herdId: 'H-001' }` to pass.
2. **Harvest ignores hive health while the sale applies it.** `gradeForEntry` inside `harvestApiaryHoney` ([`registry-apiary-harvest.ts:218`](/workspace/farmer-bench/src/farmbench/tools/livestock/registry-apiary-harvest.ts:218)) calls `honeyGrade` directly without a `healthPct` penalty, whereas `honeyStateGrade` in the sale ([`registry-livestock-sales.ts:238`](/workspace/farmer-bench/src/farmbench/tools/livestock/registry-livestock-sales.ts:238)) calls `honeyGradeFromHiveState` with health. Probe `sickHive` (health 40): harvest stored lot grade **A** (110,000c book) but the sale paid **B** (450c/lb, 0.9). After a single Night tick, a harvested grade-A lot in `probe6` also sold at 0.9 because the colony health had drifted. Managing hive health therefore does not improve the grade at harvest; it only silently downgrades the lot at sale.
3. **Multi-colony worst-grade coupling.** `honeyStateGrade` takes the worst grade across every colony, so one neglected colony downgrades every honey lot on the farm regardless of which colony produced it.
4. **Honey is not in the documented examples** for the sale path; `lat.md/livestock.md` implies harvested lots are saleable ("harvest ... creates a saleable lot") but does not mention the origin/lineage precondition.

## Fix

- Stamp honey harvest provenance in [`harvestApiaryHoney`](/workspace/farmer-bench/src/farmbench/tools/livestock/registry-apiary-harvest.ts:64): add `origin: { herdId: 'apiary:' + colonyId, day, yearIndex }` (or a dedicated `apiaryLineage` carried through `lotSourceHerdIds`), and accept apiary lineage in `traceabilityComplete` / `sellLivestockProduct`.
- Use one grade authority in both places: call `honeyGradeFromHiveState` in `gradeForEntry`, or snapshot the grade per colony at harvest and have `honeyStateGrade` read the lot's grade instead of re-deriving health.
- Grade per source colony rather than `worstGrade` over the whole apiary.

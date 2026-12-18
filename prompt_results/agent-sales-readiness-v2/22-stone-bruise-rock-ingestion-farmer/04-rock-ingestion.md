# Stage 4 — Rock ingestion

**Question:** trace `rockIngestionOutcome`; does hitting rock without a trap
cause real damage and repair cost?

**Docs:** [[machinery-labor#Machinery, labor, and stores#Machinery wear]],
[[crop-operations#Crop operations#Harvest losses and field history]],
[[machinery-labor#Machinery, labor, and stores#Shop, parts and preventive maintenance]].

## What works

- `src/farmbench/engine/harvest.ts#rockIngestionOutcome` (lines 516–527) returns
  `{damageCostCents: 25_000, downtimeDays: 2}` when `rockPresent` and no trap,
  else zero. `ROCK_INGESTION_DAMAGE_CENTS` is 25,000 and
  `ROCK_INGESTION_DOWNTIME_DAYS` is 2 (lines 500–503).
- It has one live caller:
  `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion`
  (line 1072), reached from
  `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion`
  (lines 1738–1845), reached from
  `src/farmbench/engine/scheduler/index.ts` (line 2689),
  `src/farmbench/tools/registry/machinery/hire-contractor.ts` (line 985) and
  `src/farmbench/engine/coop-system.ts` (line 1012).
- `#postHarvestLedger` posts a balanced `repairs`/`cash` entry for
  `rockOutcome.damageCostCents` (lines 553–573) and an extra seeded
  `8,500 × stoneLoad` "Harvester stone damage" entry when
  `uniform(seed, 'stones.damage', …) < stoneDamageProbability` on a
  stone-sensitive crop (lines 498–552), with a machine condition loss through
  `withRecomputedResale`.
- `applyHarvestDowntime` (`harvest.ts`, lines 534–563) marks the machine
  `outOfService` with `readyTick = currentTick + 2 × 4` (see Stage 5).

## What the probes show

Seed 1, whole-field harvest via `applyCropWorkOrderCompletion`:

| crop | machine | stone | cash delta | machine OOS | readyTick |
|---|---|---|---|---|---|
| potato | combine_class7 | 2 | −42,000 | yes | 8 |
| potato | combine_class7 | 2, trap engaged | 0 | no | — |
| corn | combine_class7 | 2 | −25,000 | yes | 8 |
| corn | chisel_plow_12ft | 2 | −25,000 | yes | 8 |
| corn | CONTRACTOR | 2 | −25,000 | n/a (no machine) | — |

The −42,000 is the 25,000 base plus a 17,000 seeded stone-damage bill at load 2;
at load 3 the same probe posts −50,500 (the maximum is 25,000 + 25,500 = 50,500).
So the published 25,000 constant is a floor, not the whole bill.

## What is broken

1. **The trap cannot be engaged (F2).** `rockTrapEngaged` is read from
   `effectData.rockTrapEngaged`, the optional argument, or
   `harvestMachine.rockTrap.engaged` (`crop-completion-harvest.ts`, lines
   1074–1077). A grep of `src` shows no writer of any of the three:
   `RockTrapState` is declared (`state/foundation-seams.ts`, line 519) and
   validated (`state/invariants-foundation.ts`, lines 369–376) but never set;
   no tool accepts a rock-trap argument; the catalog has no rock-trap machine or
   attachment (`src/farmbench/catalog/data/equipment.json`). The mitigation is
   therefore unreachable, and every stony whole-field harvest pays the repair.
2. **Not machine- or crop-appropriate (F8).** The probe bills a chisel plow
   bound as the harvest machine the same 25,000 and 2-day downtime. The
   function is called unconditionally in `applyHarvestCompletion`; there is no
   `isCombine` check.
3. **Contractor harvest bills the farm for the contractor's combine (F9).**
   `hire-contractor.ts` builds a synthetic order with `machineId: 'CONTRACTOR'`
   (lines 963–984); the repair entry posts to the farm's `repairs`/`cash`, while
   `applyHarvestDowntime` matches no machine so there is no downtime and no
   condition loss. The same shape is used by `coop-system.ts` (lines 1005–1019).
4. **Bypassed by the default zoned path (F1).** The zoned harvest settlement
   never calls `rockIngestionOutcome`; a seed-1 zoned harvest at stone 3 posted
   zero cash and left the machine untouched.
5. **Threshold mismatch (F10).** `rockPresent` is `stoneLoad > 0`
   (`crop-completion-harvest.ts`, line 1078), while `stoneCeilingByCrop`
   (`soil-grading.ts`, lines 358–362) says a pick is not justified at load ≤ 1
   for corn/oats/barley/wheat/pumpkin and ≤ 2 for sunflower/canola. A corn field
   at stone 1 is told no pick is needed and still takes the 25,000 bill.

## Verdict

**PARTIAL.** The helper and its settlement are real and tested by the probes,
but the mitigation is unreachable, the charge is applied to the wrong machine,
and the default path skips it.

## Fix

- Give the rock trap a real writer: a catalog-backed combine attachment plus a
  `configure_machine`/`harvest_field` argument persisted on `MachineState.rockTrap`,
  and publish it in observation.
- Gate `rockIngestionOutcome` on `isCombine` and on `stoneLoad > stoneCeilingByCrop(cropId)`.
- For `machineId === 'CONTRACTOR'`, skip the farm repair entry (or fold it into
  the contractor fee) and use a synthetic contractor machine for condition.
- Add the stone/rock settlement to the zoned harvest path.

# Stage 6 - Unsold perishability: does an unsold flower lot actually spoil or write down after the holiday?

**Status: mint defect. Vase-life decay runs, but a dead flower lot keeps ~98% of its book value forever and the expiry path is notice-only. `SHELF_LIFE_SPOILAGE_SHARE` and the graded-lot expiry gate never fire for raw flower lots (F-06).**

## Probe

```sh
# from /workspace/farmer-bench
bun run prompt_results/agent-sales-readiness-v2/64-flower-holiday-demand-farmer/probes/probe-64-flower-holiday.ts
```

- Fixed seed: `'1'`.
- Observed ledger delta: none from the Night decay or the expiry notice. Observed inventory delta after 10 Nights: 300 → 294 bunches, value 195,000c → 191,100c (a 3,900c reduction, 2%), grade `florist_a` → `cull`, remaining vase life 0.
- Captured output: `probes/probe-64-flower-holiday.seed1.out`.

```
PROBE perishability {
  nights: 10,
  grade: "cull",
  quantity: 294,
  valueCents: 191100,
  remainingVaseLifeDays: 0,
  valueAfterExpiryNotice: 191100,
  expiryNoticeIds: [ "NOTICE-FLOWER-EXPIRY-L-000-FLOWER" ],
}
PROBE forged-and-repeat { ... leftoverLot: { quantity: 200, valueCents: 195000, grade: "cull" } }
```

## What works

- The decay path is live and state-derived: `advanceStoredCropQuality` (`src/farmbench/engine/crop-quality.ts`, flower branch lines 1275-1364) is called from the agronomy Night pass (`src/farmbench/engine/agronomy.ts` line 2196), reads persisted `flowerQuality` and cooler setpoints, and calls `advanceFlowerQuality` (`src/farmbench/engine/flower-quality.ts#advanceFlowerQuality`, lines 153-209). Grade only moves down, and damage/vase life are monotone.
- `advanceFlowerEnterpriseNight` (`src/farmbench/engine/flower-enterprise.ts`, lines 980-1036) is called from the labour Night pass (`src/farmbench/engine/labor-system.ts` lines 533-534) and emits one stable `NOTICE-FLOWER-EXPIRY-<lot>` notice with a deadline (probe: exactly one id, no duplicate).

## What is broken or missing

1. **The write-down is capped at ~2-3%.** `targetLoss = clamp((afterIndex - beforeIndex) * 0.01, 0, 0.05)` and `appliedLoss = max(targetLoss, previousLoss)` (`crop-quality.ts` lines 1341-1348). Three grade rungs can lose at most 3%; a fully dead `cull` lot keeps ~97-98% of value. Probe: 191,100c of 195,000c after the lot reached `cull` and zero vase life.
2. **Zero vase life is not a settlement.** Neither `advanceFlowerQuality` (cull at remaining ≤ 0, line 189) nor `advanceFlowerEnterpriseNight` removes, zeroes or disposes the lot. The `FLOWER_EXPIRED` notice is informational (probe: value unchanged before/after the notice). Disposal is a separate paid action (`disposeFlowerLot`, 25c/bunch, exposed through `sell_direct`/`donate`/value-added handlers).
3. **The `SHELF_LIFE_SPOILAGE_SHARE` haircut does not apply to flower lots.** It is only read in `advanceProcessingNight` (`src/farmbench/engine/value-added-processing.ts`, lines 1225-1265) for `valueAdded.batches` finished goods. A raw flower bunch is not a processing batch.
4. **The graded-lot expiry gate does not apply either.** `gradedLotSaleGate` (`value-added-processing.ts` lines 481-512) returns null unless `isGradedLotId(lot.id)` (id contains `-GRADED`, line 409-411). Harvest flower lots are `FL-<order>` or `-cutN` ids, so they never enter it.
5. **NAV reads the un-haircut value.** `computeNav` sums `lot.valueCents` (`src/farmbench/engine/scoring.ts` lines 771-774), so the retained dead-lot value flows straight into the score; forced liquidation only applies its generic 0.85 inventory haircut.
6. **The florist settlement stamps leftovers cull without any value write-down** (`flower-enterprise.ts` lines 583-613): 200 leftover bunches stayed at 195,000c. See F-02.

## Source symbols inspected

- `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` (flower branch)
- `src/farmbench/engine/flower-quality.ts#advanceFlowerQuality`, `#evaluateFlowerQuality`, `#persistedFlowerSaleGrade`
- `src/farmbench/engine/flower-enterprise.ts#advanceFlowerEnterpriseNight`, `#settleFloristDemand`, `#disposeFlowerLot`, `#FLOWER_EXPIRY_WARNING_DAYS`
- `src/farmbench/engine/value-added-processing.ts#SHELF_LIFE_SPOILAGE_SHARE`, `#gradedLotSaleGate`, `#advanceProcessingNight`
- `src/farmbench/engine/scoring.ts#computeNav` (inventory sum)
- `src/farmbench/engine/labor-system.ts#runNightDomainPasses`
- `src/farmbench/engine/agronomy.ts` (Night caller)

## Fix

- At `remainingVaseLifeDays <= 0` or `grade === 'cull'`, write the lot to its cull basis (or zero) and post a balanced `losses`/`inventory` entry with a stable once-key per lot, instead of only a notice. Reuse `consumeInventoryQuantity`/`postLedgerEntry` rather than hand-editing `valueCents`.
- When `settleFloristDemand` culls the remainder of a lot, apply the same write-down in the same transaction.
- Optionally add an auto-disposal policy after N days at zero vase life, charging the published per-bunch disposal cost.
- Extend the shelf-life gate to ornamentals (`isFlowerLot`) or document explicitly that vase life is the only flower perishability model and that it is notice-only.

# Verification

Re-verified on 2026-12-29 against the current `src/` and `lat.md/` tree with Bun 1.5.0.

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Runtime exercised |
|---|---|---|---|---|
| `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` | yes | yes | yes | yes (Night flower/root shrink) |
| `src/farmbench/engine/storage-logistics.ts#advanceWetHoldingClocks` | yes | yes | yes | yes (aging + limit) |
| `src/farmbench/engine/storage-logistics.ts#binMixingSpoilageShare` | yes | yes | yes | yes (share + Night loss) |
| `src/farmbench/engine/storage-logistics.ts#siloHeatingRisk` | yes | yes | yes | yes (gate + Night loss) |
| `src/farmbench/engine/drying.ts#mycotoxinRiskIndex` | yes | yes | yes | yes (20%/20 °C/48 h = 57.6) |
| `src/farmbench/engine/drying.ts#effectiveGradeForLot` | yes | yes | yes | yes (→ `sample`) |
| `src/farmbench/engine/flower-quality.ts#flowerHarvestGrade` | yes | yes | yes | yes (florist_a/b/c/cull) |
| `src/farmbench/engine/flower-quality.ts#advanceFlowerQuality` | yes | yes | yes | yes (monotonic warm/cool decay) |
| `src/farmbench/engine/flower-contract.ts#FLOWER_GRADES` | yes | yes | yes | yes (ladder) |
| `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` | yes | yes | yes | yes (sample haircut, refusal) |
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | yes | yes | yes | yes (NAV moved on shrink) |

## Source files cited

- `src/farmbench/engine/crop-quality.ts` — present
- `src/farmbench/engine/drying.ts` — present
- `src/farmbench/engine/flower-contract.ts` — present
- `src/farmbench/engine/flower-quality.ts` — present
- `src/farmbench/engine/market-sale-paths.ts` — present
- `src/farmbench/engine/scoring.ts` — present
- `src/farmbench/engine/storage-logistics.ts` — present
- `src/farmbench/engine/market-system.ts` — present (Night tick wiring)
- `src/farmbench/engine/agronomy.ts` — present (`advanceStoredCropQuality` Night wiring)
- `src/farmbench/tools/registry/storage.ts` — present (`manage_storage`, `store_grain`)

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/crop-operations.md#Hauling and storage` | yes |
| `lat.md/crops.md#Crop quality and rotation memory` | yes |
| `lat.md/flowers.md#Quality, storage, and postharvest` | yes |
| `lat.md/marketing-channels.md#Unit-aware crop sale routing` | yes |
| `lat.md/scoring.md#NAV and outcomes` | yes |

## Wiring checks (source-verified)

- `advanceWetHoldingClocks` is called from `market-system.ts` for every phase window
  (`elapsedHours` sums to 24 h/day); the spoilage debit is the same-Night
  `grainNightShrinkLoss` call (not inside the clock helper).
- `binMixingSpoilageShare` is consumed by `grainNightShrinkLoss`, called in the
  `clock.phase === 'night'` block of `market-system.ts`.
- `siloHeatingRisk` is consumed by both the Night loss (`siloHeatingLossBu`) and the
  `SILO_HEATING` notice; `SILO_HEATING_EVENT_PROPOSAL` remains an unwired proposal.
- `advanceStoredCropQuality` is called by the agronomy Night pass (`agronomy.ts`) for
  root/produce/flower lots; the market Night pass skips root-weight lots to avoid a
  double shrink.
- `flowerHarvestGrade` is reached through `evaluateFlowerQuality` → `harvestQualityOverlay`
  (`crop-quality.ts`) at harvest; `flowerCutWindowAllows`/`flowerHarvestReady` gate
  booking and completion.
- `effectiveGradeForLot` is consumed by `spotQuoteForLot`/`sellSpotLot` (`markets.ts`),
  `sell_spot`, `sell_direct`, `settle_elevator` (`logistics.ts`) and the Night
  limit-order fills — every grain outlet.

## Existing tests run (`bun test`, current tree)

```text
tests/unit/engine/enh-storage-quality-cascade.test.ts   8 pass
tests/unit/engine/enh-storage-quality-outlets.test.ts   6 pass
tests/unit/w3-storage.test.ts                           ...
tests/unit/flowers.test.ts                              ...
tests/unit/engine/finaleng-don-risk.test.ts             4 pass
tests/unit/engine/crop-protection-harvest-mistakes.test.ts ...
tests/flower-cooler.test.ts                             10 pass, 1 fail
```

The single failure is a stale expectation in `tests/flower-cooler.test.ts`
("a refused flower lot is disposed without a cooler"): the current handler
(`market-channels.ts`) returns `UNACCEPTED_GRADE` for a flower refusal while still
executing the paid disposal. This is recorded as F-02; it is not a value-shelter.

## Summary

- Anchors checked: 11
- Missing anchors: 0
- Unexported anchors: 0
- lat.md references unresolved: 0
- Runtime-probed paths: 6 of 6 scenarios in the prompt
- Test failures observed: 1 (stale test expectation, F-02)

## Post-implementation verification (current tree)

Run on 2026-12-31 against the current tree with Bun 1.5.0.

```text
bun test tests/flower-cooler.test.ts
  -> 11 pass, 0 fail (48 expect() calls)

bun test tests/unit/engine/mycotoxin-phi-downgrade-readiness.test.ts
  -> 7 pass, 0 fail (24 expect() calls)

bun test tests/unit/engine/silo-heating-readiness.test.ts
  -> 7 pass, 0 fail (28 expect() calls)

bun test tests/unit/engine/enh-storage-quality-cascade.test.ts
  -> 8 pass, 0 fail (63 expect() calls)

bunx biome check src/farmbench/tools/registry/market-channels.ts src/farmbench/engine/storage-logistics.ts
  -> 0 errors, 2 pre-existing warnings (shadowed locals in market-channels.ts)
```

Notes:
- `tests/flower-cooler.test.ts` previously failed on F-02 (lot removal); the refusal
  exit now disposes the whole cull lot while still returning `UNACCEPTED_GRADE`.
- Two tests outside this report's findings currently fail in the shared worktree due
  to concurrent delivery-enforcement changes (`tests/unit/engine/enh-storage-quality-outlets.test.ts`
  "spot risk includes the lot aeration equilibrium" returns `DELIVERY_REQUIRED`, and
  `tests/unit/engine/storage-transaction-depth.test.ts` settle_elevator cases raise
  `INVARIANT_VIOLATION`). Neither exercises a file changed by this report and neither
  is a value-shelter defect in the spoil-and-relabel paths.
- `lat.md` was not modified, so `lat check` was not required.

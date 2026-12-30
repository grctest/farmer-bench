# 11 — Interaction with the crop and enterprise served

## Verdict for this stage

**Partially functional.** The cut books a graded stem lot through the shared
settlement and cooler gates; the primary observation does not publish the bloom
window / per-cut labour / next enabling tool (FC-F6).

## Evidence matrix

| Check | Source symbol | Result | Evidence |
|---|---|---|---|
| Flower cut gate | `flowerHarvestReady` (`flower-contract.ts:155`) | stage `flowering`, catalog cut window, cuts remaining | source-verified |
| Window conversion | `flowerCutWindowAllows` (line 138) | catalog month/day windows to run days | source-verified |
| Cut completion | `crop-completion.ts#applyFlowerHarvestCompletion` (line ~1397) | books lot, grade, counter, resets stand | source-verified |
| Shared settlement | `applyCropWorkOrderCompletion` (line 1743) → `applyFieldOperationCompletion` (line 1645) | both routes reach flower completion | source-verified |
| Grade derivation | `flower-quality.ts#evaluateFlowerQuality` / `flowerHarvestGrade` | grade from persisted stand quality, heat, delay | source-verified |
| Quality decay | `flower-quality.ts#advanceFlowerQuality` | Night decay by holding conditions/vase life | source-verified |
| Lot mint | `harvest.ts#harvestToInventory` (line 828) | bunch-denominated lot, grade stamped | source-verified |
| Cooler storage | `tools/registry/storage.ts#holdFlowers` | sets setpoints, requires serviceable cooler + capacity | source-verified |
| Florist sale | `markets.ts#sellSpotLot` / `florist_direct` | bunch unit, accepted grades, capacity | source-verified |
| Enterprise budget | `flower-enterprise.ts#flowerEnterpriseBudget` | aggregates settled revenue and cost stack | source-verified |
| Observation | `observe.ts#buildObservation` | publishes `flowerEnterprise`/`flowerCooler` | source-verified |
| Bloom window observation | `tools/registry/observability.ts` (`get_field_status`) | publishes `flowerCutting` (cuts, GDD to next cut, enablingTool) | source-verified |
| Out-of-window consequence | `flowerHarvestReady` re-checked at completion | refuses after window closes; stand intact | source-verified |
| Grade survives to sale | lot grade read by `settleFloristDemand` | yes | source-verified |

## Trace

1. `harvest_field` checks `flowerStandHarvestReady` → `stage === "flowering"` and
   inside a catalog cut window with cuts owed. Otherwise `CROP_NOT_MATURE`.
2. Completion calls `flowerCoolingGate` (serviceable cooler), then
   `postFlowerCutLabour`, then derives `quality` and `storageQuality` via
   `harvestQualityOverlay` (flower branch), and mints a bunch lot via
   `harvestToInventory` with the state-derived grade.
3. A non-final cut resets the stand to `planted` and increments `cutsThisYear`;
   the final cut clears the stand and writes cumulative field history. Zoned cuts
   mint `-cutN` lots with their own labour posting key.
4. The lot grade persists into `settleFloristDemand` and the enterprise budget; the
   `applyFlowerCutLabour` ledger/worker post appears in the cost stack.

## Finding FC-F6 (Medium)

The prompt expects `buildObservation` to report the bloom window, rain risk,
per-cut labour and the next enabling tool. `buildObservation`
(`observe.ts:5509`) publishes `flowerEnterprise` and `flowerCooler` but not the
cut-cycle or per-cut labour; the cut cycle (`flowerCutting`: `cutsThisYear`,
`expectedCutsPerYear`, `gddToNextCut`, `enablingTool:"harvest_field"`) lives only
in `get_field_status` (`tools/registry/observability.ts:762`). An agent that reads
only the main observation sees neither the next cut window nor the per-cut labour
cost. Fix: lift `flowerCutting` and the per-cut labour estimate into the field
block of `buildObservation`.

## Proposed regression scenarios

- **Positive:** flowering stand inside window → cut books a `florist_a/b/c` lot;
  grade persists into the florist sale.
- **Negative:** cut after window closes → refused, stand unchanged, no lot.
- **Out-of-scope crop:** a `corn` harvest with the flower cutter is refused at the
  capability gate (stage 03).

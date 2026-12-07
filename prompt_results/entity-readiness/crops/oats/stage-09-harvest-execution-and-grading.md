# Stage 09 — Harvest execution and quality grading (oats)

**Stage question:** Does a real oats harvest require a compatible header and calibrated combine, apply combine/cracked-grain loss, persist integer bushels at 32 lb/bu, enforce the 16% severe gate, reconcile nutrient export, bound the 90 bu/ac lot, and mint a straw byproduct?

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|------|---------|----------------|-------|
| Exposed | ✔ | source-verified | `harvest_crop`, `check_machine_configure`, `bale_straw` registered. |
| Reachable | ✔ | source-verified | Requires mature stand, combine, header. |
| Executed | ✔ | source-verified | `applyCropWorkOrderCompletion` → `harvestToInventory`. |
| Effective | ✔ | source-verified | Loss, grade, test weight and nutrient settlement mutate the lot/soil. |
| Observable & recoverable | ✔ | source-verified | Rejections roll back; header mismatch is an outcome. |
| Settled & durable | ✔ | source-verified | Lot persists in inventory. |
| Repeatable & economical | ? | not re-probed | No runtime. |

## Trace

`harvest_crop` → `registry-work-order-harvest.ts` → `applyCropWorkOrderCompletion` (`crop-completion-harvest.ts`) → `combineLossFromSettings` (`harvest.ts:355`) → `headerMismatchOutcome` (`harvest.ts:454`) → `harvestToInventory` (`harvest.ts:811`) → `settleCropNutrientsAtHarvest` → inventory lot + straw lot → ledger.

## Evidence matrix

| Claim | Exact file:line / symbol | Evidence class | Verdict |
|-------|--------------------------|----------------|---------|
| Combine settings loss | `src/farmbench/engine/harvest.ts:355` `combineLossFromSettings` | source-verified | Present |
| Setting windows | `src/farmbench/engine/harvest.ts#COMBINE_SETTING_WINDOWS` | source-verified | Present |
| Header covers crop | `src/farmbench/engine/harvest.ts#headerCoversCrop` / `:454` `headerMismatchOutcome` | source-verified | Present |
| Cracked grain | `src/farmbench/engine/harvest.ts#crackedGrainDockPct` | source-verified | Present |
| Integer bushels | `harvest.ts:811` `harvestToInventory` `Number.isSafeInteger(quantity)` | source-verified | Enforced |
| 32 lb/bu test weight on lot | `crop-completion-harvest.ts:1274` `grainTestWeightBand` → `:1275` `harvestTestWeightLbPerBu` | source-verified | Present |
| Straw byproduct lot | `crop-completion-harvest.ts:343-354` `strawLot` (`productId: 'straw-bedding'`) and `:1551-1557` | source-verified | Present |
| 90 bu/ac ceiling | `oats.json` `yield_ceiling` 90 | source-verified | Bound via yield potential |

## Source-verified specifics

- `harvestToInventory` rejects a lot with `UNSELLABLE_CROP` when `basePriceCentsPerUnit` is null; oats has a 400¢/bu base price, so it mints.
- The straw lot is only created when `crop.flags.includes('straw_yielding')` (`crop-completion-harvest.ts:1520`), which oats has; the recovered straw is removed from field residue so a later `bale_straw` cannot double-count.
- The severe-moisture gate is enforced at **sale** (`elevator.ts#assertLotSaleable`), not at harvest; a >16% oats lot can be minted and then rejected at every outlet until dried. This is a deliberate split but worth noting.

## Gaps

- **O-01:** `grainTestWeightBand` gives oats a minimum grade test weight of `base−2 = 30` rather than the published 32, so a 30–31 lb/bu lot can grade US No. 2.
- No oats-specific test confirms rejected harvest work rolls back rather than minting a lot; the rollback is in the shared work-order completion.

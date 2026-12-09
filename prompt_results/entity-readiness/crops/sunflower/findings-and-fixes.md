# Findings and fixes - sunflower

All findings are **source-verified** against the current tree. No runtime probe was performed. Severity: Critical (core-loop blocker, state corruption, harness crash or money mint), High (advertised capability dead, materially misleading, economically exploitable or major compliance gap), Medium (partial mechanic, hidden state or material agent friction), Low (localized schema/document/helper drift).

---

## SUF-01 - Default zoned harvest bypasses sunflower moisture/grade/shatter/bird/nutrient settlement

- **Severity:** Critical
- **Location:** `src/farmbench/engine/crop-zone-commit.ts:488-497`; `src/farmbench/engine/crop-zones.ts:1082-1147`; `src/farmbench/engine/scheduler/index.ts:2455-2512`
- **Claim vs current source:** The design says a harvest settles moisture, grade, shatter, bird damage and nutrient export. The default opening attaches zones (`src/farmbench/engine/scenario.ts:720-745`), and for zoned D/E orders the scheduler fans out to `applyZoneDECommit` and skips `applyCropWorkOrderCompletion` (`scheduler/index.ts:2455-2512`). `applyZoneDECommit` calls `harvestZone` with no `moisturePct`, no `combineLossPct`, no `testWeight` and no nutrient settlement (`crop-zone-commit.ts:488-497`); `harvestZone` therefore uses `input.moisturePct ?? null` and `input.combineLossPct ?? 0` (`crop-zones.ts:1082-1094`), and never calls `settleCropNutrientsAtHarvest`.
- **Why it matters:** On the default path a sunflower lot is minted without its real harvest moisture, moisture-coupled loss, shatter/bird loss or soil-nutrient debit. The whole-field machinery in `crop-completion-harvest.ts` (which does all of this) is not exercised for the default opening. A benchmark agent is graded on a reduced model that doesn't match the documented loop.
- **Exact fix:** In `applyZoneDECommit` (`src/farmbench/engine/crop-zone-commit.ts`), derive `moisturePct`, `combineLossPct` and `testWeight` from the stand/handling profile/clock and pass them into `harvestZone`; after minting, call `settleCropNutrientsAtHarvest` with the harvested yield and reconcile against the zone soil. Or route zoned harvest through `applyCropWorkOrderCompletion` per zone instead of the legacy `harvestZone`.
- **Positive regression:** plant and harvest sunflower on a zoned field at 18% moisture; the lot carries 18% moisture, a 28-32 lb/bu test weight, moisture-coupled loss and a soil N/P/K debit equal to the whole-field path.
- **Negative regression:** a dry 9% lot is not docked, and a repeat harvest of the same order does not double-debit nutrients.
- Re-verified: `crop-zone-commit.ts:488-500` calls `harvestZone` with only field/zone/day/year/reference price (no moisture, combine loss or test weight); `crop-zones.ts:1071-1155` defaults `combineLossPct` 0, `moisturePct` null and a `54 + 6*quality` test weight, and contains no `settleCropNutrientsAtHarvest` call (source-verified). Matches the shared-root-cause row in `_synthesis/02-cross-report-conflicts.md` §8.

---

## SUF-02 - Zone harvest lot id has no year and collides on a repeat crop

- **Severity:** High
- **Location:** `src/farmbench/engine/crop-zones.ts:1131` (was cited as 1126; line drift corrected in the enhancement pass); `src/farmbench/engine/state/invariants.ts:1252`, `:1271`, `:1406`
- **Claim vs current source:** The lot id is `L-${fieldId}-${zoneId}-${cropId}` with no year or run index. `assertStateInvariants` sweeps inventory lot ids for uniqueness (`invariants.ts:1271`) and throws on duplicates (`:1406`).
- **Why it matters:** A second sunflower crop on the same zone (year 3 after the two-year interval, or an unsold prior lot still in inventory) produces a duplicate inventory id, which the invariant rejects - the second season can fail rather than run.
- **Exact fix:** Include `yearIndex` (and a monotonic sequence if needed) in the id at `crop-zones.ts:1126`, e.g. `L-${fieldId}-${zoneId}-${cropId}-${yearIndex}`.
- **Positive regression:** harvest sunflower on zone Z-01 in year 0 and again in year 2; both lots coexist and invariants pass.
- **Negative regression:** ids remain stable within a year so replay of the same order is idempotent.

---

## SUF-03 - Published 0.9 final-stand fraction is advisory only for sunflower

- **Severity:** Medium
- **Location:** `src/farmbench/engine/crop-completion.ts:1006-1010`
- **Claim vs current source:** The catalog publishes `typical_final_stand_fraction: 0.9` (`sunflower.json:39`), and the prompt treats it as a yield input. The settlement applies the stand fraction to `yieldPopulationFactor` **only when `crop.id === 'canola'`**; sunflower keeps a factor of 1.
- **Why it matters:** Sunflower realised yield is ~11% above its own published stand assumption, making it easier than intended and inconsistent with canola (which was explicitly fixed to apply 0.65).
- **Exact fix:** Generalize the `finalStandFraction` branch in `applyCropWorkOrderCompletion` (`crop-completion.ts:1006-1010`) to every crop with a non-null `typical_final_stand_fraction`, or add sunflower explicitly.
- **Positive regression:** plant sunflower at 22,000 seeds/ac; the realised yield ceiling reflects the 0.9 stand.
- **Negative regression:** corn/soybean (already-neutral) yields do not change if their catalog fraction is null or 1.
- Re-verified: `crop-completion.ts:1006-1010` - `finalStandFraction` is `crop.id === 'canola' ? catalog fraction : 1`; `sunflower.json:39` publishes 0.9 (source-verified).

---

## SUF-04 - No `REPLANT_TRIGGERS.sunflower`, so the crusting/replant path cannot fire

- **Severity:** Medium
- **Location:** `src/farmbench/engine/timing-curves.ts:558-611` (`REPLANT_TRIGGERS`); `src/farmbench/engine/crop-zones.ts:1606-1612`; `src/farmbench/tools/registry/observability.ts:2698-2740`
- **Claim vs current source:** `REPLANT_TRIGGERS` has entries for corn, soybean, oats, barley, pumpkin, canola, potato and sugar beet - not sunflower. `hasReplantTriggerForCrop('sunflower')` is false, so the zone replant check is skipped and the replant-status tool reports unsupported.
- **Why it matters:** A crust-killed sunflower stand has no population-based replant decision, so the stage-6 replant work order cannot be exercised for this crop even though crusting loss is computed.
- **Exact fix:** Add a `sunflower` row to `REPLANT_TRIGGERS` with a 22,000 x 0.9 = 19,800 target and a ~60-69% thin-stand threshold before the day-165 deadline.
- **Positive regression:** a crusted sunflower stand below the threshold before day 165 reports `replantTriggered === true`.
- **Negative regression:** a healthy stand or one after the deadline does not trigger.
- Re-verified: `timing-curves.ts:522-580` `REPLANT_TRIGGERS` has corn, soybean, oats, barley, pumpkin, canola, potato and sugar_beet rows only; `hasReplantTriggerForCrop` is an `Object.hasOwn` test at `:592-594` (source-verified).

---

## SUF-05 - Zone harvest stamps a grain test weight on an oilseed sunflower lot

- **Severity:** Medium
- **Location:** `src/farmbench/engine/crop-zones.ts:1089-1091` (was cited as 1092-1094; line drift corrected in the enhancement pass), `1132-1147`; `src/farmbench/engine/crop-quality.ts:2720-2740`
- **Claim vs current source:** `harvestZone` defaults `testWeight` to `54 + 6 x quality` when the caller supplies none. The oilseed profile's 28-32 lb/bu band is only consulted in `grainTestWeightBand` on the whole-field path.
- **Why it matters:** A sunflower lot persists a 54-60 lb/bu test weight instead of 28-32, which skews bin-capacity bushel conversion and any display/grade read of test weight.
- **Exact fix:** Pass the oilseed-band test weight from `applyZoneDECommit` (or have `harvestZone` call `grainTestWeightBand`/`harvestTestWeightLbPerBu`).
- **Positive regression:** a zoned sunflower lot shows a test weight inside 28-32.
- **Negative regression:** a grain crop on the same path keeps its grain band.

---

## SUF-06 - `seed-sunflower` SKU price is ~4x the provisional seed cost

- **Severity:** Medium
- **Location:** `src/farmbench/catalog/data/products/seed.json` (`seed-sunflower`, 1 cent/seed); `src/farmbench/tools/registry-work-order-planting.ts:1029-1048`; `src/farmbench/engine/crop-valuation.ts:26-43`
- **Claim vs current source:** Buying `seed-sunflower` costs 22,000 x 1c = $220/ac. The provisional seed cost is `2,200 x 25 x 0.10 = $55/ac` (`provisionalCropSeedCostCents`), and the variety rows are $62-74/ac (`varieties.ts:140-161`).
- **Why it matters:** Seed cost depends on which authority is used, a 3-4x swing that materially changes sunflower economics; at $220/ac the seed bill is 40% of the $550/ac ceiling gross.
- **Exact fix:** Reconcile the three authorities - either recalibrate `seed-sunflower` (per-seed price or a bulk tier) or make the provisional/variety costs the single source - in `products/seed.json` and `crop-valuation.ts`.
- **Positive regression:** the seed cost charged for 22,000 seeds/ac matches the provisional share within a documented tolerance.
- **Negative regression:** an agent without seed inventory is not charged twice and the variety flat cost still wins when a variety is chosen.
- Re-verified: `products/seed.json:102-116` (`seed-sunflower` = 1 cent/seed, provenance estimate/low); `crop-valuation.ts:26-43` (`provisionalCropSeedCostCents` = yield x price x acres x population x `PROVISIONAL_SEED_COST_SHARE`); `registry-work-order-planting.ts:1029-1048` (provisional cost at planting) (source-verified).

---

## SUF-07 - No-catalog market fallback for sunflower is 2,000, not 25c/lb

- **Severity:** Low
- **Location:** `src/farmbench/engine/markets.ts:318-321`
- **Claim vs current source:** `DEFAULT_PRICE_PROFILES.sunflower.basePriceCents` is 2,000 while the catalog base price is 25 (cents/lb). Live runs seed market prices from the catalog (`scenario.ts:637-644`).
- **Why it matters:** Any no-catalog/fallback path quotes sunflower at a per-bushel-style 2,000 against a pound lot, which is materially wrong; live runs are unaffected.
- **Exact fix:** Set the fallback to the catalog 25 (and the canola fallback to 1,050) or derive fallbacks from the catalog.
- **Positive regression:** a fallback market state quotes sunflower at 25c/lb.
- **Negative regression:** grain fallbacks are unchanged.
- Re-verified: `markets.ts:318-322` `DEFAULT_PRICE_PROFILES.sunflower.basePriceCents = 2_000`; catalog `sunflower.json:64-68` is 25 cents/lb (source-verified).

---

## SUF-08 - Water-stress Ky peaks at flowering while the catalog peak is seed fill

- **Severity:** Medium
- **Location:** `src/farmbench/engine/yield.ts:203`, `:259-267`; `src/farmbench/catalog/data/crops/sunflower.json:70`
- **Claim vs current source:** The catalog sets `water_sensitivity_peak: seed fill`, but `WATER_STRESS_KY.sunflower` is `{ overall: 0.85, flowering: 1.15 }` and `waterStressStageFor` maps only `flowering`. At `grain_fill` the stand falls back to the lower overall 0.85.
- **Why it matters:** The stage the catalog calls most drought-sensitive is priced below flowering, so a seed-fill drought is under-penalised.
- **Exact fix:** Add a `grain_fill` Ky for sunflower (and map it in `waterStressStageFor`) consistent with the catalog peak, in `yield.ts`.
- **Positive regression:** a seed-fill drought lowers yield more than a vegetative drought.
- **Negative regression:** flowering Ky and other crops are unchanged.
- Re-verified: `yield.ts:203` (`sunflower: { overall: 0.85, flowering: 1.15 }`), `yield.ts:266-271` (only `flowering` maps to the `flowering` Ky for sunflower); `sunflower.json:70` (`water_sensitivity_peak: "seed fill"`) (source-verified).

---

## SUF-09 - The 2,200 lb/ac ceiling is not explicitly clamped on the lot

- **Severity:** Low
- **Location:** `src/farmbench/engine/crop-completion-harvest.ts:1312-1320`; `src/farmbench/engine/yield.ts#yieldPotential`
- **Claim vs current source:** `yieldPotential` starts from the catalog ceiling, but the final harvested quantity multiplies several factors (soil class, seedbed, establishment, variety, pollination) with no post-multiplier clamp to 2,200 lb/ac.
- **Why it matters:** If any factor exceeds 1, the lot can exceed the published ceiling; the bound is implicit rather than enforced.
- **Exact fix:** Clamp `harvestedYieldPerAcre` to `crop.yield_ceiling.quantity` before minting in `crop-completion-harvest.ts`.
- **Positive regression:** a stacked-bonus harvest never exceeds 2,200 lb/ac.
- **Negative regression:** a normal harvest is unaffected.
- Re-verified: `crop-completion-harvest.ts:1312-1321` - `harvestedQuantity` is a product of harvested yield/ac, acres and several factors with no post-multiplier clamp to `crop.yield_ceiling.quantity` (source-verified). Whether any factor stack can actually exceed the ceiling remains needs-runtime; impact stays Low.

---

## SUF-10 - `siloHeatingRiskLots` has no production caller

- **Severity:** Low
- **Location:** `src/farmbench/engine/storage-logistics.ts:1048`
- **Claim vs current source:** The per-lot helper is exported but only `siloHeatingRisk` is called (in `drying.ts:1372` and `market-system.ts:553`).
- **Why it matters:** A helper without a live caller is not an implemented loop; the list-level readout may be dead. The oilseed heating gate itself is still live, so impact is low.
- **Exact fix:** Either call `siloHeatingRiskLots` from the Night storage pass or the storage readout, or delete it.
- **Positive regression:** the Night pass reports the same at-risk lot set the helper computes.
- **Negative regression:** no second heating penalty is applied.
- Re-verified: `storage-logistics.ts:1048` is the only definition of `siloHeatingRiskLots`; the only other hit is the proposal comment at `:1102` - no production caller (source-verified).

---

## Enhancement pass summary

Re-derived against the current tree with read/grep only (no runtime probe; see `verification.md`).

| ID | Severity | Disposition | Basis |
|---|---|---|---|
| SUF-01 | Critical | Confirmed | `crop-zone-commit.ts:488-500`; `crop-zones.ts:1071-1155` (null moisture, zero combine loss, no nutrient settlement) |
| SUF-02 | High | Confirmed (line updated) | lotId at `crop-zones.ts:1131` (was 1126) |
| SUF-03 | Medium | Confirmed | `crop-completion.ts:1006-1010` |
| SUF-04 | Medium | Confirmed | `REPLANT_TRIGGERS` (`timing-curves.ts:522-580`) has no sunflower |
| SUF-05 | Medium | Confirmed (line updated) | `crop-zones.ts:1089-1091` (was 1092-1094) |
| SUF-06 | Medium | Confirmed | `seed.json:102-116`; `crop-valuation.ts:26-43` |
| SUF-07 | Low | Confirmed | `markets.ts:318-322` |
| SUF-08 | Medium | Confirmed | `yield.ts:203,266-271`; `sunflower.json:70` |
| SUF-09 | Low | Confirmed structurally / Needs-runtime for impact | no clamp at `crop-completion-harvest.ts:1312-1321` |
| SUF-10 | Low | Confirmed | `storage-logistics.ts:1048`, no production caller |

Counts: 10 confirmed / 0 corrected / 0 invalidated / 0 new. Fix review: none of the proposed fixes collides with another consumer - SUF-01/05 touch the shared zoned-harvest helper (also used by grain and flowers), so the fix must keep the flower overlay branch (see `_synthesis/02-cross-report-conflicts.md` §8); SUF-03's generalisation of `finalStandFraction` would also change every crop with a non-null catalog fraction, so it must be regression-tested across crops rather than applied blindly.

<!-- implementation-progress:start -->
## Implementation progress (updated)

Related fixes have been implemented in source since this report was written:

- `FIX-ZONED-SETTLE` - Zoned harvest settles moisture/grade/combine/storage/straw/nutrients like whole-field. Source: `engine/crop-zones.ts; engine/crop-zone-commit.ts; engine/crop-completion.ts`. Test: `tests/unit/engine/enh-zoned-harvest-settlement.test.ts`.

Re-verify scope before re-reporting. If the specific finding is closed, mark it closed;
if a residual gap remains, narrow the finding to that gap. Full register:
`prompt_results/_synthesis/06-implementation-register.md`.
<!-- implementation-progress:end -->

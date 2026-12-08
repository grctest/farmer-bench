# Findings and fixes — weeding and stone removal

## Resolved since prior audit

No prior `prompt_results/consequences/equipment/13-weeding-and-stone-removal/` existed, so there are no prior findings to mark resolved or still-open.

## F13-1 (Medium) — `stone_pick` ignores wet/frozen ground and books no compaction

- **Source:** `src/farmbench/engine/crop-operations.ts:1922-1945` `stone_pick` branch reads only `field.stoneLoad` and a trample check; contrast `mulch` at `:1947-1986`, which reads `soil.saturation` and `soil.temperatureC` and adds compaction.
- **Caller chain:** `applyFieldOperationCompletion` → `order.operation === 'stone_pick'` → field write.
- **Persisted before/after:** `stoneLoad` decrements by one; `compaction` is untouched even on saturated or frozen soil.
- **Ledger/NAV effect:** none from compaction; the pass is effectively free of soil damage beyond a 3% yield-potential trample on young stands.
- **Evidence class:** source-verified.
- **Fix:** add the same saturation/temperature read used by `mulch`, add a bounded `compaction` delta and a condition/wear consequence for the implement, and emit a notice.
- **Improved fix:** keep the gate and compaction delta, but do NOT add a condition/wear penalty in this branch: machinery wear/fuel/breakdown for a completed order are settled by the machinery tick, and the scheduler comment at `scheduler/index.ts:2384-2387` says re-applying them at completion would double count. Correct shape: read `field.soil.saturation`/`temperatureC`, apply the same `saturated` (>0.85) and `frozen` (<=0 C) multipliers plus `compactionDelta` used by `mulch`, and push a `NOTICE-STONE-PICK-POOR-CONDITION` with the enabling tool. If an implement-wear consequence is wanted, route it through the machinery system's pass wear, not a second `condition` write.
- **Regressions:** positive — a dry pass still removes one stone class. Negative — a frozen/saturated pass adds compaction and cannot be as good as a dry one, and the machine condition changes exactly once (machinery tick only).
- **Re-verified:** `crop-operations.ts:1922-1945` vs `:1947-1986` (source-verified).

## F13-2 (Medium) — Species-level weed seed return is helper-only

- **Source:** `src/farmbench/engine/application-constraints.ts:1759` `weedSeedReturnShare`, `:1774` `weedSeedBankEntryAfterControl`; grep shows no caller outside the file. The live path uses the scalar `mechanicalSeedbankAfter` (`crop-operations.ts:1678,1694`).
- **Caller chain:** none for the species model; `weed` completion → `mechanicalSeedbankAfter`.
- **Persisted before/after:** one scalar `field.weedSeedbank` changes; `BLOCKING_WEED_SPECIES` weighting (`:1741`) never reaches state.
- **Ledger/NAV effect:** none directly; multi-season pressure is under-modelled for blocking species (thistle, waterhemp, dock).
- **Evidence class:** source-verified.
- **Fix:** either wire the species model into the weed completion (persist per-species seed lines and derive the scalar) or remove the dead helpers and document the scalar-only model. Do not leave two authorities for seed return.
- **Regressions:** positive — a clean pass lowers the scalar. Negative — a blocking-species escape banks more than a cosmetic escape.
- **Re-verified:** grep over all of `src/farmbench` returns `weedSeedReturnShare`/`weedSeedBankEntryAfterControl` only at `application-constraints.ts:1759,1774,1784` (source-verified); `BLOCKING_WEED_SPECIES` is read only by `weedSeedBaseReturn` at `:1751`.

## F13-3 (Low) - Crop injury from timing/skill is not surfaced as a notice (corrected: a pre-pass projection exists)

- **Source:** `src/farmbench/engine/application-constraints.ts:1053` `weedPassTimingOutcome` returns `injuryPct`; `crop-operations.ts:1699-1706` adds it to `sprayDamage` but only a resistance notice (`:1662`) is emitted.
- **Correction:** a projected injury is already surfaced before the pass: `observe-views.ts:2148-2161` computes `weedPassTimingOutcome` and exposes `hoeInjuryRisk: injury.injuryPct` in field status. The gap is narrower than stated: there is no post-pass notice that the injury was actually booked, the projection omits `operatorSkill` (so it understates a low-skill pass), and the failed-tool path `crop-operations.ts:1673-1690` books `sprayDamage` +0.08/+0.15 with no notice at all.
- **Caller chain:** weed completion → timing outcome → `sprayDamage` write.
- **Persisted before/after:** `sprayDamage` rises up to 0.15 per pass (capped 0.5).
- **Ledger/NAV effect:** indirect yield loss, no disclosed cause.
- **Evidence class:** source-verified.
- **Fix:** emit a `WEED_PASS_INJURY` notice with `lateCanopy`/`lowSkill`/`tightRows`, the resulting `sprayDamage`, and the enabling tool; also emit a notice on the rejected-tool path. Add `operatorSkill` to the `observe-views.ts` projection so the pre-pass estimate matches what completion can book.
- **Regressions:** positive — an ideal pass emits no injury notice. Negative — a late low-skill pass discloses its injury, and a rejected hoe pass discloses the seed spread and stand damage.

## F13-4 (Low) — Field stone load has no in-season source after opening

- **Source:** `initialStoneLoadForTexture` is called only at `scenario.ts:713`; no engine path raises `stoneLoad` (grep shows only decrements at `zone-commit.ts:162` and `crop-operations.ts:1926`).
- **Caller chain:** opening scenario only.
- **Persisted before/after:** stone load is monotonically non-increasing after day 1.
- **Ledger/NAV effect:** worst-case stone damage is bounded by the opening draw.
- **Evidence class:** source-verified.
- **Fix:** if frost heave/tillage is intended to bring stones up, add a bounded seasonal source and document it; otherwise document that stone load is an opening endowment.
- **Regressions:** positive — picking still reduces load. Negative — a repeated frost year does not exceed the 0..3 bound.
- **Re-verified:** grep over `src/farmbench` for `stoneLoad` writes returns only `scenario.ts:713`, `zone-commit.ts:162` and `crop-operations.ts:1926,1935` (source-verified).

## New findings (enhancement pass)

## NEW-01 (Medium) — Acquired fields never receive a stone load, so stone picking, dockage and harvester damage are inert off the opening farm

- **Source:** `fieldForParcel` (`src/farmbench/tools/registry/land-auctions.ts:51-70`) builds a field with soil but no `stoneLoad`; both auction outcomes append it (`:477`, `:565`). `initialStoneLoadForTexture` is called only at `scenario.ts:713` and `stoneLoad` is optional with no default (`state/field-state.ts:184`). Every consumer coalesces undefined to 0 (`crop-completion-harvest.ts:268,692`; `crop-operations.ts:1926`; `observe-views.ts:2067`), and the stone-pick gate sees 0 (`registry-work-orders.ts:517-526`), so the order is refused as `BELOW_STONE_CEILING` or removes nothing.
- **Caller pattern:** `run_land_auction` (rent or buy) → `fieldForParcel` → `fields: [...state.fields, field]`; later `stone_pick`, harvest and `scoreFarmRun` all read the missing scalar as 0 (`scoring.ts:405`).
- **Persisted before/after:** the acquired field has no `stoneLoad` key; harvest stone dockage and harvester stone damage are permanently zero on it; stone picking is a no-op.
- **Ledger/NAV effect:** no stone repair/dockage ever posts on acquired land; scoring prices the field as stone-free because `scoring.ts:405` falls back to 0.
- **Evidence class:** source-verified.
- **Fix:** give `fieldForParcel` the same opening endowment as `buildStartingState` - `stoneLoad: initialStoneLoadForTexture(soilTextureForClass(soilClass), seededDraw)` with a deterministic draw from the run seed and field id - or, if stones are deliberately an opening-farm endowment, state that in the `stone_pick`/auction tool descriptions and return an explicit no-stone reason. Do not leave an optional field that silently reads as zero.
- **Regressions:** positive — a bought silt-loam parcel can show load > 0, be picked, and carry harvest dockage. Negative — existing opening fields keep their seeded loads, the 0..3 invariant holds (`invariants-foundation.ts:60-64`), and a potato field at load 0 still refuses a pass.

## NEW-02 (Medium) — Zoned weed and stone-pick commits bypass the tool decision, timing injury, resistance stamp and stone trample

- **Source:** the weed case of `applyProportionalFieldEffect` (`src/farmbench/engine/scheduler/zone-commit.ts:147-153`) multiplies `weedSeedbank` by `zoneFactor(0.5, fraction)` regardless of implement, calibration, operator skill or canopy; it never calls `weedToolDecision`, `weedPassTimingOutcome` or `resistanceStampAfterPass`, which the whole-field completion does (`crop-operations.ts:1609-1709`). The zoned `stone_pick` case (`zone-commit.ts:154-165`) drops a stone class but never applies the young-stand trample in `crop-operations.ts:1927-1943`. The zoned `mulch` case (`:129-137`) also ignores the saturation/frozen compaction penalty in `crop-operations.ts:1947-1986`. The scheduler deliberately skips whole-field completion for zoned C-owned ops (`scheduler/index.ts:2389-2398`), so the zone commit is the only effect.
- **Caller pattern:** zoned work order advance → `applyZoneCompletion` (`zone-commit.ts:66-96`) → `applyProportionalFieldEffect`; `standard` has no zones, so this is a `realism_v1` path.
- **Persisted before/after:** a zoned hoe pass on a broadcast crop does not book the `HOE_NON_ROW_CROP` injury; a zoned pass by a low-skill operator books no canopy/skill injury; resistance never accrues from zoned passes; a zoned stone pick over a young stand does not cut `yieldPotentialPerAcre` by 3%.
- **Ledger/NAV effect:** omitted stand damage and resistance accrual → NAV understates the cost of a zoned pass; no ledger entry is affected.
- **Evidence class:** source-verified.
- **Fix:** compute the order-level tool decision, timing outcome and resistance stamp once (as completion does) and apply them proportionally per zone: seedbank `factor^fraction`, injury/compaction/trample scaled by `fraction`, stamp written once on the final zone. Either that or derive the per-zone factor from the completion-path result so the paths agree at 100%.
- **Regressions:** positive — a zoned hoe pass on broadcast corn books the same injury and seed spread as a whole-field pass. Negative — a zoned weeder pass on small weeds still composes to the legacy 50% reduction, and stone classes still drop only once at the final zone.

## Enhancement pass summary

| Finding | Disposition |
|---|---|
| F13-1 | Confirmed; fix improved (no duplicate wear write) |
| F13-2 | Confirmed |
| F13-3 | Corrected (scope: pre-pass projection exists; failed-pass injury also undisclosed) |
| F13-4 | Confirmed |
| NEW-01 | New (stone load absent on auction-acquired fields) |
| NEW-02 | New (zoned commits bypass weed/stone consequences) |

Counts: confirmed 3, corrected 1, invalidated 0, new 2. No finding was invalidated; no cited symbol was missing.

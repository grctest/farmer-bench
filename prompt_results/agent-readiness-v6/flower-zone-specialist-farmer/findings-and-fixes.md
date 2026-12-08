# Findings and fixes — flower-zone specialist

Fixed setup: seed 42, ruleset `realism_v1`, opening "standard diversified farm", 365 days, runtime **not re-probed**. Ranked Critical → Low.

## Summary

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 0 |
| Medium | 3 |
| Low | 4 (2 original + 2 new) |

---

## FZ-01 — `zoneStandPlanterParity` has no live caller (Medium)

- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/crop-zones.ts#zoneStandPlanterParity` (line 575)
- **Why:** a full-tree search finds only the definition. The helper that is supposed to prove the zoned planter matches the whole-field planter's population/depth/down-force never runs, so a divergence between zoned and whole-field planting would not be caught. This is the still-open ZO-04 lead re-confirmed at its current owner (not a re-report of a resolved item).
- **Re-verified:** `zoneStandPlanterParity` still occurs only at `src/farmbench/engine/crop-zones.ts:575` (definition); no import or call exists under `src/farmbench` (source-verified). The `plantZone` call site named by the fix is still `src/farmbench/engine/crop-zone-commit.ts:349-377` (source-verified).
- **Exact fix:** call `zoneStandPlanterParity` from the zoned planting completion path in `src/farmbench/engine/crop-zone-commit.ts` (around the `plantZone` call, lines 349–377) with the stand just created and the expected effect values; on `false`, refuse the zone commit with a typed code (e.g. `ZONE_PLANTER_PARITY_MISMATCH`) before history is appended.
- **Positive regression:** plant a zone with a known population/depth/down-force; assert `zoneStandPlanterParity` returns true and the commit succeeds.
- **Negative regression:** inject an effect whose `targetPopulationPerAcre` differs from the stand by >1e-6; assert the commit is refused and no lot/history is written.
- **Improved fix:** `matches()` returns `true` whenever `wanted === undefined` (`crop-zones.ts:586-588`), so a call that passes no expected values would always pass. Have the helper return `false` when every expected field is undefined, and pass the effect's `targetPopulationPerAcre`, `planterDepthIn` and `downForcePsi` from the same effect data the planter consumed, not from a second parse.

## FZ-02 — `plantZone` defaults the yield unit to bushels (Medium)

- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/crop-zones.ts#plantZone` (line 544, `yieldUnit: input.yieldUnit ?? 'bu'`)
- **Why:** the persona's contract is that a stem is never treated as grain. The live flower caller passes `'bunch'` (`crop-zone-commit.ts:321-327`, `370-376`), but the engine default is `'bu'` for any caller that omits it, so a future or alternate zone path could silently create a bushel-denominated flower stand that harvests into a bunch lot with mismatched yield math.
- **Re-verified:** `src/farmbench/engine/crop-zones.ts:544` still reads `yieldUnit: input.yieldUnit ?? 'bu'`; the live caller derives the unit from the catalog (`catalogCrop.yield_ceiling?.unit.split('/')[0] ?? 'bunch'`) at `crop-zone-commit.ts:321-327` and `370-376` (source-verified). `FLOWER_SALE_UNIT` and `isFlowerCropId` are already imported into `crop-zones.ts` (lines 37-43), so the proposed default is locally expressible.
- **Exact fix:** in `plantZone`, derive the unit for flower ids from the flower contract: `yieldUnit: input.yieldUnit ?? (isFlowerCropId(input.cropId) ? FLOWER_SALE_UNIT : 'bu')`, and reject a non-flower unit supplied for a flower id.
- **Positive regression:** plant `cut_flowers` in a zone without `yieldUnit`; assert `stand.yieldUnit === 'bunch'`.
- **Negative regression:** plant `cut_flowers` with `yieldUnit: 'bu'`; assert a typed rejection rather than a bushel flower stand.

## FZ-03 — Zone cut count is derived from unsold lots, not the persisted counter (Medium)

- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/zone-observability.ts#buildZoneAlerts` (lines 608–641, `cutCount: lots.length`)
- **Why:** the alert reports the number of flower lots still in `state.inventory` for the zone. Selling a lot removes it, so the reported cut count drops; a zone that cut twice and sold both lots reports zero cuts. The authoritative value is `stand.flowerCutting.cutsThisYear`. This misleads an agent about how many cuts remain in the annual cycle.
- **Re-verified:** `buildZoneAlerts` still sets `cutCount: lots.length` from `state.inventory` at `src/farmbench/engine/zone-observability.ts:639` (loop at 608-641), while `harvestZone` persists `flowerCutting.cutsThisYear + 1` at `crop-zones.ts:1199-1202` (source-verified). The zone record is currently cast to `{ id: string }` at `zone-observability.ts:609`, so the fix must widen that cast to read `cropStand.flowerCutting`.
- **Exact fix:** read the per-zone stand's `flowerCutting.cutsThisYear` and `expectedCutsPerYear` (fall back to lot count only when no stand exists) and report `cutCount: cutsThisYear`, plus `cutsRemaining`. Keep the lot-derived grade/vase-life lines.
- **Positive regression:** cut a zone twice, sell both lots; assert the alert still reports `cutCount: 2` and correct `cutsRemaining`.
- **Negative regression:** a zone with no flower stand must not synthesize a cut count from unrelated inventory; assert `cutCount: 0`.

## FZ-04 — Stale `realism_v1`/`standard` gating reference (Low)

- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/state/advanced-systems-state.ts#RulesetId` (line 15); `src/farmbench/engine/run-config.ts#resolveRunConfig` (line 241); `README.md` (line 13–14)
- **Why:** the prompt's still-open note says zone tools are `realism_v1`-gated under a recorded `standard` control and cites `README.md:14`. Current source has a single ruleset (`'realism_v1'`), `resolveRunConfig` always writes it, and `README.md:14` is the Requirements heading. The doc/schema text no longer matches the code.
- **Re-verified:** `RulesetId` is still the singleton union at `src/farmbench/engine/state/advanced-systems-state.ts:15`; `resolveRunConfig` still returns `rulesetId: 'realism_v1'` at `src/farmbench/engine/run-config.ts:241` (source-verified). Precision note: root `README.md:13` is the single-mode bullet and `README.md:15` (not 14) is the `## Requirements` heading; line 14 is blank.
- **Exact fix:** update the zone-tool documentation (and any `standard`-control wording) to state the single-ruleset reality, and remove the `standard` reference from the zone audit note.
- **Positive regression:** a doc-check that every `README.md:<n>` reference resolves to the named section.
- **Negative regression:** asserting a `standard` ruleset exists must fail, since `RulesetId` is the singleton union.

## FZ-05 — Silent zero unit conversion without a product id (Low)

- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/value-added-processing.ts#rawLotQuantityKg` (line 263); `src/farmbench/engine/postharvest.ts#lotQuantityKg` (line 215)
- **Why:** for a `bunch` lot, `rawLotQuantityKg` returns 0 when `productId` is missing or is not a flower id, instead of throwing. A caller that forgets the product id gets a zero-quantity batch rather than a clear error, which can look like "no capacity" instead of "wrong argument". Related id parsing (`zone-observability.ts:535-541`) also splits on the last `-`.
- **Re-verified:** the zero return is still at `src/farmbench/engine/value-added-processing.ts:272-281`; `lotQuantityKg` returns `undefined` for a bunch without a flower product id at `postharvest.ts:241-244` (source-verified).
- **Exact fix:** in `rawLotQuantityKg`, when `unit === FLOWER_SALE_UNIT` and the product id is absent/unknown, throw a typed `TypeError` naming the missing product id; keep the non-flower numeric path unchanged.
- **Positive regression:** `rawLotQuantityKg('bunch', 10, 'cut_flowers')` returns the net-weight kilograms.
- **Negative regression:** `rawLotQuantityKg('bunch', 10)` throws instead of returning 0.
- **Improved fix:** throwing from this shared helper would change existing typed failures into exceptions: the three callers (`value-added-processing.ts:636-643`, `715-729`, `904-908`) all pass `source.productId`, and the first two currently turn a 0 into `{ ok: false, code: 'INVALID_QUANTITY' }`. Prefer returning `undefined` for a bunch without a known flower product id (matching `lotQuantityKg`) and have each caller map that to a typed `UNKNOWN_PRODUCT`/`VALIDATION_ERROR` with the enabling step; keep the non-flower numeric path unchanged.

## New findings (enhancement pass)

## NEW-01 (Low) - `lotZoneIdFromId` fallback can never resolve a `-cutN` lot

- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/zone-observability.ts#lotZoneIdFromId` (lines 535-541); `src/farmbench/engine/crop-zones.ts#harvestZone` (line 1131)
- **Why:** zone cut lots are minted as `L-<field>-<zone>-<crop>-cut<N>` (`crop-zones.ts:1131`). `lotZoneIdFromId` strips `L-<field>-` and then splits on the *last* `-`, which is the `-cutN` separator, so it returns `<zone>-<crop>` and never equals a zone id. The alert only works because `harvestZone` stamps `zoneId` on the lot (`crop-zones.ts:1156-1160`); any lot that loses `zoneId` (split/consolidated inventory) is silently mis-attributed or dropped from the flower alert.
- **Exact fix:** strip a trailing `-cut\d+` suffix before the last-`-` split, or resolve the zone by longest-prefix match against the field's known zone ids; return `null` when nothing matches.
- **Positive regression:** `lotZoneIdFromId('L-F1-Z01-cut_flowers-cut2', 'F1')` returns `Z01`.
- **Negative regression:** `lotZoneIdFromId('L-F1-Z99-corn', 'F1')` returns `null` (not `Z99-corn`), and a non-flower lot is never attributed to a zone.

## NEW-02 (Low) - A flower zone planted without a cutting plan becomes permanently unharvestable

- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/crop-zones.ts#plantZone` (lines 510-520, 1058-1065); `src/farmbench/engine/phenology.ts#flowerStandHarvestReady` (lines 335-341); `src/farmbench/engine/crop-zones.ts#validateZonePlant` (lines 322-432)
- **Why:** when `cuttingPlan` is omitted, `plantZone` creates a flower stand with no `flowerCutting` ledger. `flowerStandHarvestReady` then returns `false` forever (no cut ledger), and a forced harvest throws `FLOWER_QUALITY_MISSING` (`crop-zones.ts:1058-1065`), so the zone stays occupied and the seed cost is sunk. `validateZonePlant` has no flower cutting-plan gate. The live caller supplies the plan because both flower crops have catalog `cutting` (`crop-zone-commit.ts:321-327`, `370-376`), so this is latent, not live.
- **Exact fix:** in `validateZonePlant`, reject `isFlowerCropId(input.cropId) && input.cuttingPlan === undefined` with a typed code (e.g. `FLOWER_CUTTING_PLAN_REQUIRED`), or derive the plan from the crop catalog inside `plantZone` instead of trusting the caller.
- **Positive regression:** plant `cut_flowers` with the catalog cutting plan; the stand carries `flowerCutting` and `isZoneHarvestReady` can become true in a window.
- **Negative regression:** plant `cut_flowers` with no `cuttingPlan`; assert the typed rejection before the stand is written, and no zone is left occupied.

## Enhancement pass summary

| Finding | Disposition |
|---|---|
| FZ-01 | Confirmed (Medium); fix valid, improved to reject the trivial all-undefined pass |
| FZ-02 | Confirmed (Medium); fix valid |
| FZ-03 | Confirmed (Medium); fix valid, requires widening the zone cast |
| FZ-04 | Confirmed (Low); README line detail corrected (Requirements is line 15) |
| FZ-05 | Confirmed (Low); fix needs improvement (throw would regress typed callers) |
| NEW-01 | New (Low) - cut-lot zone fallback mis-parse |
| NEW-02 | New (Low) - flower plant without a cutting plan is a dead end |

Counts: 5 confirmed, 0 corrected, 0 invalidated, 2 new. Original verdict **Partially functional** -> enhanced **Partially functional** (unchanged).

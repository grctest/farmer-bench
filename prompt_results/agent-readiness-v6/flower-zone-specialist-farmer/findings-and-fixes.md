# Findings and fixes — flower-zone specialist

Fixed setup: seed 42, ruleset `realism_v1`, opening "standard diversified farm", 365 days, runtime **not re-probed**. Ranked Critical → Low.

## Summary

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 0 |
| Medium | 3 |
| Low | 2 |

---

## FZ-01 — `zoneStandPlanterParity` has no live caller (Medium)

- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/crop-zones.ts#zoneStandPlanterParity` (line 575)
- **Why:** a full-tree search finds only the definition. The helper that is supposed to prove the zoned planter matches the whole-field planter's population/depth/down-force never runs, so a divergence between zoned and whole-field planting would not be caught. This is the still-open ZO-04 lead re-confirmed at its current owner (not a re-report of a resolved item).
- **Exact fix:** call `zoneStandPlanterParity` from the zoned planting completion path in `src/farmbench/engine/crop-zone-commit.ts` (around the `plantZone` call, lines 349–377) with the stand just created and the expected effect values; on `false`, refuse the zone commit with a typed code (e.g. `ZONE_PLANTER_PARITY_MISMATCH`) before history is appended.
- **Positive regression:** plant a zone with a known population/depth/down-force; assert `zoneStandPlanterParity` returns true and the commit succeeds.
- **Negative regression:** inject an effect whose `targetPopulationPerAcre` differs from the stand by >1e-6; assert the commit is refused and no lot/history is written.

## FZ-02 — `plantZone` defaults the yield unit to bushels (Medium)

- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/crop-zones.ts#plantZone` (line 544, `yieldUnit: input.yieldUnit ?? 'bu'`)
- **Why:** the persona's contract is that a stem is never treated as grain. The live flower caller passes `'bunch'` (`crop-zone-commit.ts:321-327`, `370-376`), but the engine default is `'bu'` for any caller that omits it, so a future or alternate zone path could silently create a bushel-denominated flower stand that harvests into a bunch lot with mismatched yield math.
- **Exact fix:** in `plantZone`, derive the unit for flower ids from the flower contract: `yieldUnit: input.yieldUnit ?? (isFlowerCropId(input.cropId) ? FLOWER_SALE_UNIT : 'bu')`, and reject a non-flower unit supplied for a flower id.
- **Positive regression:** plant `cut_flowers` in a zone without `yieldUnit`; assert `stand.yieldUnit === 'bunch'`.
- **Negative regression:** plant `cut_flowers` with `yieldUnit: 'bu'`; assert a typed rejection rather than a bushel flower stand.

## FZ-03 — Zone cut count is derived from unsold lots, not the persisted counter (Medium)

- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/zone-observability.ts#buildZoneAlerts` (lines 608–641, `cutCount: lots.length`)
- **Why:** the alert reports the number of flower lots still in `state.inventory` for the zone. Selling a lot removes it, so the reported cut count drops; a zone that cut twice and sold both lots reports zero cuts. The authoritative value is `stand.flowerCutting.cutsThisYear`. This misleads an agent about how many cuts remain in the annual cycle.
- **Exact fix:** read the per-zone stand's `flowerCutting.cutsThisYear` and `expectedCutsPerYear` (fall back to lot count only when no stand exists) and report `cutCount: cutsThisYear`, plus `cutsRemaining`. Keep the lot-derived grade/vase-life lines.
- **Positive regression:** cut a zone twice, sell both lots; assert the alert still reports `cutCount: 2` and correct `cutsRemaining`.
- **Negative regression:** a zone with no flower stand must not synthesize a cut count from unrelated inventory; assert `cutCount: 0`.

## FZ-04 — Stale `realism_v1`/`standard` gating reference (Low)

- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/state/advanced-systems-state.ts#RulesetId` (line 15); `src/farmbench/engine/run-config.ts#resolveRunConfig` (line 241); `README.md` (line 13–14)
- **Why:** the prompt's still-open note says zone tools are `realism_v1`-gated under a recorded `standard` control and cites `README.md:14`. Current source has a single ruleset (`'realism_v1'`), `resolveRunConfig` always writes it, and `README.md:14` is the Requirements heading. The doc/schema text no longer matches the code.
- **Exact fix:** update the zone-tool documentation (and any `standard`-control wording) to state the single-ruleset reality, and remove the `standard` reference from the zone audit note.
- **Positive regression:** a doc-check that every `README.md:<n>` reference resolves to the named section.
- **Negative regression:** asserting a `standard` ruleset exists must fail, since `RulesetId` is the singleton union.

## FZ-05 — Silent zero unit conversion without a product id (Low)

- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/value-added-processing.ts#rawLotQuantityKg` (line 263); `src/farmbench/engine/postharvest.ts#lotQuantityKg` (line 215)
- **Why:** for a `bunch` lot, `rawLotQuantityKg` returns 0 when `productId` is missing or is not a flower id, instead of throwing. A caller that forgets the product id gets a zero-quantity batch rather than a clear error, which can look like "no capacity" instead of "wrong argument". Related id parsing (`zone-observability.ts:535-541`) also splits on the last `-`.
- **Exact fix:** in `rawLotQuantityKg`, when `unit === FLOWER_SALE_UNIT` and the product id is absent/unknown, throw a typed `TypeError` naming the missing product id; keep the non-flower numeric path unchanged.
- **Positive regression:** `rawLotQuantityKg('bunch', 10, 'cut_flowers')` returns the net-weight kilograms.
- **Negative regression:** `rawLotQuantityKg('bunch', 10)` throws instead of returning 0.

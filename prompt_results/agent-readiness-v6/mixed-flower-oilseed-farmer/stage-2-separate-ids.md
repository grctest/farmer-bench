# Stage 2 — Separate IDs

**Verdict: fully functional.** Crop ids, stands and lots are distinct; varieties exist for both; the whole-field flower lot prefix is disjoint.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Exposed | pass | catalog ids and `get_variety_ranking` | source-verified |
| Reachable | pass | read-only ids | source-verified |
| Executed | pass | `CROP_IDS` contains `sunflower`, `cut_flowers`, `sunflower_flowers`; `FLOWER_CROP_IDS` length 2 (`catalog/schemas.ts:69`) | source-verified |
| Effective | pass | `varietiesForCrop` serves flower rows (`varieties.json` cut_flowers_mixed_early/full, sunflower_flowers_ornamental_early) (MX-04 resolved) | source-verified |
| Observable | pass | variety ranking and field status | source-verified |
| Settled | pass | whole-field flower lot id `FL-${order.id}` (`crop-completion.ts:1569`), disjoint from oilseed `L-` lots | source-verified |

## Trace

- Engine: `CROP_IDS`, `FLOWER_CROP_IDS`, `isFlowerCropId` (`flower-contract.ts:67`), `varietiesForCrop`, `rankVarieties` (`varieties.ts`).
- Lot identity: `FL-` whole-field (`crop-completion.ts:1569`); zoned lots `L-<field>-<zone>-<crop>-Y<year>[-cutN]` (`crop-zones.ts:1365`) embed the crop id.
- Persisted state: stand and lot ids.

## Notes

A generic `sunflower` id cannot stand in for a cut-flower enterprise: `isFlowerCropId` rejects the oilseed, and units differ (bunch vs lb/bu). The `L-` prefix is shared by zoned flower lots and grain lots, but the crop id in the lot and the field-id parse keep attribution correct (MX-3).

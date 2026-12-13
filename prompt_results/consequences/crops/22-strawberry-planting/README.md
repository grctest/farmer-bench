# Consequence audit — strawberry planting block

Fresh source audit of one `strawberry` perennial block, the only profile that bears in one year and whose yield/price are tagged `FAST_BEARING_PERENNIAL_PROVISIONAL`. A planting id is an engine `PERENNIAL_PROFILES` block id, **not** a catalog `CROP_IDS` entry; no annual crop id or plant path is invented. Replaces the earlier run. Runtime behavior was **not re-probed**; claims are **source-verified** unless labelled `committed-artifact` or `historical`.

## Run identity

| Field | Value |
|---|---|
| Seed / ruleset | 1 (seeds 2 and 3 declared, not re-probed) / `standard` |
| Observability / livestock detail | `full` / `herd` |
| Perturbation / difficulty / stance | `baseline` / `standard` / `pragmatist` |
| Horizon | 365 days; 730 for stand-loss/second-season claims |
| Realism seam | `realism_v1` where weather/frost seams are named |
| Evidence classes | source-verified, committed-artifact, historical; no runtime-probed evidence |

## Overall verdict

**Partially functional.**

- **Technical support:** Partially functional. Establishment, NAV structure, wrap-aware dormant prune, in-window thin, owner-hour cap, first-year harvest, biennial history, skipped-year backfill, paid removal and instant-sale fruit settlement are implemented. The provisional haircut is engine-owned at harvest and cannot be removed by a caller. The thin has no bearing benefit, in-life disease has no acquisition path, and advisory history can evict real records.
- **Economic result:** Partially functional. Unlike the orchard profiles, strawberry can bear inside a 365-day run; the first-year lot is valued at a haircut of the provisional yield/price and the sale tool preserves the provisional disclosure. `sample` fruit can only be disposed at a flat cost. The haircut is a flat register tolerance, not a calibrated band.
- **Not fully functional** for the care-contract seams, and no runtime probe was authorized.

## Coverage caveats

- `strawberry` is absent from `CROP_IDS`; `isPerennialCropId` and `get_perennial_profiles` are the identity surface.
- Salvable NAV structure id is `PERENNIAL-<fieldId>`.
- Provisional tag: `FAST_BEARING_PERENNIAL_PROVISIONAL` (`perennial-fast-bearing-yield-price`) with `fastBearingProvisionalHaircutPct` read from the source register tolerance (default 50).
- Fruit settles through `sell_perennial_fruit`; no cooler/cold-chain seam exists for fruit.
- Owner hours are capped only when the `wellbeing` seam exists (present in the default scenario).

# Consequence audit — cherry orchard block

Fresh source audit of one `cherry` perennial block. A block id is an engine `PERENNIAL_PROFILES` id, **not** a catalog `CROP_IDS` entry; no annual crop id or plant path is invented. Replaces the earlier run. Runtime behavior was **not re-probed**; claims are **source-verified** unless labelled `committed-artifact` or `historical`.

## Run identity

| Field | Value |
|---|---|
| Seed / ruleset | 1 (seeds 2 and 3 declared, not re-probed) / `standard` |
| Observability / livestock detail | `full` / `herd` |
| Perturbation / difficulty / stance | `baseline` / `standard` / `pragmatist` |
| Horizon | 365 days; 730 for bearing/removal claims |
| Realism seam | `realism_v1` where weather/frost seams are named |
| Evidence classes | source-verified, committed-artifact, historical; no runtime-probed evidence |

## Overall verdict

**Partially functional.**

- **Technical support:** Partially functional. Establishment, NAV structure, wrap-aware dormant prune, in-window thin, owner-hour cap, harvest grading, biennial history, skipped-year backfill, paid removal and instant-sale fruit settlement are implemented. The thin has no bearing benefit, in-life disease has no acquisition path, and advisory history can evict real records.
- **Economic result:** Partially functional. Cherry has the longest bearing gate (5 years), so a 365- or 730-day run from establishment cannot reach a harvest; the only in-window economics are the capital exit and any pre-existing bearing block. `sample` fruit can only be disposed at a flat cost; bearing lots settle at quality-adjusted book value with no caller price.
- **Not fully functional** for those care-contract seams, and no runtime probe was authorized.

## Coverage caveats

- `cherry` is absent from `CROP_IDS`; `isPerennialCropId` and `get_perennial_profiles` are the identity surface.
- Salvable NAV structure id is `PERENNIAL-<fieldId>`.
- Fruit settles through `sell_perennial_fruit`; no cooler/cold-chain seam exists for fruit.
- Owner hours are capped only when the `wellbeing` seam exists (present in the default scenario).

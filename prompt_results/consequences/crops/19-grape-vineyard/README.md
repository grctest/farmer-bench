# Consequence audit — grape vineyard block

Fresh source audit of one `grape` perennial block (label **Vineyard**). A vineyard id is an engine `PERENNIAL_PROFILES` block id, **not** a catalog `CROP_IDS` entry; no annual crop id or plant path is invented. Replaces the earlier run. Runtime behavior was **not re-probed**; claims are **source-verified** unless labelled `committed-artifact` or `historical`.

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

- **Technical support:** Partially functional. Establishment, NAV structure, wrap-aware prune window, thin window, owner-hour cap, harvest grading, biennial history, skipped-year backfill, paid removal and instant-sale fruit settlement are implemented. Gaps: the thin has no bearing benefit, in-life disease has no acquisition path, and advisory history can evict real records.
- **Economic result:** Partially functional. A juvenile vineyard cannot monetise in 365 days (bearing at year 3); the capital exit returns structure resale; refused `sample` lots can only be disposed at a flat cost. Bearing lots sell at quality-adjusted book value with no caller price.
- **Not fully functional** for the same care-contract seams as the other perennial blocks, and no runtime probe was authorized.

## Coverage caveats

- `grape` is absent from `CROP_IDS`; `isPerennialCropId` and `get_perennial_profiles` are the identity surface.
- Salvable NAV structure id is `PERENNIAL-<fieldId>`.
- Fruit settles through `sell_perennial_fruit`; there is no cooler/cold-chain seam for fruit.
- Owner hours are capped only when the `wellbeing` seam exists (present in the default scenario); otherwise the tool discloses an advisory gate.

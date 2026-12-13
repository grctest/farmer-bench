# Consequence audit — apple orchard block

Fresh source audit of one `apple` perennial block. An orchard id is an engine `PERENNIAL_PROFILES` block id, **not** a catalog `CROP_IDS` entry; no annual crop id or plant path is invented. Replaces the earlier run. Runtime behavior was **not re-probed**; claims are **source-verified** unless labelled `committed-artifact` or `historical`.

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

- **Technical support:** Partially functional. Establishment, NAV structure, prune/thin windows, owner-hour cap, harvest grading, biennial history, skipped-year backfill, paid removal and instant-sale fruit settlement are implemented and reachable. Gaps: the mandated annual thin has no bearing benefit (load starts at target and only an above-target load is penalised), disease pressure has no live acquisition path after establishment, and advisory yield entries can evict real history.
- **Economic result:** Partially functional. A juvenile block cannot monetise inside a 365-day run (apple bears at year 4); the capital exit returns structure resale, and a refused `sample` grade can only be disposed at a flat cost. A bearing block sells at quality-adjusted book value with no caller price.
- **Not fully functional** because the thin/owner-hour/disease seams leave the care contract incomplete and no runtime probe was authorized.

## Coverage caveats

- `apple` is absent from `CROP_IDS`; `isPerennialCropId` is the identity guard and `get_perennial_profiles` is the surface.
- Salvable NAV structure id is `PERENNIAL-<fieldId>`.
- Fruit lots settle through `sell_perennial_fruit` only; there is no cooler or cold-chain seam for fruit (instant-sale basis is disclosed on every lot).
- Owner hours are enforced only when the `wellbeing` seam exists; it is present in the default scenario (`src/farmbench/engine/scenario.ts`), and the gate otherwise discloses `ownerHourGate: 'advisory'`.

# Consequence audit — annual cut flowers

Fresh source audit of `cut_flowers` (annual repeat-cut ornamental, four cuts/year, bunch-denominated florist lots). Replaces the earlier run in this folder. Runtime behavior was **not re-probed**; every material claim is **source-verified** unless labelled `committed-artifact` or `historical`.

## Run identity

| Field | Value |
|---|---|
| Seed / ruleset | 1 (seeds 2 and 3 declared, not re-probed) / `standard` |
| Observability / livestock detail | `full` / `herd` |
| Perturbation / difficulty / stance | `baseline` / `standard` / `pragmatist` |
| Horizon | 365 days; 730 for stand-carry-over and year-boundary claims |
| Realism seam | `realism_v1` only where zone/weather seams are named |
| Evidence classes | source-verified, committed-artifact, historical; no runtime-probed evidence |

## Overall verdict

**Partially functional.**

- **Technical support:** Partially functional. Identity, bunch units, per-cut readiness, cut windows, grading, cold-chain decay, capacity gates, demand-cap settlement and paid disposal are implemented and wired. Two structural gaps remain: a one-year flower stand is never expired at the year boundary while its cut allowance resets (a second season of cuts), and cut labour/PPE/shift-cap preconditions are advisory because completion posts a fallback wage line when `postFlowerCutLabour` refuses.
- **Economic result:** Partially functional. `settle_florist_demand` prices from persisted grade/lot state and enforces the annual demand cap and a once-per-crop/year/day key; the direct florist and cull channels route by persisted grade. A partial demand settlement force-culls the untouched remainder of every taken lot, and a fully refused settlement still records a zero-revenue row that blocks a same-day retry.
- **Verdict not "fully functional"** because the stand-life and labour-gate gaps are reachable in a normal run, and no runtime probe was authorized to prove dispatcher success.

## Coverage caveats

- Zoned flower harvest (`harvestZone` and `-cutN` lots) is a `realism_v1` seam; in `standard` only the whole-field path runs.
- Dynamic field, zone and lot ids come from persisted state and are written as placeholders.
- `cut_flowers` is never conflated with oilseed `sunflower` or `sunflower_flowers`; bunch units are used throughout.
- Frost hardiness is reported as published: `FROST_CROP_HARDINESS_C.cut_flowers = 2` °C and listed in `FROST_HARDINESS_PROVISIONAL_CROP_IDS`; the stand-kill helper defaults the same crop to 0 °C (seam gap, CF-04).

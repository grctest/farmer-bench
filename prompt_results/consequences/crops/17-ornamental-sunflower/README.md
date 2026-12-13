# Consequence audit — ornamental sunflower cut stems

Fresh source audit of `sunflower_flowers` (annual ornamental sunflower, three cuts/year, `fs25_boosted` pollination, 8 stems/bunch, sclerotinia rotation host). Replaces the earlier run in this folder. Runtime behavior was **not re-probed**; claims are **source-verified** unless labelled `committed-artifact` or `historical`.

## Run identity

| Field | Value |
|---|---|
| Seed / ruleset | 1 (seeds 2 and 3 declared, not re-probed) / `standard` |
| Observability / livestock detail | `full` / `herd` |
| Perturbation / difficulty / stance | `baseline` / `standard` / `pragmatist` |
| Horizon | 365 days; 730 for stand carry-over and year-boundary claims |
| Realism seam | `realism_v1` only where zone/weather/pollination seams are named |
| Evidence classes | source-verified, committed-artifact, historical; no runtime-probed evidence |

## Overall verdict

**Partially functional.**

- **Technical support:** Partially functional. The crop is correctly kept distinct from oilseed `sunflower` (bunch unit, closed `FLOWER_CROP_IDS` set), with three catalog cut windows, per-cut 720 °C·d readiness, state-derived a/b/c/cull grading, cold-chain decay, cooler capacity gates, demand-capped florist settlement and paid cull disposal. Two structural gaps remain: a one-year stand is never expired while its cut allowance renews, and cut labour/PPE/shift-cap preconditions are advisory at completion.
- **Economic result:** Partially functional. Persisted grade is the authority at every outlet and cull is excluded from florist money; but partial demand settlement force-culls the remainder, and the shared sclerotinia interval is asymmetric (successor `sunflower_flowers` defaults to a one-year rotation interval while `sunflower` uses two).
- **Not fully functional** because the stand-life and labour-gate gaps are reachable in a normal run, and no runtime probe was authorized.

## Coverage caveats

- Zoned flower harvest is a `realism_v1` seam; only the whole-field path runs in `standard`.
- Dynamic field/zone/lot ids come from persisted state and are placeholders here.
- Pollination is `fs25_boosted`: `CROP_POLLINATION.sunflower_flowers = [0.5 hives/ac, 0.5 sensitivity]`; the catalog flag and engine band agree.
- Frost hardiness is `FROST_CROP_HARDINESS_C.sunflower_flowers = 2` °C, listed as provisional; the stand-kill helper defaults it to 0 °C (seam gap, OS-04).

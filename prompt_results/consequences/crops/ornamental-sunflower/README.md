# Consequence audit — ornamental sunflower cut stems (`sunflower_flowers`)

Scope: `sunflower_flowers` (catalog `FLOWER_CROP_IDS` member, `stand_life_years: 1`, `fs25_boosted` pollination; 18,000 seeds/ac; 720 °C·d per cut; base 6.7 °C / upper 38 °C; planting days 121–166; 95 lb N/ac; three cut windows July/August/September 5–25), the stand cut counter (`expectedCutsPerYear: 3`), bunch lots (8 stems/bunch), the `flower_cooler`, and the florist/rotation outlet. This is **never** the oilseed `sunflower`.

## Run identity

| Item | Value |
|---|---|
| Seed / ruleset | `1` / `standard` |
| Observability / livestock detail | `full` / `herd` |
| Perturbation / difficulty / stance | `baseline` / `standard` / `pragmatist` |
| Horizon | 365 days; 730 for year-boundary |
| Realism variant | `realism_v1` where zone/weather/pollination seams matter |
| Runtime probing | **Not re-probed** (no tests, lint, typecheck, `lat check`, probe or provider). |

Evidence classes: **source-verified**, **committed-artifact**, **runtime-probed** (none), **historical** (prior audits not consulted).

## Overall verdict

**Partially functional.**

- Technical support: cut-window gating, per-cut GDD, harvest grading, cooler rejection codes, nightly vase-life decay, florist demand cap, sclerotinia rotation membership, cull disposal and cut-cycle rollover replay are implemented. The unharvested carry-over marker is absent, and no dedicated pollination-shortfall alert was found.
- Economic result: 5,400 bunch/ac at 900¢/bunch ceiling across three cuts, with hive, cooler and cutting labour costs. No budget was computed.

## Coverage caveats

- `lat.md` read once this session (core set); web-client/operator-dashboard/livestock docs not re-read.
- Three-cut and hive scenarios are source-derived, not executed.

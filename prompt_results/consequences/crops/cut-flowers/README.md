# Consequence audit — annual cut flowers (`cut_flowers`)

Scope: `cut_flowers` (catalog `FLOWER_CROP_IDS` member, `stand_life_years: 1`; 45,000 seeds/ac; 650 °C·d per cut; planting days 91–140; four per-cut windows June–September 1–20; `light` pollination; 130 lb N/ac reference), the stand cut counter (`createFlowerCuttingState`, `expectedCutsPerYear: 4`), bunch lots (`cut_flowers:<grade>`, grades `florist_a/b/c/cull`), the `flower_cooler` (3.5 °C / 92.5% RH), and the florist demand outlet.

## Run identity

| Item | Value |
|---|---|
| Seed / ruleset | `1` / `standard` |
| Observability / livestock detail | `full` / `herd` |
| Perturbation / difficulty / stance | `baseline` / `standard` / `pragmatist` |
| Horizon | 365 days; 730 for year-boundary / stand carry-over |
| Realism variant | `realism_v1` where zone/weather seams matter |
| Runtime probing | **Not re-probed** (no tests, lint, typecheck, `lat check`, probe or provider). |

Evidence classes: **source-verified**, **committed-artifact**, **runtime-probed** (none), **historical** (prior audits not consulted).

## Overall verdict

**Partially functional.**

- Technical support: cut-window gating, per-cut GDD, harvest grading, cooler rejection codes, nightly vase-life decay, florist demand cap and cull disposal are implemented with live callers, and the cut-cycle rollover replay is pinned. Gaps remain around the unharvested carry-over marker and the depth of contamination modeling.
- Economic result: 12,000 bunch/ac at 650¢/bunch ceiling with four cuts, cooler and cutting labour costs. No budget was computed.

## Coverage caveats

- `lat.md` read once this session (core set); web-client/operator-dashboard/livestock docs not re-read.
- Four-cut and cooler-contention scenarios are source-derived, not executed.

# Consequence audit — sugar beet (`sugar_beet`)

Scope: `sugar_beet` stand (plant Mar 25–Apr 30, opt Apr 1–20; 1,550 GDD at 4.4/30 °C; final planting day 130), crop-scoped machine `beet_defoliator_lifter`, cooperative buyer `coop_contract` (contract-gated), clamp (10–30 day holding under frost protection) and following field (mandatory next-season plow, three-year rotation).

## Run identity

| Item | Value |
|---|---|
| Seed / ruleset | `1` / `standard` |
| Observability / livestock detail | `full` / `herd` |
| Perturbation / difficulty / stance | `baseline` / `standard` / `pragmatist` |
| Horizon | 365 days; 730 for rotation and year-boundary |
| Realism variant | `realism_v1` for zone/frost seams |
| Runtime probing | **Not re-probed** (no tests, lint, typecheck, `lat check`, probe or provider). |

Evidence classes: **source-verified**, **committed-artifact**, **runtime-probed** (none), **historical** (prior audits not consulted).

## Overall verdict

**Partially functional.**

- Technical support: sugar/tare bands, value factor, clamp holding window, paid clamp protection, frost exposure, machine scope, coop settlement and plow obligation are implemented. The value-factor-above-1 cash path is real (see F1) and needs a double-count check. No unharvested marker exists for sugar beet.
- Economic result: 35 t/ac at 4,800¢/t cooperative contract; without a contract the crop takes the 0.8 spot fallback (not strict). No budget was computed.

## Coverage caveats

- `lat.md` read once this session (core set); web-client/operator-dashboard/livestock docs not re-read.
- Clamp and value-factor scenarios are source-derived, not executed.

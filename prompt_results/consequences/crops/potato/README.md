# Consequence audit — potato (`potato`)

Scope: `potato` stand (plant Mar 25–May 5, opt Apr 5–25; 1,350 GDD at 7.2/29 °C; final planting day 140), crop-scoped machines `potato_planter_4row`/`potato_harvester_2row`, a solanaceous predecessor, contract/specialty buyers (`processor`, `food_hub`, `direct_csa`) and the cellar/cure.

## Run identity

| Item | Value |
|---|---|
| Seed / ruleset | `1` / `standard` |
| Observability / livestock detail | `full` / `herd` |
| Perturbation / difficulty / stance | `baseline` / `standard` / `pragmatist` |
| Horizon | 365 days; 730 for rotation/pathogen and year-boundary |
| Realism variant | `realism_v1` for zone/weather seams |
| Runtime probing | **Not re-probed** (no tests, lint, typecheck, `lat check`, probe or provider). |

Evidence classes: **source-verified**, **committed-artifact**, **runtime-probed** (none), **historical** (prior audits not consulted).

## Overall verdict

**Partially functional.**

- Technical support: blight pressure, cure outcome, cellar rot, storability decay, excess-N grade cap, clamp protection, machine scope, contract gate, next-season plow obligation and paid disposal are implemented with live callers. No unharvested marker exists for potato (only the post-harvest plow marker), and machine-scope enforcement is the remaining area to probe.
- Economic result: 550 cwt/ac at 1,200¢/cwt; contract-discounted and strict (`CONTRACT_SALE_STRICT_CROPS`), so no sale without a signed buyer. No budget was computed.

## Coverage caveats

- `lat.md` read once this session (core set); web-client/operator-dashboard/livestock docs not re-read.
- Cure/cellar and machine-scope scenarios are source-derived, not executed.

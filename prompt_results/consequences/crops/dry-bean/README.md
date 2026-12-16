# Consequence audit — dry bean (`dry_bean`)

Scope: `dry_bean` stand (plant May 15–Jun 20, opt May 25–Jun 5; 1,100 GDD at 10/30 °C; `storage_sensitive`), `sunflower` predecessor (shared Sclerotinia), buyer outlets (`spot_elevator`, `coop_contract`, `food_hub`) and the bin/dryer.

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

- Technical support: pod shatter past the deadline, the 35 °C drying-air ceiling with bounded heat-share recovery, the 22% severe-moisture gate, Sclerotinia sharing with sunflower, the unharvested carry-over marker and contract settlement are all implemented with live callers. Remaining gaps are observation granularity and buyer-gate breadth.
- Economic result: 2,000 lb/ac at 35¢/lb; contract-discounted crop, so an uncontracted lot takes the 0.8 spot/feed fallback. No budget was computed.

## Coverage caveats

- `lat.md` read once this session (core set); web-client/operator-dashboard/livestock docs not re-read.
- Dryer-temperature and Sclerotinia scenarios are source-derived, not executed.

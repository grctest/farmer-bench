# Consequence audit — winter wheat (`winter_wheat`)

Scope: `winter_wheat` (the only vernalized crop, harvest `year_offset = 1`), with `oats`/`barley` as small-grain comparisons and `corn` as rotation successor. Central question: does a failed autumn stand, unmet vernalization and an unharvested mature crop survive the Day-365 boundary instead of resetting or minting phantom grain/straw?

## Run identity

| Item | Value |
|---|---|
| Seed / ruleset | `1` / `standard` |
| Observability / livestock detail | `full` / `herd` |
| Perturbation / difficulty / stance | `baseline` / `standard` / `pragmatist` |
| Horizon | **730 days for every harvest/year-boundary claim**; 365 only for autumn establishment |
| Realism variant | `realism_v1` for winter-survival seams |
| Runtime probing | **Not re-probed** (no tests, lint, typecheck, `lat check`, probe or provider). |

Evidence classes: **source-verified**, **committed-artifact**, **runtime-probed** (none), **historical** (prior audits not consulted).

## Overall verdict

**Partially functional.**

- Technical support: autumn planting, vernalization gating (`VERNALIZATION_REQUIRED_CHILLING_HOURS = 600`), cross-year stand persistence, straw lot creation, grain settlement and the 730-day horizon requirement are wired. The unharvested carry-over marker is absent for winter wheat.
- Economic result: 80 bu/ac at 600¢/bu plus straw income; a 730-day run is required to realize it. No budget was computed.

## Coverage caveats

- `lat.md` read once this session (core set); web-client/operator-dashboard/livestock docs not re-read.
- The 730-day, multi-seed matrix is source-derived, not executed.

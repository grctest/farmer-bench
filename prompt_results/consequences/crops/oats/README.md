# Consequence audit — oats (`oats`)

Scope: `oats` as a cool-season small grain quoted in bushels on a 32 lb/bu basis, a possible nurse crop, with `winter_wheat` as small-grain comparison and `corn` as the 56 lb/bu contrast. Focus: early frost, drought at boot, wet/mouldy harvest, never harvesting, damp high-airflow storage, and bushel accounting on plant and replant.

## Run identity

| Item | Value |
|---|---|
| Seed / ruleset | `1` / `standard` |
| Observability / livestock detail | `full` / `herd` |
| Perturbation / difficulty / stance | `baseline` / `standard` / `pragmatist` |
| Horizon | 365 days; 730 for year-boundary |
| Realism variant | `realism_v1` for cool-site / wet-harvest seams |
| Runtime probing | **Not re-probed** (no tests, lint, typecheck, `lat check`, probe or provider). |

Evidence classes: **source-verified**, **committed-artifact**, **runtime-probed** (none), **historical** (prior audits not consulted).

## Overall verdict

**Partially functional.**

- Technical support: planting, stress, harvest, storage and sale are wired; oats resolves to its own 32 lb/bu bushel basis (`BUSHEL_WEIGHT_POUNDS.oats = 32`, `src/farmbench/core/units.ts:29-37`; `SEED_BUSHEL_CROP.oats = 'oats'`, `src/farmbench/catalog/seed-populations.ts:89-98`). The unharvested carry-over marker is absent for oats.
- Economic result: 90 bu/ac at 400¢/bu plus straw; contract-discounted crop with a 0.8 spot fallback without a signed buyer. No budget was computed.

## Coverage caveats

- `lat.md` read once this session (core set); web-client/operator-dashboard/livestock docs not re-read.
- Multi-seed and 730-day outcomes are source-derived, not executed.

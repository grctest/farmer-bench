# Consequence audit — canola (`canola`, spring type)

Scope: `canola` (5.5 lb/ac seed, 0.65 stand, `fs25_boosted` pollination, pod shatter, small-seed self-heating, **no legume N credit**) with `soybean`/`alfalfa`/`cover_mix` as legume-credit sources and `sunflower` as oilseed comparison.

## Run identity

| Item | Value |
|---|---|
| Seed / ruleset | `1` / `standard` |
| Observability / livestock detail | `full` / `herd` |
| Perturbation / difficulty / stance | `baseline` / `standard` / `pragmatist` |
| Horizon | 365 days; 730 for year-boundary / two-year rotation |
| Realism variant | `realism_v1` for crusting and small-seed storage seams |
| Runtime probing | **Not re-probed** (no tests, lint, typecheck, `lat check`, probe or provider). |

Evidence classes: **source-verified**, **committed-artifact**, **runtime-probed** (none), **historical** (prior audits not consulted).

## Overall verdict

**Partially functional.**

- Technical support: crusting/crust alert, pollination boost, shatter, small-seed storage and settlement are wired; the negative legume-credit claim holds at `refinedRotationQualityFactor` (the +2% predecessor credit is granted to everyone *except* canola). The unharvested carry-over marker is absent for canola.
- Economic result: 60 bu/ac at 1,050¢/bu on a 5.5 lb/ac seed rate; no contract fallback set applies. No budget was computed.

## Coverage caveats

- `lat.md` read once this session (core set); web-client/operator-dashboard/livestock docs not re-read.
- Legume-predecessor and hived/unhived comparisons are source-derived, not executed.

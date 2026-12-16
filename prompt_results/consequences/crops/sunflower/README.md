# Consequence audit — sunflower (`sunflower`)

Scope: `sunflower` (2,200 lb/ac at 25¢/lb, `fs25_boosted` pollination, shares Sclerotinia with `dry_bean`, damp oilseed self-heats) with `dry_bean` as pathogen partner and `corn` as header/unit comparison. Focus: late frost at flowering/seed fill, no hives, missed head-rot spray, shatter/bird damage, never harvesting, damp bin.

## Run identity

| Item | Value |
|---|---|
| Seed / ruleset | `1` / `standard` |
| Observability / livestock detail | `full` / `herd` |
| Perturbation / difficulty / stance | `baseline` / `standard` / `pragmatist` |
| Horizon | 365 days; 730 for year-boundary / two-year rotation |
| Realism variant | `realism_v1` for pollination and head-rot weather seams |
| Runtime probing | **Not re-probed** (no tests, lint, typecheck, `lat check`, probe or provider). |

Evidence classes: **source-verified**, **committed-artifact**, **runtime-probed** (none), **historical** (prior audits not consulted).

## Overall verdict

**Partially functional.**

- Technical support: pounds-based yield/price, pollination boost, timed Sclerotinia grade, bird/shatter exposure, oilseed storage and settlement are wired; the unharvested carry-over marker is absent for sunflower.
- Economic result: 2,200 lb/ac at 25¢/lb ≈ 55,000¢/acre gross at ceiling, with contract-discounted settlement (0.8 fallback without a signed oil buyer). No budget was computed.

## Coverage caveats

- `lat.md` read once this session (core set); web-client/operator-dashboard/livestock docs not re-read.
- Hived vs unhived and dry-bean-predecessor comparisons are source-derived, not executed.

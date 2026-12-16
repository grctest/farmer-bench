# Consequence audit — alfalfa (`alfalfa`)

Scope: the `alfalfa` perennial forage stand (seed Aug 10–Sep 10, final planting day 250; 1,000 GDD per cut at 5/30 °C; cuts in months 5, 6, 8, 9), crop-scoped forage cutter, follower stand (+2% rotation quality), forage buyers (`processor`, `feed_mill`, `coop_contract`) and the hay store (bale 14–16%, safe 15–18%, severe near 22%).

## Run identity

| Item | Value |
|---|---|
| Seed / ruleset | `1` / `standard` |
| Observability / livestock detail | `full` / `herd` |
| Perturbation / difficulty / stance | `baseline` / `standard` / `pragmatist` |
| Horizon | 365 days; 730+ for stand-age decline |
| Realism variant | `realism_v1` for zone/weather seams |
| Runtime probing | **Not re-probed** (no tests, lint, typecheck, `lat check`, probe or provider). |

Evidence classes: **source-verified**, **committed-artifact**, **runtime-probed** (none), **historical** (prior audits not consulted).

## Overall verdict

**Partially functional.**

- Technical support: stand establishment and age factors, forage quality, rain/wet-bale hazards, combustion risk and the +2% follower credit are implemented; each cut lot is graded independently through the shared harvest path. The unharvested carry-over marker is absent for alfalfa.
- Economic result: 6 t/ac at 15,000¢/t across four cuts; contract-discounted settlement (0.8 fallback without a buyer). No budget was computed.

## Coverage caveats

- `lat.md` read once this session (core set); web-client/operator-dashboard/livestock docs not re-read.
- Stand-age decay and wet-bale scenarios are source-derived, not executed.

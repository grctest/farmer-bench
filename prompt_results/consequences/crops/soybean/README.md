# Consequence audit — soybean (`soybean`)

Scope: `soybean` as harvested oilseed **and** rotation partner (legume N credit, +2% quality), with `corn`, `alfalfa`, `cover_mix` as credit comparisons and the food-grade/high-oleic buyer as the specialty outlet.

## Run identity

| Item | Value |
|---|---|
| Seed / ruleset | `1` / `standard` |
| Observability / livestock detail | `full` / `herd` |
| Perturbation / difficulty / stance | `baseline` / `standard` / `pragmatist` |
| Horizon | 365 days; 730 for rotation/year-boundary |
| Realism variant | `realism_v1` for pollination and late-autumn moisture seams |
| Runtime probing | **Not re-probed** (no tests, lint, typecheck, `lat check`, probe or provider). |

Evidence classes: **source-verified**, **committed-artifact**, **runtime-probed** (none), **historical** (prior audits not consulted).

## Overall verdict

**Partially functional.**

- Technical support: harvest, storage and sale chains are wired; the legume N credit and rotation quality credit exist as live functions with callers. The unharvested carry-over marker is absent for soybean, and light pollination is a catalog effect consumed through the bee path.
- Economic result: 70 bu/ac at 1,150¢/bu plus a 40 lb/ac N credit is a positive-margin rotation enterprise; no budget was computed.

## Coverage caveats

- `lat.md` read once this session (core set); web-client/operator-dashboard/livestock docs not re-read.
- Multi-seed and 730-day outcomes are source-derived, not executed.

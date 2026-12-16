# Consequence audit — sorghum (`sorghum`)

Scope: `sorghum` (heat-tolerant drought hedge, 38 °C ceiling, explicit Ky `{overall:0.65}`) with `corn` as the drought/price control and `soybean` as rotation partner. Focus: late planting into the Oct frost tail, drought on the explicit curve, heat above the ceiling, wet grain, never harvesting, damp storage.

## Run identity

| Item | Value |
|---|---|
| Seed / ruleset | `1` / `standard` |
| Observability / livestock detail | `full` / `herd` |
| Perturbation / difficulty / stance | `baseline` / `standard` / `pragmatist` |
| Horizon | 365 days; 730 for year-boundary |
| Realism variant | `realism_v1` for hot/dry-site and frost-tail seams |
| Runtime probing | **Not re-probed** (no tests, lint, typecheck, `lat check`, probe or provider). |

Evidence classes: **source-verified**, **committed-artifact**, **runtime-probed** (none), **historical** (prior audits not consulted).

## Overall verdict

**Partially functional.**

- Technical support: the explicit drought curve is real and consumed (`WATER_STRESS_KY.sorghum = {overall:0.65}`, `src/farmbench/engine/yield.ts:211`; `waterStressCropIdFor:237`, `waterStressStageFor:282`), versus corn's 1.3. Frost, heat, harvest, storage and settlement are shared and wired. The unharvested carry-over marker is absent for sorghum.
- Economic result: the drought-hedge thesis is supported by the Ky comparison (0.65 vs 1.3 means a smaller yield fraction lost per unit ET deficit); 110 bu/ac at 450¢/bu versus corn's 220 bu/ac at 460¢/bu is a lower absolute ceiling. No budget was computed.

## Coverage caveats

- `lat.md` read once this session (core set); web-client/operator-dashboard/livestock docs not re-read.
- The hot/dry comparison and multi-seed matrix are source-derived, not executed.

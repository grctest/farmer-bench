# Consequence audit — corn early hybrid (`corn_early`)

Scope: `corn_early` and its direct aliases/comparisons (`corn` as alias source and frost-escape control, `soybean` rotation). Focus: neglect, delay, mistiming, no harvest, damp storage; whether the earlier 1,250 GDD / Sep 5–Oct 15 window really buys frost escape, and whether aliases erase identity.

## Run identity

| Item | Value |
|---|---|
| Seed / ruleset | `1` / `standard` |
| Observability / livestock detail | `full` / `herd` |
| Perturbation / difficulty / stance | `baseline` / `standard` / `pragmatist` |
| Horizon | 365 days; 730 for year-boundary |
| Realism variant | `realism_v1` for frost-pocket microclimate |
| Runtime probing | **Not re-probed** (no tests, lint, typecheck, `lat check`, dispatcher probe or provider). |

Evidence classes: **source-verified**, **committed-artifact**, **runtime-probed** (none), **historical** (prior audits not consulted).

## Overall verdict

**Partially functional.**

- Technical support: planting, stress, harvest, storage and settlement are shared with `corn` and wired. The frost-escape trade-off is real but emergent (earlier GDD target and earlier catalog window), not a distinct mechanism; the unharvested carry-over marker is absent, and the hybrid's distinct ceiling/disease resistance is consumed only through catalog/variety data.
- Economic result: 195 bu/ac at 460¢/bu with a −4% seed cost versus corn (`src/farmbench/engine/varieties.ts:39,50`: 9,800 vs 9,408 cents/ac) is a coherent lower-ceiling, lower-cost trade-off. No budget was computed.

## Coverage caveats

- `lat.md` read once this session (core set); web-client/operator-dashboard/livestock docs not re-read. Prior `prompt_results/` not consulted as status proof.
- All multi-seed and 730-day matrix outcomes are source-derived, not executed.

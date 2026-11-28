# Thermal-index early-warning farmer — audit index (re-run)

## Scope and evidence basis

Re-run of prompt 31 against current source at commit `b22a8a34`. Narrow lens: THI and wind-chill indices should flag dangerous herd conditions before losses land, and the indices/thresholds must reach the agent in time. Ration/shelter mitigation math beyond delivery and breeding/marketing are out of scope.

**Evidence labels**

- `source-verified` — checked by direct read of current `src/farmbench/...` symbol and line.
- `committed-artifact` — checked against `lat.md` remediation docs or `docs/reference/scripted-year-baseline.json`.
- `runtime-probed` — fixed-seed dispatcher/lifecycle probe executed. **None re-executed in this re-run**; no live model provider invoked.

## Verdict

The thermal indices are **live, exported, and delivered**: `heatStressIndex`/`coldStressIndex`/`stressIsDangerous` are called both in the nightly tick (where cold stress changes health) and in observation; public barrels re-export them. The prior hypothesis that they are dead helpers is definitively false. Residual gaps are discovery/consistency: the observation booleans carry no enabling tool, two heat-danger definitions coexist, and the projection is duplicated.

**Current open finding count: 4** (1 MEDIUM, 3 LOW). See `findings-and-fixes.md`.

## Stage map

| Stage | Document | Bottom line |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | THI/wind-chill/thresholds published in observation. Works. |
| 2. Heat index | [stage-2-heat-index.md](stage-2-heat-index.md) | `heatStressIndex` live in tick + observation. Works. |
| 3. Cold index | [stage-3-cold-index.md](stage-3-cold-index.md) | `coldStressIndex` drives nightly health loss. Works. |
| 4. Danger flags | [stage-4-danger-flags.md](stage-4-danger-flags.md) | Two heat-danger definitions coexist. |
| 5. Delivery | [stage-5-delivery.md](stage-5-delivery.md) | Indices delivered; danger booleans lack enabling tools and a dedicated tool. |
| 6. Response | [stage-6-response.md](stage-6-response.md) | Shelter/ventilation/heat-trough mutations change next-tick loss. Works. |
| 7. Profit | [stage-7-profit.md](stage-7-profit.md) | Committed paired lens exists. |

## Previously reported, now fixed / confirmed

- **"No live tick or tool caller" hypothesis (F0).** **CONFIRMED FALSE** again this run: helpers are called in `observe-views.ts:2150-2169` and `livestock-tick.ts:205-206`, and re-exported at `livestock.ts:710-721`, `public/engine.ts:373,557,856`. `source-verified`.
- **Committed thermal lens.** `thermal-index-early-warning-farmer` at `lifecycle-drivers-environmental.ts:1001` and in the reference artifact. `committed-artifact`.

Ranked findings and exact fixes: [findings-and-fixes.md](findings-and-fixes.md).

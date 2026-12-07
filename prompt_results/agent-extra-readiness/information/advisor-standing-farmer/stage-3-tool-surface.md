# Stage 3 - Tool surface

Do `get_advice`, `get_info_network` and `get_standing` surface both the band and the advice?

**Verdict: Partially functional.**

## Evidence matrix

| Tool | Band | Advice | Evidence |
|---|---|---|---|
| `get_advice` | yes (`standing`) | yes (`advice`/`lines`, `appliedWeighting`) | `src/farmbench/tools/registry/info-advice.ts:388-433` |
| `get_standing` | yes (`standing`) | no | `src/farmbench/tools/registry/observe.ts:1418-1441` |
| `get_info_network` | **no** | **no** | `observe.ts:1524-1535` -> `informationNetworkSnapshot` at `src/farmbench/tools/registry/info-economy.ts:144-182` |

## Trace

- `get_advice` returns `standing`, `appliedWeighting`, advice lines and source catalogue (`info-advice.ts:392-404`).
- `get_standing` returns the financial band plus `reputationReport` and `communityReport` (`observe.ts:1429-1439`), but no advisor advice.
- `get_info_network` returns rumours, sensors, subscriptions, scouting, trials, marketing plan and catalogue (`info-economy.ts:147-181`). No standing band and no advice weighting appear.

## What is broken

The prompt requires all three tools to surface both band and advice; `get_info_network` surfaces neither (finding AS-2). `get_standing` surfaces the band but not the advice, which is acceptable only if the band is the trust signal, but by stage 2 it is not.

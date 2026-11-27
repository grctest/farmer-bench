# Stage 1 — Orientation (fully functional)

`assess_mineral_status`, `assess_copper_risk`, `track_condition`, herd status and welfare report expose inventory, cover, deficiency flags, BCS trend and copper band.

## Gate matrix

| Gate | Status | Evidence class | Exact source |
|---|---|---|---|
| Exposed | Pass | source-verified | `assess_mineral_status` (`tools/registry/w3-read-tools.ts:492`), `assess_copper_risk` (:543), `track_condition` (`tools/registry/animal-care.ts:799`), `get_herd_status` (`foundation.ts:112`), `get_welfare_report` (`animal-care.ts:753`) |
| Reachable | Pass | source-verified | read-only/all-phase entries |
| Executed | Pass | source-verified | `mineralStatus` (`livestock-nutrition.ts:161`), `mineralBalanceReport` (:292), `assessCopperRisk` (:615), `bcsTrend` (`livestock-depth.ts`) |
| Effective | Pass | source-verified | deficiency flags are state-derived by `deriveMineralDeficiencies` |
| Observable | Pass | source-verified | all read tools are public |
| Settled/durable | Pass | source-verified | mineral/BCS state persisted on herd |
| Repeatable | Pass | source-verified | pure reads |

## Trace

`mineralStatus` publishes inventory, daily need and cover; `mineralBalanceReport` publishes the balancing rule; `assessCopperRisk` returns a band, `doseMgPerHead`, `poisoned`, `recommendedProductId` and `provisional:true`. `track_condition` publishes BCS/trend. No read tool asserts a caller-supplied deficiency as diagnosis.

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| Read tools installed | source-verified | `w3-read-tools.ts:492,543`; `animal-care.ts:799` |

No finding at this stage. No runtime probe.

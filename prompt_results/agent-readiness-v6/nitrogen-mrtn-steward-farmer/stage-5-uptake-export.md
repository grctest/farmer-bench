# Stage 5: Uptake and export

Follow beta-shaped demand through agronomy, quality/protein response, harvest_field and settleCropNutrientsAtHarvest; verify export is capped by available pools.

**Stage verdict: Fully functional** · seed: not probed (source-only) · rulesetId: `standard` (root README default) · opening scenario id: not probed · horizon: 365 days

## Public surface and registration

`harvest_field` (field-work.ts `*`); `applyCropNutrientUptake` (crop-nutrients.ts:187 → agronomy.ts:931); `settleCropNutrientsAtHarvest` (:336 → crop-completion.ts:1349/1667).

## Evidence matrix

| Gate | Source symbol / check | Evidence class | Result |
|---|---|---|---|
| Exposed | field-work.ts#harvest_field | source-verified | Pass |
| Executed | crop-nutrients.ts:187/:336 | source-verified | Pass |
| Effective | nutrient-demand.ts#cumulativeBetaUptake:617/#betaUptakePeak:683 | source-verified | Pass |
| Observable | get_nutrient_status | source-verified | Pass |
| Settled/durable | crop-completion.ts:1349/1667 | source-verified | Pass |
| Repeatable | pure uptake shapes | source-verified | Pass |

## Complete trace

- **Public tool/action and schema:** `harvest_field` (`*`) is the single public mutation.
- **Registration and availability predicate:** Mature stand, trafficable field and work-order prerequisites.
- **Handler / dispatcher validation & normalization:** Harvest work order routes to `applyCropWorkOrderCompletion`.
- **Engine mutation:** Uptake debits soil pools; harvest export settles against available pools.
- **Scheduler / Night caller:** Agronomy daily tick applies demand from `cropUptakeShapes`.
- **Persisted state and invariants:** `nutrientMassBalance` validated; pools persisted.
- **Observation / alert / recovery:** Nutrient status reflects post-harvest pools.
- **Ledger / NAV settlement:** Protein/quality reaches graded lot value and sale cash.
- **Evidence class:** source-verified except where a row above says `runtime-probed` or `committed-artifact`

## Limits

Source-derived only. No `bun test`, fixed-seed dispatcher probe, live model provider, or 365-day run was executed; no runtime success is claimed. Committed reference artifacts are dated evidence, not proof of today's runtime.

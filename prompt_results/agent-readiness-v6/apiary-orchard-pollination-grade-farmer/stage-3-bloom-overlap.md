# Stage 3 - Bloom overlap

Goal: `pollinationSensitivity` and `pollinationFactor` change fruit set or grade only when hives are present during the actual bloom window.

## Evidence matrix

| Gate | Verdict | Evidence | Class |
|---|---|---|---|
| Exposed | pass | harvest settlement and flowering tick call `canonicalPollinationFactor` |
| Reachable | pass | requires a flowering stand and effective hives |
| Executed | pass | factor computed from field weather and hives at both gates identically |
| Effective | **partial** | the block must be bearing to harvest: `PERENNIAL_PROFILES` bearing ages are apple 4, grape 3, peach 3, cherry 5, strawberry 1 (`src/farmbench/engine/perennial-blocks.ts:114-190`); `harvestBlock` refuses with `NOT_BEARING` (`:981`). Only strawberry can bear in one 365-day season | source-verified |
| Observable / recoverable | pass | `perennialBlockView` publishes `yearsToBearing` and `bearsWithinHorizon` |
| Settled / durable | pass | pollination input consumed at harvest settlement | committed-artifact |

## Trace

- Owner symbols: `src/farmbench/engine/bees.ts#pollinationFactor`, `#pollinationSensitivity`; `src/farmbench/engine/agronomy-field-weather.ts#canonicalPollinationFactor`; `src/farmbench/engine/perennial-blocks.ts#PERENNIAL_PROFILES`, `#harvestBlock` (981), `#perennialBlockView`.

## Findings

- **F106-01 (Medium)** standard orchard blocks cannot bear inside 365 days; only strawberry is reachable.

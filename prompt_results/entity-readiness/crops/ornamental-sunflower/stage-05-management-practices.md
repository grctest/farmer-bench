# Stage 05 — Management practices: best and worst (`sunflower_flowers`)

## Stage question
Do interventions mutate persisted state, does blocked work stay recoverable, is the flower cutter enforced as crop-scoped (not a combine or grain header), and is a hired hive a real capacity input that improves grade rather than a cosmetic action?

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|------|---------|----------------|-------|
| Exposed | Pass | source-verified | harvest/spray/plant/fertilize/scout |
| Reachable | Pass | source-verified | |
| Executed | Pass | source-verified | |
| Effective | Pass | source-verified | pollination changes grade |
| Observable & recoverable | Pass | source-verified | queue on cooling/crew |
| Settled & durable | Pass | source-verified | |
| Repeatable & economical | Partial | source-verified | stage 13 |

## Evidence matrix

| Claim | Exact location | Class | Verdict |
|-------|----------------|-------|---------|
| Flower cutter machine scoped to both flower ids | `src/farmbench/catalog/data/equipment.json:749-767` | committed-artifact | true |
| Flower harvest requires a bound flower-scoped cutter | `src/farmbench/engine/scheduler/machine-capability.ts:864-902` | source-verified | true |
| Grain header refused for flowers | `machine-capability.ts:869-884`; `application-constraints.ts:1478` | source-verified | true |
| Hand-cut crew requirement | `src/farmbench/engine/scheduler/capacity.ts:187-192` (crew 3, 8 h/ac, $320/ac) | source-verified | true |
| Crew requirement queues order | `src/farmbench/tools/registry-work-order-harvest.ts:585-610` | source-verified | true |
| Hive improves grade via pollination | `src/farmbench/engine/bees.ts:650-658,690-720`; `agronomy.ts:2047` | source-verified | true |
| Blocked harvest non-destructive | `src/farmbench/engine/crop-completion.ts:1446-1478` | source-verified | true |
| `cut_flowers` operation is dead vocabulary (shared) | `scheduler/work-orders.ts:93`; `scheduler/index.ts:258`; no creating tool | source-verified | gap (Low, OS-OP-01) |

## End-to-end trace
`harvest_field` → readiness → machine/header scope → operator bind → completion → `applyFlowerHarvestCompletion` → labour → ledger. Hive: apiary contract → `pollinationFactor` → quality.

## Source-verified specifics
- The hive is not cosmetic: it raises `pollinationFactor`, which enters `cumulativeQuality`, which sets the florist grade and thus price.
- The machine seam is genuinely crop-scoped; a combine header cannot cut flowers.

## Gaps
- OS-OP-01 (Low): unused `cut_flowers` operation/specialty vocabulary (shared with cut flowers).

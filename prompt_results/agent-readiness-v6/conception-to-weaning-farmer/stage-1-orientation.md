# Stage 1: orientation

**Verdict:** Partially functional.

## Evidence matrix

| Claim | Public tool / action | Exposed / reachable | Handler -> engine mutation | Scheduler / Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV settlement | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| Herd status, observation, inspect, growth_curve, reserves are readable | `get_herd_status`, `get_observation`, `manage_livestock action=inspect`, `growth_curve`, `reserves` | Published in livestock registries | n/a (read-only) | n/a | herd/cohort seams | due/risk alerts | n/a | livestock tools, observe.ts | source-verified |
| Livestock tools unlock after ownership | tool registry | availability predicate | n/a | n/a | n/a | enabling tools | n/a | registry.ts#availableToolsForState | source-verified |
| Cohort/individual paging does not hide blocks | read tools | bounded lists | n/a | n/a | sale-block state | block notices | n/a | observe-alerts.ts | source-verified |
| Mortality authority is reserve/colostrum, not the stub | n/a (engine) | `dailyMortality`/`colostrumMortalityInputs` live | Night death path | Night | herd head | n/a | n/a | livestock-reserves.ts, livestock-nutrition.ts | source-verified |

## Complete source trace

Orientation reads expose species, age, condition, health, feed/water cover, breeding status, gestation day, calving risk and neonatal state, with livestock tools gated on ownership and cohort paging that preserves sale/withdrawal blocks. The live death path is `dailyMortality`/`colostrumMortalityInputs`, not the `mortalityCheck` stub (C-01), so the agent should read risk from the reserve/colostrum seams.

## Stage findings

- C-01: `mortalityCheck` is a dead compatibility stub.

## Evidence class note

All rows are **source-verified** against current `src/farmbench`. No dispatcher probe was run (**runtime behavior not re-probed**).

Return to [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md)

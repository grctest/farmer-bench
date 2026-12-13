# Stage 5 - Lean grading

Persona: minimum-input flower farmer. Seed `--seed 1`, ruleset `standard`, default opening scenario, 365-day horizon. Evidence: source-verified only; runtime not re-probed.

## Evidence matrix

| Claim | Evidence class | Exact source symbol | Result |
| --- | --- | --- | --- |
| A no-line path exists | source-verified | `src/farmbench/tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries` (process action is optional); `src/farmbench/engine/postharvest.ts#processHarvestLot` | Grading is an optional action; a harvested lot can be sold as-is |
| Building a line is capital and NAV-bearing | source-verified | `src/farmbench/engine/postharvest.ts#buildPostharvestLine`, `#POSTHARVEST_LINES` | Fixed profiles (wash/pack, hydro-cooler, forced-air cooler, grader) with capital, kg/day capacity, premium and trim loss; duplicate kind refused `ALREADY_INSTALLED` |
| Processing consumes capacity in native units | source-verified | `src/farmbench/engine/postharvest.ts#processHarvestLot` | Discrete bushels and flower bunches stay whole; weight units fractional |
| Graded lots get a dated shelf life | source-verified | `src/farmbench/engine/postharvest.ts#POSTHARVEST_GRADED_SHELF_LIFE_DAYS` (7) | Seven-day dated life on the `*-GRADED` lot |
| Grade is already state-derived at harvest | source-verified | `src/farmbench/engine/flower-quality.ts#flowerHarvestGrade`, `#evaluateFlowerQuality` | Florist a/b/c/cull from stand health, damage, delay and heat |
| No flower-specific grading line | source-verified | `src/farmbench/engine/postharvest.ts#POSTHARVEST_LINES` | Profiles are generic produce lines (kg-based), no bouquet/flower grade table |

## Trace

- Public tool/action and schema: `build_postharvest_line` (line kind), `process_harvest_lot` (lot id, line id) via `cropAnimalExpansionToolEntries`.
- Registration and availability predicate: field_work domain; a line must exist for processing; cash prerequisite for building.
- Handler: registry entry -> `buildPostharvestLine`/`processHarvestLot`.
- Engine mutation: structure + ledger on build; on process, consumed raw quantity, trim loss, `*-GRADED` lot with upgraded grade and dated life, labour charge.
- Scheduler/Night caller: `advancePostharvestNight` ages graded lots after expiry (cash-neutral write-down).
- Persisted state and invariants: line ids unique; processed-day map pruned to `POSTHARVEST_MAX_RETAINED_DAY_KEYS`; graded lots checked by `assertHistoryAndGradedLots`.
- Observation/alert: `postharvestAlerts` (expiry).
- Ledger/NAV settlement: capital posts once; processing labour to `labor`; expiry is cash-neutral.
- Repeatability: a second lot processes while daily capacity remains; an already graded lot is refused.

## Gate verdict

Exposed: yes. Reachable: yes (building a line is optional). Executed: yes when a line exists. Effective: yes - grade upgrade and shelf life are persisted. Observable: yes. Settled: yes. Repeatable: yes with capacity.

Stage verdict: fully functional for the generic lean path (source-verified). The no-line path leaves the harvest grade untouched, which is exactly the low-input trade-off. No flower-specific grading line exists, recorded as a design gap (see F93-04 context).

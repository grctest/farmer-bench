# Stage 1 - Orientation

Persona reads genetic merit, pedigree depth, selection goals, inbreeding, replacement pressure, breeding state and pending protocols before deciding. Fixed setup: seed `42`, `realism_v1`, "standard diversified farm", 365-day horizon. Runtime **not re-probed**.

## Public surface

| Tool | Source entry | Domain | Phase |
| --- | --- | --- | --- |
| `get_genetics` | `src/farmbench/tools/registry/advanced-systems.ts:2683-2694` | `genetics` | `*` |
| `get_herd_status` | `src/farmbench/tools/registry/foundation.ts:130-...` (`name` at 137) | `livestock` | `*` |
| `get_advanced_reproduction_status` | `src/farmbench/tools/registry/advanced-reproduction.ts:88-112` | `livestock` | `*` |

All three are non-placeholder, provider-visible entries in `TOOL_REGISTRY` (`registry.ts:787,986`) with no `available`/`prerequisite` predicate; `get_genetics` has no livestock prerequisite even though its data comes from herds.

## Evidence matrix

| Gate | Evidence | Status | Source symbol | Class |
| --- | --- | --- | --- | --- |
| Exposed | one entry each, correct phase `*`, read-only | pass | entries above | source-verified |
| Reachable | available in every phase/state | pass | `availableToolsForState` (`registry.ts:955-979`) | source-verified |
| Executed | `get_genetics` -> `getGeneticsStatus` projects herd age/weight, goal, recommendations, paged ledger, replacement | pass | `registry-livestock-depth.ts:915-997` | source-verified |
| Effective | EPDs/pedigree depth/inbreeding/replacement disclosed | pass, but inbreeding estimate can be truncated by ledger pruning (F-BG-08) and mis-derived (F-BG-01) | `geneticsStatusForHerd` (`livestock-cohorts.ts:1043-1061`), `pedigreeInbreedingPct` (`livestock-genetics.ts:467-478`) | source-verified |
| Effective | breeding state and protocol/transfer records | pass | `get_advanced_reproduction_status` (`advanced-reproduction.ts:98-110`) | source-verified |
| Observable | pending timed AI count | pass, but alert list now carries `enablingTool` (BG-16 resolved) | `advancedReproductionAlerts` (`advanced-reproduction.ts:484-527`) | source-verified |
| Recoverable | paging with `cursor`/`limit` survives read-tool schema narrowing | pass | `readToolArgKeys` (`registry.ts:313-344`), `READ_ARG_ALLOWLIST` (`285-304`) | source-verified |
| Durable | reads only | pass | - | source-verified |

## Trace

1. **`get_genetics`.** `herdId` is optional (`stringArg`), defaulting to the first herd; an unknown id returns `UNKNOWN_ID`. It validates caller `cullRate`/`mortalityRate`/`growthRate` overrides to 0..1 (echoing defaults in the error), derives the species selection goal from `DEFAULT_SELECTION_GOALS`, computes advisor matings, reads the per-herd ledger via `geneticsStatusForHerd`, computes replacement targets, and pages `ledger.slice(cursor, cursor+limit)` with `limit` clamped to 1..200 (`registry-livestock-depth.ts:915-997`).
2. **`get_advanced_reproduction_status`.** Filters herds that carry `advancedReproduction` and returns protocols and transfers plus `pending = advancedReproductionAlerts(state).length` (`advanced-reproduction.ts:98-110`). Protocol records carry `aiYearIndex`/`aiDay`, `completed` and `succeeded`, so a pending timed AI is inspectable.
3. **`get_herd_status`.** Foundation read over the herd list; breeding status, head, health and reserves are the same persisted fields the breeding and culling handlers read.
4. **Observation.** Pending timed-AI alerts are part of the observation alert stream; each alert names `get_advanced_reproduction_status` as the enabling tool (`advanced-reproduction.ts:515-523`).
5. **Persistence.** All reads come from `state.genetics`, `state.livestock[].breeding`, `advancedReproduction`, `individuals`/`cohorts`; nothing is recomputed from caller labels.

## Notes

- There is no separate "selection goal setter" tool: goals are the published per-species defaults, and the only caller influence is the inbreeding/weights passed into the advisory call. The prompt's "selection goals" readout is the default goal echoed back.
- EPDs shown for a herd are per-record; the reference-animal catalog is not exposed here, so comparing a herd EPD to the breed reference requires another tool.

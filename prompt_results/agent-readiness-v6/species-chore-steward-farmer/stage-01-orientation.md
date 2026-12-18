# Stage 1 — Orientation

**Stage verdict: fully functional (observable/reachable), source-verified.** One Low adjacent issue is tracked as SC-06 (description drift) and SC-01 affects one advertised chore, not orientation itself.

The agent must be able to see, before acting: eligible species, registration state, due chores and intervals, chore costs, and health effects — and must be able to reach a guardian-dog herd through public acquisition rather than by assuming the species map.

## Complete trace

| Gate | Current truth | Evidence class | Exact symbol |
|---|---|---|---|
| Public tool / action | `get_species_status` (phase `*`, readOnly), `get_herd_status` (foundation read), `get_welfare_report`/`get_observation` (observe group). No args required for `get_species_status`; `get_herd_status` accepts `herd_id`, `detail`, `cursor`, `limit`. | source-verified | `tools/registry/species-husbandry.ts:79-108`; `tools/registry/foundation.ts`; `lat.md/tool-catalog.md:15`; `lat.md/tool-catalog.md:168` |
| Registration/availability predicate | `get_species_status` is phase `*` and `readOnly`; it is not in `LIVESTOCK_ONLY_TOOLS`, so it is exposed even on a farm with no herd (returns empty `herds`). `get_observation`/foundation reads are phase `*`. | source-verified | `tools/registry.ts#availableToolsForState:1054-1088`, `LIVESTOCK_ONLY_TOOLS:1041-1051`; `tools/registry/species-husbandry.ts:84-85` |
| Handler / engine mutation | Read-only. `get_species_status` filters `state.livestock` to herds with `speciesDetail !== undefined`, returning `herdId`, `speciesId`, the full detail seam, a `due` count from `speciesChoreAlerts`, and contaminated egg lots. | source-verified | `tools/registry/species-husbandry.ts:88-107` |
| Scheduler/Night caller | None (read path). Due-work alerts are produced by `speciesChoreAlerts(state)` and merged into observation. | source-verified | `engine/observe-views.ts:5054` |
| Persisted state / invariants | Reads `HerdState.speciesDetail` (`kind`, litter %, brooder temp, last-chore stamps, collected dozens) and `HerdState` care/health. Invariants validate optional product buckets `0..MAX_HERD_PRODUCT_BUCKETS` and non-negative units. | source-verified | `engine/state/herd-state.ts#SpeciesDetailState`; `engine/state/invariants-livestock.ts:181-199` |
| Observation / alert | `speciesChoreAlerts` emits one alert per due chore with `id`, `message` (cost + health delta), `enablingTool` (`register_species_detail` when unregistered, else `perform_species_chore choreId=...`), `dueDay`, and a `:missed` alert past 2× interval. Observation also carries `speciesChoreView.{due, chores}` (capped at `MAX_SPECIES_CHORE_PROJECTION = 8`) and `poultryNextActions`. | source-verified | `engine/species-husbandry.ts#speciesChoreAlerts:666-774`, `#speciesChoreProjection:780-801`; `engine/observe-views.ts:5054,6063-6066`; `engine/observe.ts:2821-2832,4481-4482` |
| Ledger / NAV settlement | None (orientation reads). Chore costs and effects are traceable in later stages. | source-verified | — |

## Guardian-dog reachability — source-verified

- Species mapping is sufficient but not assumed: `detailKindFor` maps `guardian_dog`/`dog` → `working_dog` (`engine/species-husbandry.ts:264-271`).
- Public acquisition exists: `guardian_dog` is a catalog animal (`catalog/data/animals/animals.json:132-149`, 40,000¢/head, housing `yard`), purchasable through `buy_livestock` / `buyLivestock` with `HERD_CAPACITY_CAPS.guardian_dog = WORKING_DOG_CAP` and min head 1 (`tools/livestock/registry-livestock-sales.ts#HERD_CAPACITY_CAPS:1636-1645`, `#buyLivestock:1812-1897`). Overrun returns `WORKING_DOG_LIMIT_EXCEEDED` with no mutation.
- Opening state contains no dog herd (`scenario.ts:223-237`), so reachability depends on the public buy path — which is present. A dog bought this way has no `speciesDetail`, so it first appears via `speciesChoreAlerts` with `register_species_detail` as the enabling tool (or is implicitly registered by a chore — see stage 2).

## Evidence matrix

| Claim | Class | Basis |
|---|---|---|
| Eligible species and chore visibility | source-verified | `speciesChoreAlerts`, `SPECIES_CHORES`, `detailKindFor` |
| Costs/intervals/health deltas visible in alerts | source-verified | `species-husbandry.ts:742-770` |
| Guardian dog reachable via `buy_livestock` | source-verified | catalog + `buyLivestock` cap/min-head path |
| Due-work enabling tools disclosed | source-verified | `speciesChoreAlerts` `enablingTool` fields |
| 365-day persona actually completed | not probed | fixed-seed dispatcher probe skipped |

## Notes / caveats

- `get_species_status` reports only a **count** of due work (`due`) plus per-herd raw detail; enumeration lives in `speciesChoreView.chores` (8-row cap) and the global alert slice. An agent with many herds can still derive due work from the per-herd last-chore stamps. This is tracked only as a friction note, not a finding, because the dedicated status tool exposes all registered herds' detail.
- `get_welfare_report` is consumed through the welfare/care seam; chore stamps reach it via `care.ts#careStatus` (stage 4).

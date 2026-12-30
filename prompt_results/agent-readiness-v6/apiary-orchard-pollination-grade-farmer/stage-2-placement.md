# Stage 2 — Placement

**Scope:** `rentedHivesForField` and placement factor attribute real colonies to the orchard block, with a caller hive count unable to inflate the effect.

Audit context: seed `apiary-orchard-audit-106`, ruleset `realism_v1`, default opening, horizon 365 days / `yearIndex` 0, no runtime probe.

## Verdict

**Partial — placement attribution is live for annual `cropStand` fields, but never reaches a perennial orchard block.**

`rentedHivesForField` is real, seam-aware, and bounded by the offer's `maxHives`; a caller cannot forge the hive count because `accept_contract` allocates real live colonies and `pollinationFactor` is an engine function. However, the block has no `cropStand`, an established block cannot be planted, and neither `harvestBlock` nor `perennialBlockFactor` calls `rentedHivesForField`; the total block quality multiplier has no pollination term. (F106-04; F106-06 for the population-share asymmetry.)

## Gate evidence matrix

| Gate | Result | Evidence | Source (line) | Class |
|---|---|---|---|---|
| Exposed | pass | `rentedHivesForField` exported; consumed by annual flowering tick, harvest, field observation and spray label checks; placement factor set by `manage_bees` `place`/`reposition` | `src/farmbench/engine/bees.ts:904`; `src/farmbench/engine/agronomy.ts:1427`, `2307`; `src/farmbench/engine/crop-completion-harvest.ts:241`; `src/farmbench/tools/registry/observability.ts:820`; `src/farmbench/tools/work-order-label-checks.ts:240` | source-verified |
| Reachable | partial | Requires an accepted contract until `endDay`, a live colony, and an `apiarySeams` row whose `fieldId` matches. `accept_contract` writes those seams. Only field offers derive from `cropStand`, so a block cannot start this path. | `registry-apiary-contracts.ts:606-635`; `bees.ts:826`, `904` | source-verified |
| Executed | pass (annual) | Sums `healthPct/100 * placementFactor` for active contract colonies with a matching seam; farm-wide `effectiveHives` excludes the same colony IDs, so a colony is not double-counted. Caller `hiveCount` is capped at `offer.maxHives` and allocated from live unreserved colonies. | `bees.ts:876-931`; `registry-apiary-contracts.ts:520-560` | source-verified |
| Effective | **fail for block** | The sum feeds `canonicalPollinationFactor` only for fields with a `cropStand` at flowering and harvest. `perennialBlockFactor` has no pollination/hive term; `harvestBlock` reads only that factor. | `agronomy.ts:1420-1435`; `perennial-blocks.ts:1465-1518`; `perennial-blocks.ts:961-1050` | source-verified |
| Observable | partial | Annual `get_field_status` publishes pollination factor, `hivesEffective`, `hivesRequired` and `pollination_deficit` only while `stand.stage === 'flowering'`; a block field has no stand, so no pollination readout exists | `registry/observability.ts:805-875`; `perennial-blocks.ts:1523` | source-verified |
| Settled & durable | n/a for block | The rented-hive sum is a read; the contract/colony placements are persisted in `apiarySeams` and `placementFactor`. The `apiarySeams` matrix is checked nowhere as a block-placement invariant. | `bees.ts:904`; `registry-apiary-upkeep.ts:97` | source-verified |
| Repeatable & economical | **fail** | Max 30 colonies (`max_colonies`), 1 hive/acre for apple, and the 4-year apple bearing age blocks any repeatable in-horizon cycle (F106-01) | `src/farmbench/catalog/data/apiary/apiary.json`; `perennial-blocks.ts:112` | source-verified |

## End-to-end trace

| Trace field | Evidence |
|---|---|
| Public tool / action / schema | `manage_bees` `action:'place'` / `'reposition'` (sets `placementFactor`); contract accepted via `manage_bees action:'accept_contract'` |
| Registration & availability | `apiaryToolEntries` order 82 domain `apiary` phase `M/A/E`; `availableToolsForState` has no extra predicate |
| Dispatcher path | `validateToolArgs` → `normalizeToolArgKeys` → `invokeTool` → `invokeApiaryTool` / `manageBees` → `manageApiaryContracts` for acceptance |
| Handler | `manageBeesPlace`/`manageBeesReposition` (`registry-livestock-bees-actions.ts:180`, `1340`); `accept_contract` (`registry-apiary-contracts.ts:412`) |
| Engine mutation | Acceptance writes `apiarySeams` (colony → field); placement writes `placement` and `placementFactor = apiaryPlacementFactor(site) * geographyFactor` |
| Scheduler / Night caller | APIary Night tick (`bees.ts#createApiarySystem`) reads seams for contract overlap; agronomy evening/night flowering tick calls `rentedHivesForField`; harvest completion calls `harvestPollinationValueFactor` |
| Persisted state / invariants | `ApiaryState.placementFactor`, `apiarySeams`; `assertApiaryContracts` requires accepted colonies to be live; no block-pollination invariant exists |
| Observation / alerts | `get_field_status` pollination block; `POLLINATOR_ADJACENCY` label; `get_apiary_quality` contract readout; no block-level pollination readout |
| Ledger / NAV | No direct ledger entry from placement; placement feeds the pollination factor only. NAV values colony `valueCents` (population/health/siting) in the `apiary` bucket |
| Exact source symbols | `rentedHivesForField`, `effectiveHives`, `activePollinationContractColonyIds`, `canonicalPollinationFactor`, `harvestPollinationValueFactor`, `perennialBlockFactor`, `harvestBlock` |
| Evidence class | source-verified; no runtime re-probe |

## Notes and defects

- **No caller in the block path.** `perennialQualityFactorForField` is a wrapper over `perennialBlockFactor`, which does not accept or apply a hive factor. `harvestBlock` never computes `harvestPollinationValueFactor` or `harvestBeeHazardFactor`.
- **Caller hive count cannot inflate.** `accept_contract` refuses `hiveCount > offer.maxHives` (`OVER_CAPACITY`), refuses non-positive/non-integer `hiveCount`, and allocates living unreserved colonies from state. Pollen math uses state, not a tool-supplied hive label.
- **Population-share asymmetry (F106-06).** `effectiveHives` multiplies by `Math.min(1, population / HIVE_POPULATION_REFERENCE)`; `rentedHivesForField` multiplies only `healthPct/100 * placementFactor`. A depleted colony therefore credits as a full hive on a contracted field while a farm-wide hive credits proportionally less. It does not affect the orchard block because of F106-04.

## Findings referenced

- F106-04 (Critical): no block caller in `harvestBlock` / `perennialBlockFactor`.
- F106-06 (Low): population share missing from `rentedHivesForField`.


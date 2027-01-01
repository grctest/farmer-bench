# 2. Establishment

> **Remediation status (2026-12-31): fully functional.** The exported `manage_bees` schema now admits `site`, `quantityKg`, `distanceKm`, `force` and the other handler keys (HNY-08). The text below is the original 2026-12-28 audit snapshot.

**Stage verdict: partially functional** — `establish` and `plan_move`/`place` exist, are reachable and
persist state; the exported schema does not admit `site`, so the public contract cannot express a
placement (HNY-08). The move-stress/seam helpers are live tick/projection callers, not public tools.

## Evidence matrix

| Gate | Public tool / action | Schema / registration | Handler | Engine mutation | Scheduler / Night caller | Persisted state & invariants | Observation / alert | Ledger / NAV | Source symbols | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Exposed | `manage_bees` `establish` | `apiary.ts:46` order 82, domain `apiary`, phase `M/A/E`; `action` free string | `registry-livestock-bees.ts#manageBees` → `manageBeesCore` establish branch (~line 330) | appends colony `B-<n>`, sets `extendedSystems.apiaryColonyHighWater` | next `createApiarySystem` tick (systems.ts:265) | `apiary[]`, `extendedSystems.apiaryColonyHighWater`; checked by `invariants-livestock.ts#assertApiaryDepth` + high-water check | next observation apiary row (`observe-views.ts#projectApiaryBlocks`) | debit `apiary` / credit `cash` 25,000 c; NAV counts `apiary[].valueCents` (20,000 at 80% health) | `allocateColonyId` (apiary-gates.ts:56), `withColonyHighWater` (apiary-gates.ts:72) | source-verified |
| Exposed | `manage_bees` `place` | same; **provider schema missing `site`** (HNY-08) | `registry-livestock-bees-actions.ts#manageBeesPlace` (96) | sets `placement`, `placementFactor`, `placementConfigured`, `geographyBasis`; optional seam; optional health stress; optional move cost | next tick reads `placementFactor`, seam field | `apiary[]`, `apiarySeams[]`, `hiveMovePlans` consumed; invariant `assertHiveMovePlanSeams` | observation `placement`, `sited` hazard, siting alerts | debit `professional_fees` / credit `cash` when a move plan carried distance | `parseHiveBriefing`, `requireStandPlan`, `hiveMoveStress`, `repositionCost`, `geographyForageFactor`, `apiaryGeographyFromLandscape` | source-verified |
| Exposed | `manage_bees` `plan_move` | same | `registry-apiary-upkeep.ts#planHiveMove` (158) | writes `hiveMovePlans` (bounded 32) and seam `standPlanId`/`fieldId` | none until `place`/`reposition` | `hiveMovePlans[]`, `apiarySeams[]`; `invariants-foundation.ts#assertHiveMovePlanSeams` | observation seam `creditedBlockId` | none | `planHiveMove` | source-verified |
| Reachable | establishing first colony | `manage_bees` has no prerequisite/availability predicate; opening state `apiary: []`, `fields: [F-001 40 ac]`, cash 10,000,000 c | — | — | — | — | `get_profit_levers` `bees` appears after the first colony | — | `tools/registry.ts#availableToolsForState` (lines 1094-1135) | source-verified |
| Effective | siting quality | helper (no public tool) | `assessHiveSiting` (apiary-quality.ts:876) called from `createApiarySystem` with `nearestSensitiveNeighbour` | health debit per tick, herd health debit, `sitingHazardFactor` | `createApiarySystem` | `sitingHazardFactor` on `apiary[]`; invariant finite check | observation `sitingHazardFactor`, alert `apiary:siting` | nectar flow and hive value multiplied by `(1 - sitingHazardFactor)` | `assessHiveSiting`, `nearestSensitiveNeighbour` | source-verified |
| Effective | geography | helper (no public tool) | `geographyForageFactor` (apiary-quality.ts:690), `apiaryGeographyFromLandscape` (746) | writes `geographyBasis` + `placementFactor` in place/reposition | `apiaryObservationProjection` read | `apiary[].geographyBasis`; invariant checks non-negative | observation `geographyBasis` | placementFactor scales nectar flow in `updateColony` | `geographyForageFactor`, `apiaryGeographyFromLandscape` | source-verified |
| Effective | bloom bonus | helper (no public tool) | `bloomBonusForField` (apiary-quality.ts:969) | nectar multiplier `1.25` / d earth floor `0.3` / cut blackout | `createApiarySystem` tick + `apiaryObservationProjection` | field `lastForageCutYearIndex/Day`; `forageDearthTicks`; invariant | observation `inBloom`, `bloomCalendar`, `forageIndex` | nectar flow | `bloomBonusForField`, `FORAGE_CUT_NECTAR_WINDOW_DAYS` | source-verified |
| Executed | stand-plan recovery | `requireStandPlan` (upkeep:120) | returns `STAND_PLAN_REQUIRED` with `enablingTool: manage_bees`, `argument: standPlanId` only for contracted colonies | no mutation | — | — | actionable code | none | `requireStandPlan` | source-verified |

## Trace detail

- `establish` checks `state.apiary.length >= rules.max_colonies` (`CAPACITY_EXCEEDED`, publishes
  `maxColonies`) and `state.finance.cashCents < rules.hive_value_cents`
  (`INSUFFICIENT_FUNDS` with `enablingTool: borrow_operating_line`).
- The `manage_bees` `place` path refuses a second placement (`placementConfigured === true`) with
  `VALIDATION_ERROR`; the agent must use `reposition` afterwards.
- `parseHiveBriefing` validates the field id, `siteKind` against `HIVE_SITE_KINDS`, and 1-64
  character stand identifiers before any seam write.
- `requireStandPlan` blocks only colonies reserved by an accepted pollination contract; routine
  siting is flagged rather than blocked.
- `hiveMoveStress` gives 3 health points for an unbriefed move and 1 for a planned night move worked
  in daylight; `withHiveMoveStressNotice` appends `HIVE_MOVE_STRESS`.
- Open gates: **Exposed HNY-08** (`site` absent from the exported schema); the placement is still
  reachable via the broad validation schema, but not via the published contract.

## Status

- Exposed: **partial** (HNY-08).
- Reachable: **yes**.
- Executed: **yes** (establish/place/plan_move mutate and persist; helpers are tick callers).
- Effective: **yes** (siting hazard, geography, bloom all reach the tick formula).
- Observable/recoverable: **yes** (`STAND_PLAN_REQUIRED`, `HIVE_MOVE_STRESS`, siting alerts).
- Settled/durable: **yes** (balanced ledger, high-water mark, invariants).
- Evidence class: `source-verified`; no runtime probe.


# Stage 2 - Establishment

Goal: `establish` acquires colonies, `place` configures siting, `plan_move` briefs distance/night timing/forage/contract terms - with `parseHiveBriefing`, `upsertApiarySeam`, `requireStandPlan`, `assessHiveSiting`, `geographyForageFactor`, `bloomBonusForField` as helpers, not public tools.

## Evidence matrix

| Gate | Verdict | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `manage_bees action=establish|place|plan_move` on the single `manage_bees` entry (order 82) | committed-artifact |
| Reachable | pass | `establish` is catalog-gated by `max_colonies` and `hive_value_cents`; cash required | committed-artifact |
| Executed | pass | `manageBeesPlace`/`manageBeesFeed` are distinct handlers; `allocateColonyId` uses a persisted high-water mark | committed-artifact |
| Effective | pass | siting/forage/bloom factors derive from persisted field and colony state; unbriefed moves cost health only when they actually do (`withHiveMoveStressNotice`) | committed-artifact |
| Observable / recoverable | pass | briefing parser validates field id, `siteKind` and stand ids before writing; `STAND_PLAN_REQUIRED` only for reserved pollination colonies with `enablingTool: manage_bees` and `argument: standPlanId` | committed-artifact |
| Settled / durable | pass | establish books debit `apiary`/credit `cash` and persists the colony id | committed-artifact |

## Trace

- Tools/actions: `manage_bees establish/place/plan_move/stand_upkeep`.
- Owner symbols: `src/farmbench/tools/livestock/registry-livestock-bees.ts#manageBees`; `registry-livestock-bees-actions.ts#manageBeesPlace`, `#manageBeesFeed`; `registry-apiary-upkeep.ts#parseHiveBriefing`, `#upsertApiarySeam`, `#requireStandPlan`, `#planHiveMove`.
- Night caller: colony update in `createApiarySystem`.
- Invariants: `apiaryColonyHighWater`, colony health/mite bounds.
- Ledger/NAV: apiary asset, cash.

## Findings

None.

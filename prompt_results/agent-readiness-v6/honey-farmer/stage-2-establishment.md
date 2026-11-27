# Stage 2 — Establishment

**Question:** Do `establish` and `place`/`plan_move` create real colonies and seams through catalog gates and state-derived siting, with helpers correctly treated as non-tools?

## Evidence matrix

| Claim | Source | Class | Status |
|---|---|---|---|
| Exactly one `manage_bees` registration | `src/farmbench/tools/livestock/apiary.ts#apiaryToolEntries` line 41; `beesToolEntries` only registers `get_bee_treatment_guard` (`bees.ts:19`) | source-verified | Pass |
| `establish` is catalog-gated and posts a balanced debit/credit pair | `lat.md/tool-plumbing.md#Bees and apiary` (`max_colonies`, `hive_value_cents`, ledger pair, deterministic colony ids) | source-verified | Pass |
| `parseHiveBriefing`, `upsertApiarySeam`, `requireStandPlan`, `assessHiveSiting`, `geographyForageFactor`, `bloomBonusForField` are helpers with live callers | `tools/livestock/registry-apiary-upkeep.ts#parseHiveBriefing/#upsertApiarySeam/#requireStandPlan`; `engine/apiary-quality.ts` helpers | source-verified | Pass |
| `plan_move` consumes the move plan and emits stress only when health is actually lost | `registry-apiary-upkeep.ts#planHiveMove`, `#withHiveMoveStressNotice` | source-verified | Pass |
| `createApiarySystem` / `updateColony` exported | `src/farmbench/engine/bees.ts` | source-verified | Pass |

## Trace

- **Public tools/actions:** `manage_bees action:establish`, `action:place`, `action:plan_move`; `get_apiary_quality`.
- **Handler:** `manageBees` router (`tools/livestock/registry-livestock-bees.ts:156` routes harvest; place at `:129`) delegates to `manageBeesPlace` and apiary-upkeep helpers.
- **Engine mutation:** new colony entry, apiary seam record, ledger debit (`apiary`) / credit (`cash`), siting/forage factors.
- **Night caller:** colony feeding/winter/Varroa consequences in the `apiary` tick slot (`engine/tick.ts:33`).
- **Observation:** colony rows with seam and siting factors; `STAND_PLAN_REQUIRED` with `enablingTool: manage_bees` and `argument: standPlanId` (`lat.md/tool-plumbing.md:39`).
- **Ledger/NAV:** establishment cost debited; colony value in NAV.

## What works

The helper boundary is honest: `parseHiveBriefing` validates field/site/stand ids before a seam is written, `requireStandPlan` blocks only paid-pollination colonies, and move stress is emitted only when health actually drops. Establishment books real cash and inventory value.

## What is broken or missing

The helper chain has several steps (brief → stand plan → place) that the agent must discover through rejection codes; an initial `place` for a contracted hive returns `STAND_PLAN_REQUIRED` rather than a single combined action. The catalog `max_colonies` cap is enforced but not projected in `get_apiary_quality`, so an agent can hit the ceiling without warning.

## Fix

Add `coloniesUsed`, `maxColonies` and `requiresStandPlan` to `get_apiary_quality`, and include the full `plan_move` → `place` sequence in the `STAND_PLAN_REQUIRED` result.

## Regression scenarios

- **Positive:** `establish` two colonies → two unique ids, one balanced ledger pair; `plan_move` then `place` with `standPlanId` succeeds for a contracted hive.
- **Negative:** a brief with an invalid `siteKind` is rejected before any seam write; a contracted placement without a stand plan returns `STAND_PLAN_REQUIRED` with the enabling tool.

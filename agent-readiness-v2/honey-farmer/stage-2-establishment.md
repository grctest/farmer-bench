# Stage 2 — Establishment

How a fresh apiary acquires colonies, where they are placed, and whether siting/forage quality is a real state mutation.

## Intended behavior (lat.md)

- `lat.md/tool-catalog.md#Field and animals` lists `apiaryToolEntries` as the field-and-animals apiary group; `lat.md/tool-plumbing.md#Bees and apiary` says `manageBeesPlace` handles placement.
- `lat.md/livestock.md#Apiary` says siting and geography are graded by `assessHiveSiting`, `geographyForageFactor` and `bloomBonusForField` over `FORAGE_CUT_NECTAR_WINDOW_DAYS`.
- `lat.md/tool-domains.md#Bee and apiary actions` enumerates the actions routed by the single `manage_bees` tool; `lat.md/tool-plumbing.md#Apiary upkeep` documents `parseHiveBriefing`, `upsertApiarySeam` and `requireStandPlan`.

## What works now

- **Exactly one `manage_bees` registration, no shadowing.** `apiaryToolEntries` (`src/farmbench/tools/livestock/apiary.ts:30-42`) owns it; `beesToolEntries` only registers `get_bee_treatment_guard`. `invokeApiaryTool` fans `offers`/`accept_contract`/`inspect_contracts` to `manageApiaryContracts` and everything else to `manageBees` (`apiary.ts:12-26`). No duplicate was found.
- **Colony acquisition exists and is the only bee-buy path.** `manageBees` action `establish` (`registry-livestock-bees.ts:69-143`) creates `B-001…B-030`, posts a balanced `apiary`/`cash` purchase at the catalog `hive_value_cents` (25,000¢), caps at `max_colonies` and checks cash. Seed-1 probe: four `establish` calls all returned `OK` with `healthPct:80, population:20000, miteLevel:0.1`.
- **No gating hides the tool on a fresh farm.** `manage_bees` has no `available:` predicate and phase `M/A/E` (`apiary.ts:34-40`), so a farm with no apiary can call it on day 1.
- **Placement is a real mutation.** `manageBeesPlace` (`registry-livestock-bees-actions.ts:39-210`) sets `placement`, `placementFactor` (near_bloom = catalog 1.15), `placementConfigured`, consumes a move plan, optionally upserts an apiary seam, posts move cost and applies `hiveMoveStress`. Seed-1 probe: four placements returned `placementFactor: 1.15` for `near_bloom`, `1` for `yard`, each with `colonyStressHealthLoss: 3` for an unbriefed move.
- **Provider schema gap is FIXED (v1 HF-1).** `COMMON_TOOL_ARG_KEYS` (`src/farmbench/tools/input-schema-fallbacks.ts:24-103`) now includes `site`, `offerId`, `hiveCount`, `standPlanId`, `waterCheckPassed`, `distanceKm`, `nightMove`, `crewSize`, `quantityKg`, `quantityL` and `channel`, merged into every generated fallback schema at `:140-151` and `registry.ts:224-237`. The exported `manage_bees` schema (seed-1 probe) contains all of these; `sell_product` also carries `channel`.
- **Duplicate-notice crash is FIXED (v1 HF-3).** `inputs.ts:268-271` wraps the ETA notice id in `uniqueNoticeId` (`core/ids.ts:116-125`). Probe: two rationed input orders on day 1 produced `NOTICE-INPUT-ETA-0-1` and `NOTICE-INPUT-ETA-0-1-2`; `end_day` advanced to day 2 without an invariant crash.

## What is broken or missing now

1. **`requireStandPlan` is still a dead end (HF-2).** `requireStandPlan` (`registry-apiary-upkeep.ts:118-141`) only accepts a `standPlanId` on the seam patch or an existing seam. `planHiveMove` (`:148-229`) writes a `hiveMovePlans` row but never a `standPlanId`; `manageApiaryUpkeep`/`stand_upkeep` (`:295-414`) writes `standId` but not `standPlanId`. Seed-1 probe, fresh farm: establish 3 → `accept_contract` (reserves `B-001`) → `place B-001` = `STAND_PLAN_REQUIRED` with reason "paid pollination needs a briefed move…" and **no enabling tool named**; `plan_move` = OK but retry `place` still `STAND_PLAN_REQUIRED`; `stand_upkeep` = OK but retry still `STAND_PLAN_REQUIRED`; only `place(..., standPlanId:'PLAN-1')` succeeds. The argument is now in the schema, but neither advertised action leads to it.
2. **Placement-factor fallback is still inconsistent (HF-13).** `manageBeesPlace` returns `VALIDATION_ERROR` when `near_bloom_placement_factor` is absent (`registry-livestock-bees-actions.ts:70-80`) while `manageBeesReposition` silently uses `?? 1.15` (`:1020`).
3. **Siting helpers are pure and reachable but advisory.** `assessHiveSiting`/`geographyForageFactor` are consulted by the handler path (`apiary-quality.ts:288-314,364-390`) and `reposition` reports a cost, but `place` does not change `placementFactor` by siting hazard — it only records the chosen `site` and the near-bloom constant.

## Exact fixes

- In `requireStandPlan` (`registry-apiary-upkeep.ts:118-141`), treat a `hiveMovePlans` entry whose `contractId` matches an accepted contract and names the colony as satisfying the plan, or have `planHiveMove` upsert `standPlanId` into the colony's apiary seam. Return `data.enablingTool: 'manage_bees'` and the exact argument names in the `STAND_PLAN_REQUIRED` result, and advertise `plan_move`/`stand_upkeep` in the `manage_bees` description (`apiary.ts:38-39`).
- Unify the near-bloom factor fallback: replace the hard error at `registry-livestock-bees-actions.ts:70-80` with the same `?? 1.15` used at `:1020`, or centralise the lookup in `apiary-quality.ts` and call it from both.
- Add a regression test that accepts a contract, briefs a move with `plan_move`, and asserts `place` then succeeds without a raw `standPlanId`.

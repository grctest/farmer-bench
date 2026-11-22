# Stage 4 — Placement and relocation

The agent must be able to place hives at a chosen site and relocate them to a safer one, paying a real move cost. The mechanics do mutate state and post ledger entries, but two wiring gaps undercut relocation: the hazard-bearing `siteKind` argument is missing from the provider-facing schema, and moving to a safe `site` without also overwriting `siteKind` leaves the old hazard seam active.

## What works

- `manage_bees` is a single registered tool (`src/farmbench/tools/livestock/apiary.ts:28-42`; order 82, phase `M/A/E`, domain `apiary`), with `place` and `reposition` routed by `manageBees` (`tools/livestock/registry-livestock-bees.ts:28-90`, `:63,69-70`). [[lat.md/tool-catalog#Field and animals]]
- `manageBeesPlace` (`registry-livestock-bees-actions.ts:55-143`) validates `site` via `isApiaryPlacement` (allowed `yard`/`near_bloom`/`spray_adjacent`, `:62-70`), computes `apiaryPlacementFactor` (`bees.ts:54`), writes `placement`, `placementFactor`, `placementConfigured: true` into `state.apiary` (`:125-135`), and upserts an apiary seam with `siteKind`/`fieldId`/`standPlanId`/`waterCheckPassed` from `parseHiveBriefing` (`:136-143`; `registry-apiary-upkeep.ts:32-92,95-112`). A move plan with a distance posts a real ledger cost (`:153-172`).
- `manageBeesReposition` (`registry-livestock-bees-actions.ts:995-1103`) validates the colony and site, applies `repositionCost` (`:1026-1030`), posts a balanced `professional_fees`/`cash` ledger entry and updates `finance.cashCents` from the ledger (`:1038-1050,1068-1070`), then writes the new `placement`/`placementFactor` and any briefing seam (`:1051-1080`). [[lat.md/enterprise-economics#Apiary quality]]
- `hiveMoveStress` (`src/farmbench/engine/bees.ts:319-342`) is real and reachable: unplanned move −3 health, a briefed night move worked in daylight −1, a briefed night move 0. Both `place` and `reposition` call it (`registry-livestock-bees-actions.ts:94-98,1021-1025`) and debit colony health (`:130,1056`); `withHiveMoveStressNotice` emits `HIVE_MOVE_STRESS` (`registry-apiary-upkeep.ts:252-270`). `plan_move` (`:156-246`) records distance, nightMove, forageTarget and contract terms.
- `requireStandPlan` (`registry-apiary-upkeep.ts:118-149`) gates paid-pollination moves with `STAND_PLAN_REQUIRED` and an `enablingTool`/`argument` hint; `stand_upkeep` (`:312-431`) charges a fee and raises colony health by 1.

## What is broken or missing for an AI agent

- **`siteKind` is hidden from the tool schema (F-02).** `parseHiveBriefing` reads it (`registry-apiary-upkeep.ts:37,52,86`), but `siteKind` is absent from `tools.manage_bees` in `input-schema-fallbacks.json` and from `COMMON_TOOL_ARG_KEYS` (`input-schema-fallbacks.ts:115-237`). The generated closed `inputSchema` (`registry.ts:233-247,376-390`) therefore rejects or omits it for native tool-callers: the exact argument that selects a hazardous or safe site is undiscoverable through the advertised schema. `site` itself is restricted to three safe-ish values (`registry-livestock-bees-actions.ts:62-70,1002-1007`), so `stock_route`/`water_point` cannot be selected via `site` at all — only via the hidden `siteKind` seam field.
- **Relocation can leave the hazard behind (F-05).** `reposition` upserts the seam only when `briefing.seam !== undefined` (`registry-livestock-bees-actions.ts:1062-1080`). Passing a new `site: 'yard'` without `siteKind` changes `placement`/`placementFactor` but leaves the prior `seam.siteKind === 'stock_route'`, and `createApiarySystem` keeps charging `SITING_STOCK_HAZARD` (`bees.ts:779-800`). A naive "move to safety" action silently fails to clear the hazard.
- **Move stress may be charged on a no-op.** `reposition` calls `hiveMoveStress` with `planned = briefing.seam !== undefined || movePlan !== undefined` (`registry-livestock-bees-actions.ts:1020-1025`), so a bare `reposition` with no briefing is "unplanned" and loses 3 health even if the destination is identical; `place` likewise (`:93-98`).
- **`SITING_SPRAYER_ROUTE` placement is not a siting score.** `placement: 'spray_adjacent'` changes `placementFactor` (honey) and enables the separate flat drift roll (`bees.ts:687-707`), but `assessHiveSiting`'s spray branch is inert (Stage 2); there is no single "score → move" contract the agent can reason about.
- **No enabling alert for relocation.** `apiaryAlerts` (`bees.ts:513-590`) never suggests a move; the agent learns `STAND_PLAN_REQUIRED` only by probing (Stage 1).

## How to fix

- Add `siteKind` and `standPlanId` to `COMMON_TOOL_ARG_KEYS` (`input-schema-fallbacks.ts:115-237`), regenerate `input-schema-fallbacks.json`, and add a validation test for `manage_bees place/reposition` with `siteKind`.
- In `manageBeesReposition`, always upsert the seam with the requested `siteKind` (default to a mapped safe kind when a new `site` is given) so relocation actually clears `SITING_STOCK_HAZARD`; add a seeded test that moving from `stock_route` to `yard` removes the hazard notice on the next tick.
- Allow selecting `stock_route`/`water_point` through `site` as first-class hazardous sites (or document and enforce `siteKind` as the sole site selector), so the scoring and placement vocabularies agree.
- Emit a `relocate_available` observation alert naming the safer `siteKind` and expected `repositionCost`; skip move stress when `site`/`siteKind` is unchanged.

## Evidence

Source-verified: `apiary.ts:28-42`; `registry-livestock-bees.ts:28-90`; `registry-livestock-bees-actions.ts:55-143,995-1103,1323-1332`; `registry-apiary-upkeep.ts:32-112,118-149,156-270,312-431`; `bees.ts:54,319-342,687-707,779-800`; `foundation-seams.ts:114-122`; `input-schema-fallbacks.ts:115-247`; `input-schema-fallbacks.json tools.manage_bees`; `registry.ts:233-247,294-303`. Runtime dispatcher probe unavailable (environment EIO), see folder README.

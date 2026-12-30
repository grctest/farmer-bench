# 04 — Placement and relocation

## Scope

`manage_bees place`, `reposition`, `hiveMoveStress`: can the agent move hives to a safer site, and what does it cost?

## Design intent

- `lat.md/livestock.md` — "Unplanned moves cost health through `hiveMoveStress`".
- `lat.md/tool-plumbing.md` — `parseHiveBriefing` validates field id, `siteKind` against `HIVE_SITE_KINDS`, and stand identifiers; `requireStandPlan` blocks only colonies reserved for paid pollination; `planHiveMove`/`withHiveMoveStressNotice`.
- `lat.md/livestock.md#Apiary` — colonies and their accepted pollination contracts.

## Source map

- `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts#manageBeesPlace`, `#manageBeesReposition`
- `src/farmbench/tools/livestock/registry-apiary-upkeep.ts#parseHiveBriefing`, `#planHiveMove`, `#requireStandPlan`, `#withHiveMoveStressNotice`
- `src/farmbench/engine/bees.ts#hiveMoveStress`, `#isApiaryPlacement`, `#apiaryPlacementFactor`
- `src/farmbench/engine/apiary-quality.ts#repositionCost`
- `src/farmbench/engine/state/foundation-seams.ts#HIVE_SITE_KINDS`

## What works (runtime-probed, seed 1)

- `manage_bees establish` creates `B-001` (health 80, population 20,000, value 20,000c) with `placement: 'yard'` and `placementConfigured: false`.
- `place` accepts both `site` (`yard` / `near_bloom` / `spray_adjacent`) and the optional briefing `siteKind` (all five `HIVE_SITE_KINDS`; `siteKind` and `site_kind` both work); it refuses a second placement (`colony placement is already configured`), an unknown site kind, and a missing `site` when only `siteKind` is given.
- `place site='yard', siteKind='stock_route'` writes the seam and the hazard (0.23) with a `HIVE_STOCK_HAZARD` notice on the next tick.
- `reposition site='yard', distanceKm=0.5` cleared the stock-route hazard on the next tick (`sitingHazardFactor` 0.23 → 0). It sets `siteKind` to the chosen `site`, charges `repositionCost` (1,084c for 0.5 km at the loaded wage) through `professional_fees`, and applies 3 health of unplanned-move stress.
- Unbriefed moves cost 3 health (`UNPLANNED_HIVE_MOVE_HEALTH_LOSS`); a planned night move worked in daylight costs 1 (`DAYLIGHT_NIGHT_MOVE_HEALTH_LOSS`). Planned moves within the evening/night consume the `hiveMovePlans` entry and cost no health.
- `plan_move` → `standPlanId` satisfies the paid-pollination stand-plan gate; routine stock-route siting is flagged rather than refused (per `lat.md/tool-plumbing.md`).

## What is broken or missing for an AI agent

1. **[High] `place` does not write `siteKind` from `site`.** Placing with `site: 'spray_adjacent'` leaves `apiarySeams` unset, so `assessHiveSiting` is skipped and only the drift fallback (`0.15 × driftExposure`, active only when a spray order is currently running) remains. The agent must know to pass a second, hidden `siteKind` field on top of `site` to trigger the dispatch's own siting model. This is the remaining High caveat in the prompt notes (HS-01).
2. **[Medium] The two placement arguments are asymmetric.** `site` only accepts three values (`yard`, `near_bloom`, `spray_adjacent`), while `siteKind` accepts five (`+ stock_route`, `+ water_point`). The agent cannot "place at stock_route" with the natural argument and cannot "reposition to stock_route" at all: `manageBeesReposition` forces `targetSeam.siteKind = site`.
3. **[Low] `reposition`'s siteKind contract is inconsistent.** It overwrites the seam's `siteKind` with `site` even if the caller passes a `siteKind` briefing (the briefing's `siteKind` is discarded on reposition). The same `site`/`siteKind` ambiguity makes the declared assessment hard to target.
4. **[Low] The hazard alert requires a tick to appear.** The `siting` alert and `sitingHazardFactor` only appear after settlement; a just-placed colony reads as safe until the next tick.
5. **[Low] No `enablingTool` breadcrumb for `siteKind` in the place response.** The tool echoes `site` and `briefing` but does not document that the seam is what carries siting risk, so an agent learning from readouts cannot discover the missing field.

## Fix

- In `manageBeesPlace` (`registry-livestock-bees-actions.ts`), after computing `site`, upsert the seam with `siteKind: site` (and `site` from `siteKind` for the hazard kinds). Add a dispatcher regression: `place site='spray_adjacent'` yields a `SITING_SPRAYER_ROUTE` hazard next tick.
- Unify the `site` and `siteKind` vocabulary: either let `site` accept `HIVE_SITE_KINDS` and derive `placementFactor` for the hazard kinds (1 for stock/water), or make `siteKind` the single argument and keep `site` as the forage-placement alias.
- On `reposition`, keep `targetSeam.siteKind = siteKind ?? site` so a caller can target a specific site kind.
- Publish the candidate hazard in the `place`/`reposition` response (call `assessHiveSiting` inline) so the agent sees the consequence immediately.

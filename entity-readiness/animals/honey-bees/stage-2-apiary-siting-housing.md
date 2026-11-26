# Stage 2 — Apiary siting and housing: best and worst

Verdict: **Partially functional** (Exposed ✓, Reachable partial — HB-06, Executed ✓, Effective partial, Observable ✓, Settled ✓, Repeatable ✓). Findings: HB-06 (caller-supplied geography), HB-04 (no capacity binding), HB-11 (asset basis).

## Public tool/action and exact schema

| Tool / action | Schema |
|---|---|
| `manage_bees action=place` with `site ∈ {yard, near_bloom, spray_adjacent}`, `colonyId`/`colony_id`, `standPlanId`, `waterCheckPassed`, `distanceToBloomKm`, `waterDistanceKm`, `shadePct`, `windbreak` | Generated closed `manage_bees` schema (`input-schema-fallbacks.json` per-tool keys + `COMMON_TOOL_ARG_KEYS:422-571`, `ENV_READINESS_HANDLER_ARG_KEYS:48-130`); `site`, `standPlanId`, `distanceKm`, `nightMove` present in `COMMON_TOOL_ARG_KEYS:466-479` |
| `manage_bees action=reposition` with `site`, `distanceKm`, `nightMove`, `standPlanId` | Same schema; `phase: 'M/A/E'` at `tools/livestock/apiary.ts:45-51` |
| `manage_bees action=plan_move` (briefing seam) | `tools/livestock/registry-apiary-upkeep.ts#parseHiveBriefing`, `#planHiveMove` |

## Registration and availability predicate

`apiaryToolEntries` is the sole `manage_bees` registration (`tools/livestock/apiary.ts:41-53`), assembled at `tools/registry.ts:183`; no `available` predicate, so siting is callable whenever the tool phase allows. Provider visibility via `providerVisibleTools():520-522`; dry-run preview accepted because `apiary ∈ DRY_RUN_DOMAINS` (`registry.ts:198-209`).

## Handler

`manageBeesPlace` (`tools/livestock/registry-livestock-bees-actions.ts:52-235`) validates the colony and site, requires `requireStandPlan` (`:85-93`), computes `hiveMoveStress` (`:101-105`), `geographyForageFactor` (`:137-143`) and `apiaryPlacementFactor(site, catalog.near_bloom_placement_factor)` (`:144-152`), then persists `placement`, `placementFactor` and a health debit (`:153-163`). `manageBeesReposition` (`:1042-1167`) applies the same stress/factor and charges `repositionCost`. `manageApiaryUpkeep` and `planHiveMove` are consulted first by `manageBees` (`registry-livestock-bees.ts:82-87`).

## Engine mutation

- Siting hazards are seeded from persisted landscape seams: `assessHiveSiting(seam.siteKind, …)` (`engine/apiary-quality.ts:621-671`) returns `SITING_STOCK_HAZARD` (1.5 colony health/day, 0.25 hazard), `SITING_WATER_HAZARD` (1.5, 0.2) or `SITING_SPRAYER_ROUTE` (0.375, 0.15×proximity, drift factor = proximity). `createApiarySystem` reads these each tick and applies `siting.colonyHealthPerDay / 4` plus notices (`engine/bees.ts:859-866,1010-1041`).
- Drift: catalog `spray_drift_exposure_probability: 0.1`, `spray_drift_health_loss_points: 5` (`catalog/data/apiary/apiary.json`); applied when an active spray order targets a field linked to an apiary seam and no pollinator notice exists (`bees.ts:872-930`). Near-bloom factor uses catalog `near_bloom_placement_factor: 1.15` via `apiaryPlacementFactor` (`bees.ts:147-158`).
- Water need is gated by `consumeColonyWater` (`bees.ts:104-115`): default 4 L, 1 L/tick draw, 0.5 health/tick and 0.5× nectar when empty; the tool `manage_bees action=water` writes `waterL` (`registry-livestock-bees-actions.ts:374-405`, see HB-12).
- **Gap (HB-06):** `distanceToBloomKm`, `waterDistanceKm`, `shadePct`, `windbreak` are `numberArg`/caller flags at `:137-143`, not derived from persisted field/landscape state; the persisted `placementFactor` then feeds honey nectar and `effectiveHives` (`bees.ts:591-605`).

## Scheduler / Night caller

`createApiarySystem` runs every tick (`systems.ts:187-189`, `tick.ts:33`) and re-evaluates siting hazard, drift, water and bloom each day; siting itself is a synchronous tool mutation with no work order (HB-04).

## Persisted state and invariants

`ApiaryState.placement`, `placementFactor`, `sitingHazardFactor`, `driftExposureFactor`, `lastDriftExposureOrdinal` are persisted in `state.apiary`; `assertApiary` bounds `placement` to the three-site enum and `placementFactor` to 0–2 (`invariants-livestock.ts:299-309`). Seam data lives in `state.apiarySeams` (`registry-apiary-upkeep.ts#upsertApiarySeam`).

## Observation / alert

`apiaryAlerts` publishes `apiary:siting`, `apiary:water` and `apiary:mite` alerts with enabling tools (`bees.ts:639-682`); `get_apiary_quality` reports `placement` and hazard (`tools/registry/foundation.ts:571-594`); `get_bee_treatment_guard` discloses withdrawal state (`tools/livestock/bees.ts:19-91`). Siting risk is observable **after** placement; establishment does not itself expose a landscape risk report (the agent must supply/review it).

## Ledger / NAV settlement

A planned move with distance charges `professional_fees` debit / `cash` credit via `repositionCost` (`registry-livestock-bees-actions.ts:107-125,181-200`); reposition always charges (`:1080-1104`). `valueCents` is recomputed daily as `25000 × (population/20000) × (health/100) × (1 - sitingHazard) + syrupValue` (`bees.ts:1198-1204`), so bad siting lowers the NAV asset (`scoring.ts:552`).

## Evidence matrix

| Gate | Status | Evidence | Class |
|---|---|---|---|
| Exposed | Pass | `site`/`standPlanId`/`distanceKm` in merged closed schema | source-verified |
| Reachable | Partial | Stand plan gate is real; geography numbers are caller-supplied (HB-06) | source-verified |
| Executed | Pass | Health debits, seams, notices, ledger postings in handlers and tick | source-verified |
| Effective | Partial | Drift 0.1/5, 1.15 near-bloom, siting hazards reach state; geography multipliers lack persisted truth | source-verified |
| Observable + recoverable | Pass | Siting/water alerts, enabling tools, non-destructive rejections | source-verified |
| Settled + durable | Pass | `valueCents` recomputed with hazard and scored | source-verified |
| Repeatable + economical | Pass | Re-placement/reposition charge once per call and persist | source-verified |

## Findings

HB-06 (High), HB-04 (Medium), HB-11 (Low). See `findings-and-fixes.md`.

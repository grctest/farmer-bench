# Verification record — Deer pressure

Re-audited 2026-11-28 at HEAD `b170effb` (prior pack: `b22a8a34`; five newer commits changed `wildlife.ts` and its registry entry). All claims `source-verified` direct reads unless labelled.

## Docs read

`lat.md/precision-agronomy.md#Vertebrate pests` / `#Seeded pressure` (documents triangular draw, no baseline, 0.18 cap, default enforcement), `lat.md/crops.md`, `lat.md/weather.md`, `lat.md/enterprise-economics.md`, `lat.md/finance-night.md`, `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`, current-map docs and root `README.md`/`CHANGELOG.md`.

## Source reads and caller sweeps

| Symbol | Location | Result |
|---|---|---|
| `WILDLIFE_PROFILES.deer` | `wildlife.ts:27-36` | peak 210, spread 150, vulnerable 0–365, damage 0.045 — matches prompt |
| `WILDLIFE_CONTROLS` | `wildlife.ts:89-129` | deer_fence 5,200¢/0.78, repellent 900¢/0.38 target deer |
| `wildlifePressure` | `wildlife.ts:216-222` | stream draw × triangular band, no 0.25 baseline (WLD-deer-02) |
| `MAX_WILDLIFE_DAMAGE_SHARE` | `wildlife.ts:147` | 0.18, not 0.4 (WLD-deer-01) |
| `WILDLIFE_CROP_VALUE_CENTS_PER_ACRE` | `wildlife.ts:150` | 100,000 — matches prompt |
| `economicThresholdForSpecies` | `wildlife.ts:310-327` | single authority at `:480` (damage) and `:367` (decision) — resolved |
| `wildlifeFieldFactor` | `wildlife.ts:465-487`; `agronomy.ts:1153` | 1 without seam; damage capped 0.18; trailing factor in `fieldPestQuality` |
| `installWildlifeControl` | `wildlife.ts:595-695` | acres-scaled cost, 4-cap, habituation, duplicate/cash rejection, totals |
| tool schema | `tools/registry/wildlife.ts:111-131`; `schema-extras.ts:20-45`; `tools/registry.ts:606-608` | hand-written schema admits `advisoryOnly`; default enforcement on — resolved |
| `recordWildlifeObservation` | `wildlife.ts:701-730` | all-zero skip — resolved |
| `wildlifeAlerts` | `wildlife.ts:749`; `observe-views.ts:2662` | published with enabling tool |

## Trace chain

`TOOL_REGISTRY` (`scout_wildlife`, `install_wildlife_control`, `get_wildlife_status`) → `invokeTool` → `recordWildlifeObservation`/`installWildlifeControl` → `runTick` → `wildlifePressure`/`wildlifeFieldFactor` → `agronomy.ts#fieldPestQuality` → yield/lot quality → `buildObservation`/`wildlifeAlerts` → `postLedgerEntry` → invariants.

## Evidence classes / not probed

`source-verified` for symbols above; `committed-artifact` for root baseline/prior packs; `historical` for stale prompt formulas/caps and resolved finding IDs; **`runtime-probed`: none**. No dispatcher run, `bun test`, check chain or model provider.

## Renewal verification

Renewed 2026-11-30 from direct source reads only: `src/farmbench/engine/agronomy.ts`, `src/farmbench/engine/application-constraints.ts`, `src/farmbench/engine/community.ts`, `src/farmbench/engine/emergency-response.ts`, `src/farmbench/engine/events.ts`, `src/farmbench/engine/observe-alerts.ts`, `src/farmbench/engine/pests.ts`, `src/farmbench/engine/tick.ts`, `src/farmbench/engine/water-operations.ts`, `src/farmbench/engine/wildlife.ts`. Exact symbol/caller checks are listed in `findings-and-fixes.md`; 3 prior finding(s) resolved, 4 remain open. No live model provider, `bun test`, full check chain, or fixed-seed dispatcher run was performed; prior result folders were used as historical leads only.

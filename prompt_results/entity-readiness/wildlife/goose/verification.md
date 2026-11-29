# Verification record — Goose pressure

Re-audited 2026-11-28 at HEAD `b170effb` (prior pack: `b22a8a34`). Claims `source-verified` direct reads unless labelled.

## Docs read

`lat.md/precision-agronomy.md#Vertebrate pests` / `#Seeded pressure`, `lat.md/crops.md`, `lat.md/weather.md`, `lat.md/enterprise-economics.md`, `lat.md/finance-night.md`, `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`, current-map docs and root docs.

## Source reads and caller sweeps

| Symbol | Location | Result |
|---|---|---|
| `WILDLIFE_PROFILES.goose` | `wildlife.ts:42-47` | peak 120, spread 90, vulnerable 0–150 (prompt 0–45 — WLD-goose-07), damage 0.03 |
| `wildlifePressure` | `wildlife.ts:216-222` | triangular draw, no 0.25 baseline (WLD-goose-02) |
| `MAX_WILDLIFE_DAMAGE_SHARE` | `wildlife.ts:147` | 0.18, not 0.4 (WLD-goose-01) |
| `WILDLIFE_CROP_VALUE_CENTS_PER_ACRE` | `wildlife.ts:150` | 100,000 |
| `economicThresholdForSpecies` | `wildlife.ts:310-327`, used `:480`/`:367` | one authority — resolved |
| `wildlifeFieldFactor` | `wildlife.ts:465-487`; `agronomy.ts:1153` | cap 0.18, trailing factor in `fieldPestQuality` |
| `installWildlifeControl` | `wildlife.ts:595-695` | acre-scaled cost, 4-cap, default payback enforcement via tool |
| tool schema | `tools/registry/wildlife.ts:111-131` | `advisoryOnly` admitted; default enforcement on — resolved |
| `recordWildlifeObservation` | `wildlife.ts:701-730` | all-zero skip — resolved |
| `wildlifeAlerts` | `wildlife.ts:749`; `observe-views.ts:2662` | published |

## Trace chain

`TOOL_REGISTRY` (`scout_wildlife`, `install_wildlife_control`, `get_wildlife_status`) → `invokeTool` → observation/install → `runTick` → `wildlifePressure`/`wildlifeFieldFactor` → `agronomy.ts#fieldPestQuality` → yield → observation/alerts → ledger → invariants.

## Evidence classes / not probed

`source-verified` for symbols above; `committed-artifact` for root baseline/prior packs; `historical` for stale prompt values and resolved IDs; **`runtime-probed`: none**. No dispatcher run, `bun test`, check chain or model provider.

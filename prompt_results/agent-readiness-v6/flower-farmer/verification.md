# 92 — Verification

## Method

Read/glob/grep + `lat_locate` only (lat_locate: no matches on all queries — direct reads used). No bash, tests, lint/typecheck, `lat check`, scripts, or providers. Runtime **not re-probed**; no seed executed.

## Symbol / caller verification

| Symbol | Exists | Live callers |
|---|---|---|
| `FLOWER_CROP_IDS` / `isFlowerCropId` / `FLOWER_SALE_UNIT` | yes (`catalog/schemas.ts:68`, `flower-contract.ts:25,67`) | contract, quality, completion, zones, channels |
| `createCropStand` + `createFlowerCuttingState` | yes (`phenology.ts:371`, `flower-contract.ts:162`) | planting completion (`crop-completion.ts:1065,1103`) |
| `stageForGdd` / `FLOWERING_GDD_FRACTION` / `stageForStandGdd` | yes (`452,131,575`) | agronomy tick; flower hold at flowering |
| `flowerStandHarvestReady` / `flowerHarvestReady` | yes (`phenology.ts:332`, contract `:130`) | whole-field completion, zoned gate, booking |
| `applyFlowerHarvestCompletion` | yes (`crop-completion.ts:1322`) | `crop-completion-harvest.ts:400` |
| `harvestQualityOverlay` (flower) / `evaluateFlowerQuality` | yes (crop-quality; `flower-quality.ts:85`) | completion + zoned commit |
| `flowerCoolingGate` / capacity gate / `buildFlowerCoolerStructure` | yes (`infrastructure-assets.ts:409,480,556`) | completion, storage hold, sell_direct, alerts |
| `advanceFlowerQuality` | yes (`flower-quality.ts:153`) | `advanceStoredCropQuality` (`crop-quality.ts:1265`) ← agronomy Night (`agronomy.ts:2092`) |
| `processHarvestLot` / `advancePostharvestNight` | yes (`postharvest.ts:440s,651`) | postharvest tools; Night via `labor-system.ts:832` |
| `settledLotPriceCents` / `directCapacityRemaining` / `buyerStandingBlock` | yes (`market-sale-paths.ts:396`, direct-channels, buyer-standing) | sell_direct (`427,857,1078`) |
| `postFlowerCutLabour` / fallback labour | yes (`labor.ts:228`) | whole-field completion only — **not** zoned commit (F92-04) |
| `flowerEnterpriseBudget/Observation` | yes (`flower-enterprise.ts:576,646`) | `diversification.ts:564`, observation views |
| NAV assembly / invariants | yes (`scoring.ts:565-759`; `invariants.ts:1042-1078`) | no flower bucket (F92-05) |
| `TRANSPLANT_CROPS` flower rows | yes (`transplants.ts:50-65`) | transplant tools |

## Limitations

- Generated fallback schema key lists in single-line `input-schema-fallbacks.json` could not be enumerated with allowed tools (same limitation as 91 verification.md); construction logic verified instead.
- Scheduler re-activation of a cooler-queued harvest order after `build_structure` was not traced to a definite resume edge in read code; labeled not probed, not claimed functional.
- Specialty settlement cooler parity (F92-03) is based on the traced handler sections (940–1489) plus grep for the gate symbols across tools; a gate in an unread slice would refute the specialty half of F92-03 — the zoned-mint half is directly read.
- Economics: source arithmetic only; catalog provenance is estimate/low throughout the flower enterprise.

## Compliance

Writes only under `prompt_results/agent-readiness-v6/flower-farmer/`. No source/tests/catalogs/`lat.md/`/prompts modified.

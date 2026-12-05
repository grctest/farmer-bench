# 93 — Verification

## Method

Read/glob/grep + `lat_locate` only (no matches on any query — direct reads used). No bash, tests, lint/typecheck, `lat check`, scripts, providers. Runtime **not re-probed**; no seed executed. Margin statements are source arithmetic on published constants, labeled as such.

## Symbol / caller verification

| Symbol | Exists | Live callers / notes |
|---|---|---|
| `placeInputOrder` / `seedOrderDepositCents` / `supplierOrderFill` | yes (`input-market.ts:578,297,128`) | inputs tool path (handler body not line-read — source-partial) |
| `seedRateSeedsPerAcre` / population bands | yes (`seed-populations.ts:203,168-177`) | planting population checks |
| `fieldPestQuality` / `dailyQualityProduct` | yes (`agronomy.ts:937`, `phenology.ts:727`) | agronomy Night quality integral |
| `floweringHeatGroup` + `FLOWERING_HEAT_RULES` flower rows | yes (`crop-zones.ts:1490`, `timing-curves.ts:682-695`) | agronomy hot-days → `flowerHarvestGrade` |
| `createLaborSystem`/`dailyLaborCycle` (prompt mapping) | labor system files read via `labor.ts` posting path | `postFlowerCutLabour:228` + fallback `crop-completion.ts:1549-1580` (MI-04) |
| `processHarvestLot` / `buildPostharvestLine` | yes (`postharvest.ts:82-92` flower_grading, `:440s`) | optional; raw-lot sale verified in `market-channels.ts:762-781` |
| `advancePostharvestNight` / `POSTHARVEST_GRADED_SHELF_LIFE_DAYS=7` | yes (`postharvest.ts:177,651`) | Night via `labor-system.ts:832` |
| `advanceFlowerQuality` + `holdingMode` | yes (`flower-quality.ts:141,153`) | Night via `crop-quality.ts:1218,1265` ← `agronomy.ts:2092`; **no persisted field** (M93-02) |
| `flowerCoolingGate` | yes (`infrastructure-assets.ts:409`) | harvest completion, hold, sell_direct — **not** zoned commit (M93-03) |
| `settledLotPriceCents` / `directPremiumPct` family | yes (`market-sale-paths.ts:396`; channel premium in handler) | sell_direct pricing |
| `flowerEnterpriseBudget` | yes (`flower-enterprise.ts:576`) | excludes owner labour (M93-04) |
| `consumeInventoryQuantity` (prompt mapping) | storage-logistics seam referenced by enterprise disposal | not separately line-traced; disposal path read at `flower-enterprise.ts:464+` |

## Limitations

- Input-order cash posting (deposit leg) and plant-order seed-inventory rejection were located by symbol but not line-read; establishment claims rest on planting completion + catalog rates.
- Generated fallback schema lists (single-line JSON) not enumerable under allowed tools — same limitation as 91/92.
- Scheduler re-activation of cooler-queued orders after building a cooler: not traced to a definite resume edge; not claimed.
- Zoned-labour absence (M93-03) is verified for the read commit slice `crop-zone-commit.ts:343-488`; a labour posting in an unread downstream helper would refute that half.

## Compliance

Writes only under `prompt_results/agent-readiness-v6/minimum-input-flower-farmer/`. No source/tests/catalogs/`lat.md/`/prompts modified.

# Verification

Re-derived 2026-12-29 for `prompts/sales-prompts/19-egg-shell-quality-farmer.md` against the current tree.

## Evidence classes

- `source-verified`: file + symbol + live-caller chain exists in `src/`.
- `runtime-probed`: fixed-seed (`seed 1`) public dispatcher probe (`invokeTool`) with the observed output recorded below.
- Escape-hatch: synthetic state clones used only to isolate the shell/grade price arithmetic (nothing was written to the repo state; the same `sell_product` handler ran).

## Anchor table

| Doc symbol | File present | Symbol present | Live caller (non-test) |
|---|---|---|---|
| `eggShellQualityMultiplier` | `src/farmbench/tools/livestock/registry-livestock-sales.ts` | yes (line 265) | `sellLivestockProduct` line 743 |
| `eggHousingPremiumMultiplier` | same | yes (line 318) | `sellLivestockProduct` line 828 |
| `eggPremiumMultiplierFor` | `src/farmbench/engine/housing.ts` | yes (line 299) | `eggHousingPremiumMultiplier`; `observe-alerts.ts:5223`; `RANGE_EGG_PREMIUM_PCT` (fixture-only) |
| `HOUSING_GUIDE_MATRIX` | `src/farmbench/engine/housing.ts` | yes (line 188) | `observe-alerts.ts`; `livestock-welfare.ts:117`; `foundation.ts:431`; `grazing.ts:135` |
| `RANGE_EGG_PREMIUM_PCT` | `src/farmbench/engine/grazing.ts` | yes (line 135) | **none** — only `runHousingPairFixture` (tests only) |
| `gradeMultiplier` | `src/farmbench/engine/market-sale-paths.ts` | yes (line 930) | not called on the egg path; egg grade reaches the same table via `qualityAdjustedPriceCents` (line 438) |
| `settledLotPriceCents` | same | yes (line 645) | `sellLivestockProduct` line 765 |
| `buildObservation` | `src/farmbench/engine/observe.ts` | yes (line 5509) | `get_observation` |
| `buildSalesObservationSlices` | `src/farmbench/engine/observe-views.ts` | yes (line 1574) | `buildObservation` |
| `eggShellQualityMultiplier` (doc) | yes | yes | live |
| `HOUSING_GUIDE_MATRIX` doc claim "1.08× feed" | yes | yes | **not read by the tick** |
| `LOT_QUARANTINED` | `src/farmbench/engine/livestock-sale-gate.ts:169` | yes | **not in `tool-codes.ts` `ToolResultCode`** |

`lat.md` paths referenced: `lat.md/livestock.md`, `lat.md/community-welfare.md#Housing and pasture`, `lat.md/enterprise-economics.md` — all present.

## Probe fixtures and raw observations

All probes are in `probes/` and run from the repo root with `bun`.

### `probe-egg-setup.ts` — opening/collect/sale smoke

- `get_herd_guide` → `freerange` `eggPremiumMultiplier 1.12` / `confinement` 1.
- `buy_livestock` for layers returns the opening `H-001`; `create_housing` + `move_herd` binds `HSG-1` freerange (head 60).
- `manage_poultry register` seeds `BATCH-H-001-0-1-SEED` `shellQualityPct 100`.
- After 3 uncollected days: `collect` lot grade `contaminated` (floor contamination 5.673) → `sell_product` → `HARNESS_ERROR` `LOT_QUARANTINED`.
- Caller price: `sell_product {product:'eggs', quantity:40, priceCents:99999}` → `INVALID_SALE`.

### `probe-egg-quality-arithmetic.ts` — pure tables + two housing legs + shell/grade sales

- `HOUSING_MATRIX` freerange 1.12 / pasture 1 / confinement 1, `RANGE_EGG_PREMIUM_PCT 0.1200000000000001`.
- `GRADE_MULTIPLIERS`: `A` 1, `free-range A` 1, `B` 0.9, `C` 0.72.
- Confinement leg: 78 eggs, `eggHousingPremium 1`, revenue 2,165 c, welfare 1.041.
- Range leg: 72 eggs, `eggHousingPremium 1.12`, revenue 2,273 c, welfare 1.057.
- Shell/grade sale (same 78-egg lot): 100/A 2,165 c; 70/B 1,169 c (shellMult 0.6, `productQualityMultiplier` 0.54); 60/C 778 c (shellMult 0.5, `productQualityMultiplier` 0.359).

### `probe-egg-sale-terms.ts` — observation + forged args + processor channel

- `sales.saleableLots` after a real collect: 1 row only (`L-001` diesel, base 0, `netQuoteCentsPerUnit 1`, `sell_spot`); `hasEggLot: false`.
- `eggLay` includes `eggPremiumMultiplier`, `housingKind`, `housingGradeLabel`, `enablingTool`; the shell % is on `poultryBatches` (`[100]`).
- Forged price `INVALID_SALE`; forged grade ignored (`ignoredCallerArgs:['grade']`, 1,169 c).
- Processor channel: `scheduledId PROC-0-3-1`, `pickupDay 17`, `channel:'processor'`, revenue 2,165 c; processor standing 50 → 51.

### `probe-egg-chore.ts` — the observation-advertised chore

- `perform_species_chore {choreId:'collect_eggs'}` → `OK`, `eggLotId EGG-CHORE-H-001-0-3`, 48 eggs, grade A, `costCents 700`; `sell_product` → 1,330 c. (Contradicts the tool description "counting only, no saleable lot".)

### `probe-egg-health.ts` — seed-1 health decay context

- Food/water OK every day; health 100 → 68 by day 24; head 60 → 41; `disease` null. (Wider poultry-health issue; no `manage_litter` chore was run.)

### `probe-egg-season.ts` — 10-day and 365-day seasons (seed 1)

- 10-day range: 9 sales, 9,871 c, first sale day 2, `eggHousingPremium 1.12`, shell min/max 100.
- 365-day range (unprotected; `create_housing predatorProofed`): sales 30 / 27,052 c; head 60 → 35 (d30) → 12 (d60) → 3 (d90) → 0 (d120); bankrupt on day 358 (cash −316,674 c, NAV 6,653,141 c); 272 `INSUFFICIENT_INVENTORY` collects and 55 `CLINICAL_SICK` sale refusals; `shellMin`/`shellMax` 100.
- 60-day protected-range run (`manage_livestock action=microclimate predatorProofed:true`, fee 5,000 c): day 30 head 35 / health 46.46, day 60 head 12 / health 0, 30 sales / 27,052 c, 29 `CLINICAL_SICK` sell refusals. (Head loss persisted: the proximate driver is health decay, not fox.)

### Pasture-premium direct check

- One-off helper call: `eggHousingPremiumMultiplier` with a `pasture` housing → `paid 1.12`, `eggPremiumMultiplierFor('pasture') 1`.

## Method notes

- `createRun({seed:'1'})`; all calls through `createSession`/`invokeTool` (the public dispatcher).
- Round budget and duplicate-call caches are reset between phases for the manual loops (as in the other `agent-sales-readiness-v2` probe scripts).
- `get_observation` is the `Observation` object from `buildObservation`, not the raw state.
- No live model provider was invoked.

## Post-implementation verification (2026-12-30)

Commands were run from `/workspace/farmer-bench` against the fixed tree.

| Command | Result |
|---|---|
| `bun test tests/unit/egg-sales-readiness-v2.test.ts` | **13 pass, 0 fail** — covers F-01 through F-11 |
| `bun test tests/unit/wire-canonical-helpers.test.ts` | **10 pass, 0 fail** — deduped range premium regression |
| `bun test tests/unit/layer-eggs-consequences.test.ts` | **18 pass, 0 fail** — existing egg consequences retained |
| `bun test tests/unit/animal-fixes-high.test.ts` | **8 pass, 0 fail** |
| `bun prompt_results/agent-sales-readiness-v2/19-egg-shell-quality-farmer/probes/probe-egg-setup.ts` | `create_housing` OK; `sell_product` on a contaminated lot returns `LOT_QUARANTINED` with `enablingTool: 'dispose_contaminated_eggs'` (no `HARNESS_ERROR`) |
| `bun prompt_results/agent-sales-readiness-v2/19-egg-shell-quality-farmer/probes/probe-egg-observation.ts` | `eggLay` now includes `shellQualityPct: 100`, `grade: 'A'`, `expectedPriceCentsPerDozen: 334`, `eggWelfareMultiplier`, `eggPremiumMultiplier`, `predatorProofed` |
| `bun prompt_results/agent-sales-readiness-v2/19-egg-shell-quality-farmer/probes/probe-egg-quality-arithmetic.ts` | Range leg `eggHousingPremium: 1.12`; shell/grade sale intact 1×, B 0.63×, C 0.431×; `HOUSING_MATRIX` freerange 1.12 / confinement 1 |
| `bunx biome check tests/unit/egg-sales-readiness-v2.test.ts` | clean |
| `bun run lat -- check` | 248 pre-existing errors elsewhere in the shared tree; none in `lat.md/community-welfare.md`, `lat.md/enterprise-economics.md`, or `egg-pricing.ts` |

### Fresh runtime checks from the post-fix probes

- Egg lot now appears in `sales.saleableLots`: `cropId: 'eggs'`, `basePriceCentsPerUnit: 320`, `quoteUnit: 'dozen'`, `enablingTool: 'sell_product'`, `eggShellQualityMultiplier: 0.981`, `eggHousingPremiumMultiplier: 1.12`, `eggWelfareMultiplier: 1.053`, `netQuoteCentsPerUnit: 370`, `eggExpectedRevenueCents: 1913`, `frictionPreviewCents: 5`, `netRevenuePreviewCents: 1908`.
- `create_housing {kind:'freerange', capacityHead:100, predatorProofed:true}` → `move_herd` sets `herd.predatorProofed: true`; `eggLay.predatorProofed: true`; fox raid takes 0 head.
- `HOUSING_MATRIX` rows are read by the live tick: `freerange` `predationTakeSharePerNight 0.03` (60-head raid takes 2) vs `pasture` `0.005` (takes 1); the pair fixture feed is `60 × 0.11 × 1.08`.
- `RANGE_EGG_PREMIUM_PCT` / `RANGE_FEED_UPLIFT` no longer exist in `src/`; `grep` over `src/` and `tests/` is clean.

### Environment-limited / unrelated failures observed

- `bun test tests/unit/engine/housing.test.ts` fails at module-init in `src/farmbench/engine/livestock-depth.ts:260` (`Cannot access 'HEAT_BANDS' before initialization`), a pre-existing import cycle in the shared tree (touched by concurrent work in `livestock-sale-gate`/`livestock-ration`), not related to the egg change.
- `bun test tests/unit/entity-readiness/animals-layer-hen.test.ts` ran 22 pass / 1 pre-existing fail (LH-05 spent-hen price 154 vs 150).
- `bun test tests/unit/engine/housing-grazing.test.ts` ran 12 pass / 1 pre-existing fail on combined pair NAV (`scoring.ts` was modified concurrently by another task).

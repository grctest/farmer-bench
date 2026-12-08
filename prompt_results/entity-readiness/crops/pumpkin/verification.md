# Pumpkin verification

## Method

Source-first audit. I read the audit prompt in full, then the non-test `lat.md/**` design docs relevant to crops, crop operations, land/water, weather, nutrients, scheduler, machinery/labour, marketing, events/markets, finance, tool catalog/domains/plumbing, invariants and state model, plus `README.md`/`CHANGELOG.md` where relevant. I then re-derived each claim from the current `src/farmbench/**` tree with direct reads and `grep`/`glob`, never from cached `lat.md/.cache` entries. `lat` CLI / semantic search was unavailable in this environment, so `lat locate`/`lat search` were not used.

I did not modify source, tests, catalogs, config or `lat.md`. I wrote only inside `prompt_results/entity-readiness/crops/pumpkin/`.

## Sources read (direct)

- `src/farmbench/catalog/crops.ts`, `catalog/schemas.ts`, `catalog/seed-populations.ts`, `catalog/loader.ts`, `catalog/data/crops/pumpkin.json`, `catalog/data/grain-handling.json`, `catalog/data/markets/markets.json`
- `src/farmbench/engine/timing-curves.ts`, `phenology.ts`, `yield.ts`, `crop-nutrients.ts`, `nutrient-demand.ts`, `crop-quality.ts`, `crop-completion.ts`, `crop-completion-harvest.ts`, `harvest.ts`, `harvest-moisture.ts`, `harvest-logistics.ts`, `market-sale-paths.ts`, `markets.ts`, `grade-discounts.ts`, `elevator.ts`, `drying.ts`, `storage-logistics.ts`, `agronomy.ts`, `bees.ts`, `pests.ts`, `soil.ts`, `soil-grading.ts`, `scheduler/capacity.ts`, `tick.ts`, `observe.ts`, `observe-views.ts`, `observe-views-slices.ts`, `ledger.ts`, `scoring.ts`, `state/invariants.ts`
- `src/farmbench/tools/registry/observability.ts`, `registry/storage.ts`, `registry/harvest-logistics.ts`, `registry-work-order-harvest.ts`, `registry-work-order-planting.ts`, `work-order-planning.ts`, `registry/market-channels.ts`, `registry/markets-tool-sell-spot.ts`, `registry/logistics.ts`, `registry/infrastructure.ts`
- `tests/unit/entity-readiness/crops-pumpkin.test.ts` and `crops-dry-bean.test.ts` were read only as committed artifacts (never run).

## Evidence classes used

- **source-verified** — read directly in the current source tree.
- **committed-artifact** — a checked-in test or catalog reference that may be dated; never treated as proof of today's runtime.
- **historical** — catalog provenance or prior reference economics marked low confidence.
- **runtime-probed** — none.

## Unverified claims

- Every "Executed" gate: dispatcher routing to a handler was read in source but not exercised.
- Terminal-state reachability for a 365-day pumpkin run.
- Whether the committed pumpkin acceptance tests currently pass (they were not run).
- Actual randomness-dependent outcomes (weather, hail, market moves, pollination) for any seed.

## Probes not performed

- No `bun test`, no full check chain, no live model provider, no fixed-seed public-dispatcher probe (no operator authorisation).
- No runtime probe of harvest, storage, sale or Night ticks.
- Therefore no claim of runtime success appears in this audit; all functional claims are source-derived.

## Prior items checked (per prompt "Current implementation notes")

- **Advisory-only legacy stress helper:** `waterStressKyDiagnostics` exists (`agronomy.ts:189-200`) and is consumed by observation/view/tool paths. However, for pumpkin its output is `ky: 0, kyStageFallback: true` because pumpkin has no `WATER_STRESS_KY` entry, so "water stress reaches published diagnostics" is true only as a fallback readout. Recorded as PK-03, not a re-report of the resolved generic finding.
- **Caller-controlled sale pricing:** verified that `settledLotPriceCents` is the shared outlet authority and `sell_spot` rejects price-like args (`CALLER_PRICING_IGNORED`). Not re-reported.
- **`MULCH_BONUS_CROPS` and grain profile resolution:** no regression found in the pumpkin path; the produce profile resolves correctly (`produceHoldingProfileForCrop`).
- **Pollination sensitivity reaching harvest value:** verified (`bees.ts:627` → `canonicalPollinationFactor` → `crop-completion-harvest.ts:1198-1217`, `:1264`). Not re-reported.

## Uncertainty log

- Line numbers are from the current tree and can drift with later edits; symbols are the stable citation.
- The economic effect of PK-01 depends on the intended design (fallback vs strict gate); the two source authorities disagree, and I recorded both rather than guessing intent.
- `MAX_DRYING_AIR_TEMP_C` and other drying facts are recorded under the dry-bean audit, not here, because they do not govern pumpkin produce handling.

## Enhancement pass

Re-verified against the current tree (source-only; no runtime probe):

- `PK-01`: read `engine/timing-curves.ts:1040-1140`, `engine/market-sale-paths.ts:90-140`, `:500-620`, and `tools/registry/observability.ts:790-816`, `:1910-1939`; the strict-set refusal and the "not a hard gate" guidance both persist.
- `PK-02`: read `tools/registry/storage.ts:2500-2744`; `hold_produce` still has no cooler prerequisite or catalog-band flag, while `configure_root_store` has both.
- `PK-03`: read `engine/yield.ts:180-300`; pumpkin is still absent from `WATER_STRESS_KY` and `waterStressCropIdFor`.
- `PK-04`: read `tools/registry/observability.ts:1020-1179` and `tools/registry/w3-read-tools.ts:100-215`; a `predictedHarvestMoisture` row now exists for every field, but produce resolves to the catalog fruit-water band with basis "no field drydown" - the original "no projection" scope is corrected, not confirmed.
- `PK-05`: read `engine/pests.ts:1245-1292`; no pumpkin spray window.
- `PK-06`: grep `handHarvestHandling`; only the two type/branch sites remain, no caller.
- `PK-07`: read `engine/timing-curves.ts:30-160`; the pumpkin gate is 12 C.
- `PK-08`: read `catalog/data/markets/markets.json:15-42` and `tools/registry/logistics.ts:940-973`; the elevator channel lists pumpkin and `haul_load` refuses non-bushel lots.
- New: traced `engine/crop-zone-commit.ts:220-580` and `engine/crop-zones.ts:466-573`, `:985-1164`; non-flower zones default to bushels and harvest without the produce overlay (`NEW-01`).

Queries used: grep for `CROP_SPRAY_WINDOWS`, `handHarvestHandling`, `predictedHarvestMoistureFor`, `WATER_STRESS_KY`, `CONTRACT_SALE_STRICT_CROPS`; reads of the files above.

Evidence classes in this pass: source-verified for every disposition; committed-artifact for catalog rows; runtime-probed: none. Not re-verified: any runtime outcome (holding loss, frost injury, sale cash) - runtime not re-probed.

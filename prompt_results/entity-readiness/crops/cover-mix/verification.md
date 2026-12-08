# Cover-mix verification

## Method

Source-first audit of the current `src/farmbench` tree. The `lat` CLI is not installed, so `lat.md/*.md` was read directly as design intent and the TypeScript source was read via `glob`/`grep`/`read` as ground truth. No `bun test`, no full check chain, no live model provider and no dispatcher probe were run.

## Sources read

- `src/farmbench/catalog/data/crops/cover_mix.json`
- `src/farmbench/catalog/data/grain-handling.json` (cover_mix `cover_crop` profile), `src/farmbench/catalog/data/products/feed.json` (`hay`), `src/farmbench/catalog/data/markets/markets.json` (`cover_mix_service`)
- `src/farmbench/catalog/crops.ts`, `schemas.ts`, `seed-populations.ts`
- `src/farmbench/engine/phenology.ts`, `forage.ts`, `forage-constants.ts`, `intercropping.ts`, `crop-operations.ts`, `crop-quality.ts`, `soil.ts`, `crop-nutrients.ts`, `nutrient-demand.ts`, `agronomy.ts`, `crop-completion.ts`, `timing-curves.ts`, `harvest.ts`, `harvest-moisture.ts`, `drying.ts`, `storage-logistics.ts`, `market-sale-paths.ts`, `grade-discounts.ts`, `elevator.ts`, `yield.ts`, `field-history.ts`
- `src/farmbench/tools/registry/intercropping.ts`, `observability.ts`, `markets.ts`, `field-work.ts`, `registry-work-order-planting.ts`, `registry-work-order-forage.ts`, `registry-work-order-harvest.ts`
- `lat.md/crops.md`, `lat.md/crop-operations.md`, `lat.md/nutrient-herd-detail.md`, `lat.md/tool-domains.md`

## Evidence classes used

- **source-verified** — read in the current tree.
- **committed-artifact** — none relied on as proof of current behaviour.
- **runtime-probed** — none.
- **historical** — the prompt's "Current implementation notes" and prior finding IDs (CM-01, CM-03) treated as leads, not status.

## Unverified claims / uncertainty

- Whether the cover-mix hay path was intentionally left open (the source comments call the bands provisional, suggesting not).
- The exact net economic effect of the N/quality/weed carry on the following crop.
- Field-history pruning rules that would make CM-03 exploitable.
- Replant rebinding of seed/machine.

## Probes not performed

- No fixed-seed 365-day run.
- No dispatcher/`invokeTool` probe.
- No `bun test`.

## Prior items checked

- **CM-01** (grazing domain-gated behind livestock): re-confirmed in source at `registry/intercropping.ts:53`. Still open, Medium.
- **CM-03** (field-year service-credit watermark): re-confirmed. The watermark `serviceCreditPostedYearIndex` is written but the guard uses the field-history row. Still open, Medium.
- Prompt "resolved" claims re-checked: the 5,000¢/ac credit has a live cash/other_income posting and a one-per-field-year guard on the cropStand path; `harvestToInventory` refuses cover_crop; the 38 lb/ac N credit and quality/weed effects are live. These are consistent with current source. The new CM-HAY-H1 and CM-SEAM-H1 are distinct from those resolved items (they are about the forage path and the intercrop termination path, not the cropStand termination path).

## Enhancement pass

Re-verification against the current tree on 2026-12-08. No runtime probe was authorised or performed.

- **What was re-verified:** CM-HAY-H1 (`FORAGE_CROPS.cover_mix` at `forage.ts:95-102`; hay inventory row at `:1047-1146`; `sell_forage` at `markets.ts:631-734` with no provenance check), CM-SEAM-H1 (`intercropping.ts:81`, `:453-466`; service credit only in `crop-operations.ts:1461-1509`), CM-BIOMASS-M1 (`intercropping.ts:190-200`), CM-CREDIT-M2 (guard at `crop-operations.ts:1432`/`:1468`; watermark display-only at `observability.ts:1117-1121`), CM-GATE-L1 (`timing-curves.ts:142-149`), CM-01 (`tools/registry/intercropping.ts:53`).
- **What could not be re-verified:** the net economic effect on the following crop; whether the hay path is intentional; field-history pruning that would make CM-03 exploitable. All need a runtime or fixed-seed probe, which was not authorised.
- **Queries used:** `grep FORAGE_CROPS|INTERCROP_PROFILES`, `grep serviceCreditPostedYearIndex`, `grep sell_forage`, `grep coverCreditAlreadyPosted`, and direct reads of `forage.ts:75-119`, `:1030-1151`, `:1200-1239`, `intercropping.ts:40-99`, `:150-229`, `:425-494`, `crop-operations.ts:1450-1509`, `timing-curves.ts:130-159`, `tools/registry/intercropping.ts:30-99`.
- **Evidence classes:** source-verified for every disposition; committed-artifact where catalog JSON was read; none runtime-probed.

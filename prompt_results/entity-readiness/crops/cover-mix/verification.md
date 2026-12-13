# Cover-mix verification

## Method

Source-first audit of the current `src/farmbench` tree. `lat.md/*.md` was read directly as design intent and the TypeScript source was read via glob/grep/read as ground truth. No `bun test`, no full check chain, no live model provider and no dispatcher probe were run (unattended batch rules).

## Persona record

- **Seed / ruleset / opening scenario / horizon:** none executed. The intended persona is a 365-day `standard` run on seed 1 starting from the home-place lease, growing `cover_mix` on 40 ac, interseeding rye 70 / crimson clover 16 / oilseed radish 7 lb/ac, terminating in spring and carrying the credit into corn. Recorded as a plan only; no fixed-seed evidence exists in this audit.
- **Runtime:** `not re-probed` for every claim.

## Sources read

- `src/farmbench/catalog/data/crops/cover_mix.json`; `catalog/schemas.ts`, `catalog/crops.ts`, `catalog/seed-populations.ts`
- `src/farmbench/catalog/data/grain-handling.json`, `products/seed.json`, `products/feed.json`, `markets/markets.json`
- `src/farmbench/engine/phenology.ts`, `agronomy.ts`, `crop-operations.ts`, `crop-completion.ts`, `crop-completion-harvest.ts`, `crop-zone-commit.ts`, `crop-zones.ts`, `intercropping.ts`, `forage.ts`, `soil.ts`, `soil-grading.ts`, `crop-quality.ts`, `crop-nutrients.ts`, `nutrient-demand.ts`, `field-history.ts`, `timing-curves.ts`, `harvest.ts`, `markets.ts`, `market-sale-paths.ts`, `ledger.ts`, `scoring.ts`, `scheduler/index.ts`, `crop-kill-gates.ts`, `water-rights.ts`
- `src/farmbench/tools/registry/intercropping.ts`, `observability.ts`, `markets.ts`, `registry-work-orders.ts`, `registry-work-order-planting.ts`, `registry-work-order-harvest.ts`, `registry-work-order-forage.ts`
- `lat.md/crops.md`, `lat.md/crop-operations.md`, `lat.md/nutrient-herd-detail.md`, `lat.md/tool-domains.md`, `lat.md/marketing-channels.md`

## Evidence classes

- **source-verified** — read in the current tree (file:symbol cited).
- **committed-artifact** — catalog JSON / lat.md intent (dated evidence).
- **historical** — prior prompt notes and prior finding IDs (CM-01, CM-03), used only as leads.
- **runtime-probed** — none.

## Prior items checked

- Prior **CM-01** (grazing domain-gated behind livestock): re-confirmed in source (`registry/intercropping.ts:53`). Still open, now numbered CM-07.
- Prior **CM-03** (field-year service-credit watermark): re-confirmed; the watermark is display-only and the guard is the history row. Still open, now CM-06.
- Prompt "resolved" claims re-checked: the 5,000¢ service credit has a live cash/other_income posting with one-per-field-year guard on the unzoned cropStand path; `harvestToInventory` refuses cover_crop; the 38 lb/ac N credit and the rotation +2% / weed −0.05 carry are live. All consistent with current source. The new CM-01/CM-02/CM-03/CM-04 are distinct (forage outlet, intercrop termination, biomass independence, zoned path).

## Unverified claims / uncertainty

- Net economic effect of the N/quality/weed carry on the following crop (needs a fixed-seed run).
- Whether the hay path is intentional (source comments call its bands provisional, suggesting not).
- Whether `zone.plantingYear` is always the year of the stand's origin on zoned fields (read from `terminateZoneCover`).

## Probes not performed

- No fixed-seed 365-day run, no `invokeTool` probe, no `bun test`, no `lat check` of this folder.

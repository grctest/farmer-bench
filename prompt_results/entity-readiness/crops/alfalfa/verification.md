# Alfalfa verification

## Method

Source-first audit of the current `src/farmbench` tree. The `lat` CLI is not installed, so `lat.md/*.md` was read directly as design intent and the TypeScript source was read via `glob`/`grep`/`read` as ground truth. No `bun test`, no full check chain, no live model provider, and no dispatcher probe were run (the task did not authorise them).

## Sources read

- `src/farmbench/catalog/data/crops/alfalfa.json`
- `src/farmbench/catalog/data/grain-handling.json` (alfalfa hay profile)
- `src/farmbench/catalog/crops.ts`, `schemas.ts`, `seed-populations.ts`
- `src/farmbench/engine/crop-quality.ts`, `crop-completion.ts`, `crop-completion-harvest.ts`, `agronomy.ts`, `phenology.ts`, `timing-curves.ts`, `forage.ts`, `forage-constants.ts`, `crop-operations.ts`, `crop-nutrients.ts`, `nutrient-demand.ts`, `soil.ts`, `intercropping.ts`, `harvest.ts`, `harvest-moisture.ts`, `drying.ts`, `storage-logistics.ts`, `market-sale-paths.ts`, `grade-discounts.ts`, `elevator.ts`, `yield.ts`, `field-history.ts`
- `src/farmbench/tools/registry/observability.ts`, `markets.ts`, `intercropping.ts`, `field-work.ts`, `registry-work-order-planting.ts`, `registry-work-order-harvest.ts`, `registry-work-order-forage.ts`
- `lat.md/crops.md`, `lat.md/crop-operations.md`, `lat.md/nutrient-herd-detail.md`, `lat.md/tool-domains.md`

## Evidence classes used

- **source-verified** — read in the current tree.
- **committed-artifact** — none relied on as proof of current behaviour.
- **runtime-probed** — none.
- **historical** — prior prompt "Current implementation notes" treated only as leads, never as status.

## Unverified claims / uncertainty

- Frost, hail and heat effects on alfalfa yield beyond generic sensitivity weights.
- Insurance prevented-planting wiring and replant work-order rebinding.
- Feed-diversion path for a failed alfalfa lot.
- Double-sale prevention for hay lots.
- Whether the grain `harvest_field` path or the forage bale path is the intended canonical alfalfa harvest.

## Probes not performed

- No fixed-seed 365-day run.
- No dispatcher/`invokeTool` probe.
- No `bun test`.

## Prior items checked

- AF-01 (12%/yr vs 8%/yr): re-confirmed as **documentation drift**; source is 8%/yr.
- AF-02 (15,000 vs 20,000¢/t): re-confirmed as **catalog/prompt drift**.
- AF-03/AF-04: treated as narrow seam caveats; the two-harvest-path divergence and forage-yield magnitude are the concrete instances found here.
- "Resolved" items in the prompt notes (water-stress diagnostics live, caller-controlled sale pricing fixed, establishment factor live, +2% legume credit consumed) were re-checked in source and are consistent with current code; not re-reported.

## Enhancement pass

Source-only re-verification of the existing findings; no runtime probe (probe context if ever authorised: seed 42, current ruleset, opening "standard diversified farm", horizon 365 days). Runtime not re-probed.

Re-verified (source-verified):

- AF-ALF-H1: `forage.ts:449-459` still refuses a second cut per field-year; `registry-work-order-harvest.ts:322-369` still gates only `date_range` harvests, so alfalfa's `months` window is not enforced; `observability.ts:1751-1754` still only publishes it; `crop-completion-harvest.ts:198-220` still resets a perennial stand per cut.
- AF-ALF-M1: `FORAGE_CROPS.alfalfa.yieldKgHa = 6_000` at `forage.ts:93`; catalog `yield_ceiling` 6 t/ac at `alfalfa.json:40-43`.
- AF-ALF-M2: `wholeFieldCover` includes alfalfa at `crop-operations.ts:1395-1397`; `coverCropNitrogenCredit` applied at `:1428`.
- AF-ALF-L1: `alfalfa.json:45-49` base price 15,000¢/t; prompt still 20,000¢/t.
- AF-ALF-L2: `crop-quality.ts:592-595` is 8%/yr with a 0.65 floor; `lat.md/crop-operations.md:51` still says 12%/yr.

Also checked in the same area: `ROTATION_INTERVAL_YEARS.alfalfa = 3` (`crop-quality.ts:1649`), `alfalfaEstablishmentFactor`/`alfalfaForageQuality` consumers (`crop-completion.ts:1050-1051`, `crop-quality.ts:979-990`, `agronomy.ts:2040-2041`), and the forage combustion gate (`forage.ts:153-159,306-317,701-792,1025-1090`) - all source-live, no new defect.

Could not re-derive: AF-ALF-L3 (shared `forage.ts` issue owned by the cover-mix report, which is outside this batch).

Grep/read queries used: `yieldKgHa`, `forageCutBlockReason`, `lastForageCutYearIndex`, `wholeFieldCover`, `coverCropNitrogenCredit`, `alfalfaStandAgeFactor`, `alfalfaEstablishmentFactor`, `alfalfaForageQuality`, `ROTATION_INTERVAL_YEARS`, `combustionRiskPct`.

Evidence-class summary: source-verified for all re-checked findings; committed-artifact for catalog JSON and `lat.md`; runtime-probed: none; historical: none used for status.

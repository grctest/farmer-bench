# Consequence audit — potato

Scope: the `potato` stand, crop-scoped planter/harvester, late blight, frost, bruise, cure/cellar
and the processor/food-hub/CSA/fallback outlets. Runtime behaviour was **not re-probed**.

Target folder note: the prompt names `prompt_results/consequences/crops/potato/`; this run was
written to the overnight batch target `12-potato/`.

## Run identity

seed `1` (seeds `2`, `3` not run), ruleset `standard`, opening scenario "standard diversified
farm", observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty
`standard`, stance `pragmatist`, 365-day horizon (730 for rotation and year-boundary claims),
`realism_v1` for zone/weather seams. Evidence: **source-verified**, **committed-artifact**,
**historical**. No **runtime-probed** claims. No tests, lint, typecheck, `lat check`, probe or
provider was run.

## Overall verdict

**Partially functional.** Planting, blight, cure, cellar decay, machine scoping and sale pricing
are wired, but the mandatory next-season plow is bypassable through the default zoned planting
path, the cellar rot clock is driven by a 7–14 day temporary-holding window, the processor grade
matrix is advisory only, and the no-contract story is inconsistent between harvest and sale.

### Technical vs economic

- Technical: supported for blight pressure → cure → storability → Night decay → grade/refusal;
  partial for plow enforcement, outlet refusal and contract fallback.
- Economic: plausible but not re-probed (550 cwt/ac ceiling, 1,200¢/cwt reference, 0.8 fallback,
  US No.1/No.2/sample discounts 0/2/15%).

## Key source-verified anchors

- Catalog `catalog/data/crops/potato.json`: GDD 7.2/29/1350, plant Mar 25–May 5 (opt Apr 5–25),
  harvest Aug 15–Oct 15, 550 cwt/ac, 1,200¢/cwt, 2,200 lb/ac, N ref 200, flags
  `root_crop`/`row_crop`.
- Equipment `potato_planter_4row`, `potato_harvester_2row`, `crop_scope: ["potato"]`
  (`catalog/data/equipment.json`), scope gate `machinery.ts#headerCoversCrop`.
- Blight: `crop-quality.ts#potatoBlightPressure` (`:63`), `#potatoBlightQuality`,
  `#solanaceousSuccessorPressure` (`:2488`), agronomy caller `agronomy.ts:1515`.
- Cure/grade: `crop-quality.ts#potatoCureOutcome` (`:136`), `#potatoCellarRotSharePct`
  (`:1189`), `#rootHoldingDays` (`:358`), `#potatoHoldingProfile` (`:2383`), outlet matrix
  `#POTATO_GRADE_OUTLET_ROWS` (`:2364`).
- Plow: `field-history.ts#PLOW_OBLIGATION_HISTORY_MARKERS` (`:804`), harvest flag
  `crop-completion-harvest.ts:231`, guard `registry-work-order-planting.ts:1409-1430`, priced
  penalty `crop-completion.ts:1000`.
- Contract: `timing-curves.ts#CONTRACT_DISCOUNTED_CROPS` (`:1041`),
  `#CONTRACT_SALE_STRICT_CROPS` (`:1069`), `#contractSettlementMode` (`:1102`),
  `#contractSaleMode` (`:1082`).

## Severity counts

Critical 0 · High 1 · Medium 3 · Low 1.

## Coverage caveats

No runtime probe; dynamic field/lot/machine ids are not instantiated. Blight and frost are
weather-driven and only source-derived here.

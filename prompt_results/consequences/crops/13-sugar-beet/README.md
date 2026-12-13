# Consequence audit — sugar beet

Scope: the `sugar_beet` stand, the `beet_defoliator_lifter` machine scope, sugar/tare grade,
clamp holding and protection, coop/fallback settlement and the next-season plow. Runtime
behaviour was **not re-probed**.

Target folder note: the prompt names `prompt_results/consequences/crops/sugar-beet/`; this run was
written to the overnight batch target `13-sugar-beet/`.

## Run identity

seed `1` (seeds `2`, `3` not run), ruleset `standard`, opening scenario "standard diversified
farm", observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty
`standard`, stance `pragmatist`, 365-day horizon (730 for rotation/year-boundary), `realism_v1`
for zone/frost seams. Evidence: **source-verified**, **committed-artifact**, **historical**. No
**runtime-probed** claims. No tests, lint, typecheck, `lat check`, probe or provider was run.

## Overall verdict

**Partially functional.** Sugar/tare grading, clamp decay, value-factor pricing and the
frost-protection action are wired, but the mandatory next-season plow can be bypassed, root
storage grants `protected` clamp status for free, the >1 value factor can never raise cash, and
defoliation timing has no work-order gate or grade effect.

### Technical vs economic

- Technical: supported for `sugarBeetQuality` → grade/value factor → clamp decay → settlement;
  partial for plow enforcement, clamp regime provenance, defoliation and the >1 factor.
- Economic: plausible, not re-probed (35 t/ac, 4,800¢/t cooperative reference, 0.8 spot fallback,
  value factor 0.75–1.2).

## Key source-verified anchors

- Catalog `catalog/data/crops/sugar_beet.json`: GDD 4.4/30/1550, plant Mar 25–Apr 30
  (opt Apr 1–20), harvest Sep 20–Nov 15, 35 t/ac, 4,800¢/t `cooperative_contract`, 55,000 seeds/ac,
  0.65 stand, flag `root_crop`.
- Machine `beet_defoliator_lifter` (`catalog/data/equipment.json`), scope `hierarchy` at
  `tools/registry/machinery.ts:127`; lifter test `crop-completion-harvest.ts:1145-1148`.
- Quality: `crop-quality.ts#SUGAR_BEET_QUALITY_BANDS` (`:254-260`), `#sugarBeetQuality` (`:320`),
  `#sugarBeetGradeForMeasuredQuality` (`:276`),
  `#sugarBeetValueFactorForMeasuredQuality` (`:297`), `#sugarBeetStorability` (`:544`),
  `#advanceStoredCropQuality` (`:1218`, sugar/tare branch `:1540-1573`).
- Clamp: `tools/registry/storage.ts#store_root_crop` (`:2790`), `#protectClampPaid` (`:283`),
  `PROTECT_CLAMP_COST_CENTS = 1_200` (`:274`).
- Plow: `field-history.ts#PLOW_OBLIGATION_HISTORY_MARKERS` (`sugar_beet_plow_due`, `:804`),
  `registry-work-order-planting.ts:1409-1430` (whole-field guard only),
  `crop-completion.ts:1000` (0.85 priced penalty).
- Contract: `timing-curves.ts#CONTRACT_DISCOUNTED_CROPS` (`:1041-1063`),
  `#CONTRACT_SALE_STRICT_CROPS` (`:1069-1072`), `#contractSettlementMode` (`:1102`).
- Settlement: `market-sale-paths.ts#settledLotPriceCents` (`:474`, value cap `:674-701`),
  `elevator.ts#buildSettlementTicket`.

## Severity counts

Critical 0 · High 1 · Medium 3.

## Coverage caveats

No runtime probe; dynamic field/lot/machine ids are not instantiated. Frost and clamp outcomes are
source-derived only.

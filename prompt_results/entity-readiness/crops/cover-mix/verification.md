# Verification — `cover_mix` (re-run)

## What was read

- `prompts/plan-prompt/crops-15-cover-mix.md` in full.
- All focus `lat.md/*.md` docs named in section 1: `crops.md`,
  `crop-operations.md`, `land-water.md`, `weather.md`,
  `nutrient-herd-detail.md`, `scheduler.md`, `machinery-labor.md`,
  `marketing-channels.md`, `events-markets.md`, `finance.md`,
  `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, `tools.md`; plus root
  `README.md` and `CHANGELOG.md`. `lat.md/tests/**` and `lat.md/.cache/**` were
  excluded. `plans/` and `deferred/` were not used to establish status.
- Current source, source-first: `catalog/data/crops/cover_mix.json`,
  `catalog/data/grain-handling.json`, `catalog/crops.ts`, `catalog/schemas.ts`,
  `catalog/seed-populations.ts`, `catalog/grain-handling.ts`,
  `engine/intercropping.ts`, `engine/soil.ts`, `engine/crop-operations.ts`,
  `engine/crop-completion.ts`, `engine/crop-completion-harvest.ts`,
  `engine/crop-zones.ts`, `engine/crop-quality.ts`, `engine/crop-nutrients.ts`,
  `engine/nutrient-demand.ts`, `engine/phenology.ts`, `engine/timing-curves.ts`,
  `engine/harvest.ts`, `engine/forage.ts`, `engine/market-sale-paths.ts`,
  `engine/elevator.ts`, `engine/markets.ts`, `engine/scoring.ts`,
  `engine/ledger.ts`, `engine/tick.ts`, `engine/observe.ts`,
  `engine/observe-alerts.ts`, `engine/observe-views.ts`, `engine/agronomy.ts`,
  `engine/weather.ts`, `engine/scheduler/index.ts`,
  `engine/state/invariants.ts`, `engine/finance/transfers-night.ts`,
  `tools/registry.ts`, `tools/registry-types.ts`,
  `tools/registry/intercropping.ts`, `tools/registry/observability.ts`,
  `tools/registry/field-work.ts`, `tools/registry/markets.ts`,
  `tools/registry-work-orders.ts`, `tools/registry-work-order-planting.ts`,
  `tools/registry-work-order-harvest.ts`, `tools/registry-work-order-forage.ts`.
- Prior report files in this folder were read **only as historical leads**.

## Configuration / persona record

Seed `1` (declared, fixed), ruleset `realism_v1`, canonical `standard` opening,
365-day horizon. No live provider, no LLM API, no dispatcher probe, no test or
check-chain command. Seed `1` profitability is not assumed and no generic
reference profitability is used to claim entity economics.

## Not done (explicit)

- No fixed-seed public-dispatcher probe (no operator authorization).
  **Runtime behavior was not re-probed**; all findings are static, source-derived.
- No `bun test`, check chain, CI, or live model call (operator prohibition).
- No source, test, catalog, config or `lat.md/` modification.

## Resolved since prior audit (source-checked, not re-reported as open)

| Item | Current source status |
|---|---|
| Advisory-only legacy water-stress helper | Resolved. `src/farmbench/engine/agronomy.ts#waterStressKyDiagnostics` is called from `src/farmbench/engine/observe-alerts.ts`, `observe-views.ts` and `src/farmbench/tools/registry/observability.ts`; its counterfactual helper is consumed by `etWaterQualityFactor`. |
| Caller-controlled sale pricing | Resolved on the grain sale path: `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` derives price from engine state and refuses null base price. **CM-01 is a new, separate outlet**, not a reopening of this fix. |
| Work orders bind or queue before seed consumption | Listed as resolved in the prompt's implementation notes; not independently re-derived in this audit (no runtime probe). |
| `MULCH_BONUS_CROPS` / grain-handling profile | Source-verified in `src/farmbench/engine/timing-curves.ts` (line 1141, consumed at line 1202) and `catalog/data/grain-handling.json` cover_mix profile (`cover_crop`, all moisture fields null). |
| 5,000¢/ac service credit live + one posting per field-year | Source-verified for whole-field `cover_mix` termination (`crop-operations.ts#applyCoverTermination`) and scoring (`scoring.ts#soilServiceCreditCents`). New CM-02/CM-09 gaps are on other termination paths, not a claim that the core producer is dead. |
| No saleable grain lot minted for cover crops | Source-verified: `src/farmbench/engine/harvest.ts#harvestToInventory` throws `UNSELLABLE_CROP` for `cover_crop`/null price; `harvest_field` refuses cover_mix with `UNPRICED_CROP`. CM-01 is a forage-lot bypass of this guard. |
| 38 lb/ac N credit + quality/weed effects live | Source-verified in `crop-operations.ts`, `crop-quality.ts`, `crop-zones.ts`; CM-04 concerns biomass attribution, not absence of the effects. |
| `prompts` note: `advanceStandDayWithClimate` test-only, `advanceCropStandTick` live; new weather/phenology exports | Source-verified: both symbols and the `cropCoefficient`/`CROP_COEFFICIENT_STAGE_BANDS`/`stageForStandGdd`/`solarGddModifier`/`VERNALIZATION_REQUIRED_CHILLING_HOURS` exports exist and the live callers are present. |

## Evidence-class summary of material claims

| Claim class | Examples |
|---|---|
| source-verified | catalog identity/credits/seed rows; service-credit posting and dedupe; N/rotation effects; all 10 findings; tool registrations and guards |
| committed-artifact | CHANGELOG claims about reference-year artifacts and lens baselines (dated, not proof of current behavior) |
| historical | Prior audit's stage verdicts and CM-01/CM-03 leads in this folder |
| runtime-probed | none |

## Result

Overall **Partially functional**; technical support partial, economic viability not
established. Findings: 1 Critical, 1 High, 4 Medium, 4 Low (10 total). The
advertised interseed termination path omits the service/weed effects (CM-02), the
interseeded field lacks the termination observation (CM-03), and a forage outlet
mints cash from an unsellable crop (CM-01).

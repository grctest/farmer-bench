# Findings and fixes — `fertilizer-n`

Scope: the single input `fertilizer-n` and the state it changes. All current
findings are **source-verified**. Prior-report rows are **historical** unless
re-derived below. Severity: Critical (core-loop blocker / state corruption /
harness crash / money mint), High (advertised capability dead, materially
misleading, economically exploitable, major compliance gap), Medium (partial
mechanic, hidden state, material agent friction), Low (localized schema/doc/
helper drift).

| ID | Severity | Finding | Exact fix (file/symbol) | Positive / negative regression |
|---|---|---|---|---|
| F-N-1 | **High** | Caller-supplied `springPrecipMm`, `inhibitorUsed` and `nitrogenForm` set the persisted nitrogen retention factor with no state-derived weather and no paid inhibitor. `createFertilizerWorkOrder` forwards caller timing flags to `fallNitrogenOrderCheck` (registry-work-orders.ts:1792-1806); `wetSpringRetention` grants +0.10 for `inhibitorUsed` and penalises rain only when the caller supplies it (nutrient-timing.ts:35-53); the factor is persisted into `effectData.nitrogenRetentionFactor` (:1831-1833) and consumed as `persistedRetentionFactor` at completion (crop-operations.ts:568, :515-521). Delivered N swings ~0.625→1.0 with free flags — economically exploitable. | In `src/farmbench/tools/registry-work-orders.ts#createFertilizerWorkOrder` stop passing caller `springPrecipMm`/`inhibitorUsed` to `fallNitrogenOrderCheck`; derive spring rain from field weather history via `src/farmbench/engine/nutrient-timing.ts#precipMmBeforeDay` / `#wetSpringRetentionFromHistory` (currently dead, :65-99), and gate `inhibitorUsed` on a persisted paid-inhibitor marker. Echo caller `springPrecipMm`, `inhibitorUsed`, `nitrogenForm` in `ignoredArgs`. | Positive: two orders identical in seed/day/rate but different caller flags produce identical delivered N; a recorded inhibitor purchase raises retention by exactly 0.10. Negative: `inhibitorUsed:true` with no marker equals the default; `springPrecipMm:0` cannot exceed the state-derived wet-spring retention. |
| F-N-2 | **Medium** | The `fertilise_field` description (field-work.ts:594) advertises `growth_stage_at_application (e.g. V6, R1)`, but the handler reads only `growthStageAtApplication`, `growth_stage`, `growthStage` (registry-work-orders.ts:1492-1495) and `isSplitNStage` accepts only `pre_plant|side_dress|top_dress` (nutrient-timing.ts:220-226); the schema declares `growth_stage`/`growthStage` but not `growth_stage_at_application`. An agent following the description gets a `VALIDATION_ERROR` and cannot discover the split-N best use. | Change the description at `src/farmbench/tools/registry/field-work.ts#fertilise_field` to name `growth_stage` and enumerate `pre_plant|side_dress|top_dress`. Optionally add `growth_stage_at_application` to `src/farmbench/tools/registry-types.ts#TOOL_ARG_ALIASES` and to the handler read list at `src/farmbench/tools/registry-work-orders.ts#createFertilizerWorkOrder` (:1492-1495). | Positive: `growth_stage:'side_dress'` books and records the split stage, yielding efficacy 1.0 on a genuine second stage. Negative: `growth_stage:'V6'` returns `VALIDATION_ERROR` naming the three allowed values. |
| F-N-3 | **Medium** | The documented unincorporated-urea penalty "drops to 0.55 once 15 mm of rain has fallen" is unreachable in the live settlement: `nitrogenRetentionEfficacyForOrder` hardcodes `rainMmBeforeIncorporation: 0` (crop-operations.ts:509-513), so only the 0.8 surface-application factor fires; `ureaIncorporationEfficacyFromHistory` (nutrient-timing.ts:106-126) has no callers. Best-use and worst-use outcomes are closer together than published. | In `src/farmbench/engine/crop-operations.ts#nitrogenRetentionEfficacyForOrder` (:507-514) call `ureaIncorporationEfficacyFromHistory` with the field's persisted precipitation history and application day instead of literal `0`, or persist the rain-derived efficacy at booking in `createFertilizerWorkOrder` alongside the fall-N factor. | Positive: on a seeded day with ≥15 mm prior rain, unincorporated urea retention equals 0.55 × split efficacy. Negative: incorporated urea and a zero-rain day keep 1.0 / 0.8 respectively. |
| F-N-4 | **Medium** | `fertilise_field` has no `TOOL_ARG_KEYS_BY_NAME` entry, so `fallbackArgKeysFor` merges `COMMON_TOOL_ARG_KEYS` (~200 generic keys) into its provider schema; `handlerArgSurfaceFor` uses the same set, so `unsupportedToolArgs` never rejects them and `ignoredArgPolicyReport` marks them unclassified — silent ignores. Conversely the real handler keys `incorporation_planned`, `uniformity_pct`, `spreader_id`, `spill_kg`, `worn_spreader`, `calibration_days_ago`, `mixing_pad_contained`, `near_wellhead` are not declared, so following the description to set incorporation/uniformity is rejected. | Add a `fertilise_field` entry to `TOOL_ARG_KEYS_BY_NAME` in `src/farmbench/tools/input-schema-fallbacks.ts` enumerating the handler surface and aliases (`field_id|fieldId`, `product_id|productId`, `rate_lb_ac|rateLbPerAc|rateLbPerAcre`, `acres`, `growth_stage|growthStage`, `incorporation_planned|incorporationPlanned`, `spreader_id|spreaderId`, `uniformity_pct|uniformityPct`, `worn_spreader|wornSpreader`, `calibration_days_ago|calibrationDaysAgo`, `nitrogen_form|nitrogenForm`, `inhibitor_used|inhibitorUsed`, `spring_precip_mm|springPrecipMm`, `spill_kg|spillKg`, `mixing_pad_contained|mixingPadContained`, `near_wellhead|nearWellhead`, `machine_id|machineId`, `operator_id|operatorId`, `zone_id|zoneId`, `zones`); add `AUDITED_TOOL_ARG_KEYS.fertilise_field` `echoed` rows for caller price/expiry keys already echoed by the handler. | Positive: `incorporation_planned:false` is accepted and reduces delivered N; declared keys are honoured or echoed. Negative: an undeclared key such as `headCount:4` is rejected with `unsupportedArgs`. |
| F-N-5 | **Low** | Economics of `fertilizer-n` are not evidenced: no fixed-seed N-rate counterfactual or profitability floor establishes that the economic optimum lands in the published MRTN band or that N is profitable for this entity. | Add a fixed-seed N-rate lens in `src/farmbench/runner/lifecycle-drivers-environmental.ts#V6_PERSONA_LENSES` / `runner/scenario-library.ts` comparing 0 lb N vs the MRTN band on a profitable seed, measuring NAV/cash delta and checking the committed artifact through `scripts/check-reference-year.ts`. | Positive: careful-N NAV > zero-N NAV and the optimum falls inside 135-160 (after soybean) / 185-218 (after corn). Negative: zero-N realized yield is below the N-sufficient yield. |
| F-N-6 | **Low** | The `INSUFFICIENT_INVENTORY` rejection from `createFertilizerWorkOrder` (registry-work-orders.ts:1779-1790) returns requested/reserved/available lb but no `enablingTool`, unlike the seed path (`input-market.ts#requireSeedInventoryForPlantOrder` :1468 uses `order_input`). The agent can see the failure but not the named recovery tool. | Add `enablingTool: 'order_input'` to the `data` of the `INSUFFICIENT_INVENTORY` return at `src/farmbench/tools/registry-work-orders.ts#createFertilizerWorkOrder` (:1779-1790), and resolve it via `validateRegisteredToolReference` for consistency with stage 6. | Positive: a short-inventory order returns code `INSUFFICIENT_INVENTORY` with `enablingTool:'order_input'`. Negative: a fully stocked order has no such field and succeeds. |

## Resolved since prior audit

Derived again from current `src/`; dated audit IDs are not re-reported as open.

- **F-I1 / F-I2 (caller expiry/override args):** current
  `src/farmbench/tools/registry-work-orders.ts#createFertilizerWorkOrder`
  collects `expiredStock`, `expired_stock`, `expired`, `expiryDay`,
  `expiredOverride`, and all caller price keys into `ignoredCallerArgs`
  (:1365-1382); only persisted lot markers (`fertilizerLotExpiryDay`) and a
  caller `expiredStock:true` can block, and caller `expiryDay/expiredOverride`
  cannot unblock a lot marker (:1541-1555). The prior wording "only persisted
  lot markers block" is slightly stale (a caller `true` is a safe extra
  blocker), but the exploit is closed — non-destructive and not money-minting.
- **F-I3 (max rate + bounded retention):** `fertilizerMaxRateLbPerAcre` is
  enforced at registry-work-orders.ts:1472-1488 with `RATE_ABOVE_MAX`; live
  completion computes a bounded retention via
  `src/farmbench/engine/crop-operations.ts#nitrogenRetentionEfficacyForOrder`
  → `src/farmbench/engine/fertilizer.ts#nitrogenRetentionForApplication`
  (:31-47, all factors validated in [0,1]). Confirmed present; not re-reported.
- **Verified present (re-derived):** catalog price authority
  (`catalog/data/products/fertilizer.json#fertilizer-n`, `products.ts#parseProductCatalog`),
  closed provider schemas with required alternatives (`registry.ts#REQUIRED_TOOL_ARGS:506`),
  at-most-once ledger posting (`ledger.ts#postLedgerEntry` onceKey),
  non-destructive rejections (every guard returns the original `state`),
  observation coverage (`get_nutrient_status`, `get_input_market`,
  `get_fertilizer_applications`), and invariant coverage (`runTick` →
  `assertStateInvariants`).
- **Prior N-3 (uptake baseline above catalog ceiling):** not reproduced —
  corn baseline is 200 bu/ac (`engine/nutrient-demand.ts:154`) against a catalog
  ceiling of 220 bu/ac (`catalog/data/crops/corn.json:60`). No finding.
- **Prior N-1 / N-2:** reformulated and strengthened as F-N-4 and F-N-5 above
  with exact symbol fixes and regression scenarios.

## Severity summary

Critical 0 · High 1 (F-N-1) · Medium 3 (F-N-2/3/4) · Low 2 (F-N-5/6).

No source, test, catalog, config or `lat.md/` file was modified by this audit.

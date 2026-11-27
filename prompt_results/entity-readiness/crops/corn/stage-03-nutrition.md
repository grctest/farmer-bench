# Stage 3 — Nutrition: good and bad

Persona: seed `3`, ruleset `standard`, opening `standard`, horizon 365 d. Runtime not re-probed.

**Stage verdict: Partially functional (technical, source-verified).** N/P/K movement,
uptake shape, soil debit at harvest, denitrification/leaching, lime, MRTN guidance and
manure/IP stewardship gates are all live. One partial mechanic: F-CORN-01 (corn is
excluded from `nitrogenFruitSetFactor`, so no tassel-time N→quality coupling).

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| Corn N reference 148 lb/ac, no automatic credit | S | `catalog/data/crops/corn.json#nitrogen_reference_lb_ac:103`, `#nitrogen_credit_lb_ac:63` |
| MRTN band 135–160 after soybean / 185–218 after corn, point 148 | S | `engine/nutrient-recommendations.ts#CORN_MRTN_BANDS:38-42`, `#cornMRTNNitrogenBand:70` |
| Removal 0.90 N / 0.40 P2O5 / 0.30 K2O per bu, both corn ids | S | `engine/nutrient-demand.ts#NUTRIENT_REMOVALS:237-249` |
| Grain export debits soil pool at harvest (capped by pool) | S | `engine/crop-nutrients.ts#settleCropNutrientsAtHarvest:290-343`, live in `crop-completion.ts` |
| Fertilizer product rate → N/P/K application | S | `engine/fertilizer.ts#fertilizerNutrientApplication:32` |
| Beta-shaped uptake over thermal time | S | `engine/nutrient-demand.ts#cumulativeBetaUptake:475`, `#betaUptakePeak`; `engine/crop-nutrients.ts#applyCropNutrientUptake:165` |
| `nitrogenStressFactor` falls with low sufficiency, reaches yield | S | `engine/yield.ts#nitrogenStressFactor:97`; `engine/agronomy.ts:1301-1303` |
| `nitrogenFruitSetFactor` excludes corn | S | `engine/crop-nutrients.ts#nitrogenFruitSetFactor:79,93` (F-CORN-01) |
| Denitrification / mass balance live | S | `engine/soil.ts#dailyDenitrificationLossKgHa:841`, `#nutrientMassBalance:899` |
| Lime + legume credit + manure setback + IP stewardship live | S | `engine/soil.ts#applyLime:672`; `engine/crop-zones.ts#legumeNCreditForCrop:981`; `engine/specialty-contracts.ts#postStewardshipFine:550` |

## Full trace

- **Public tool / action + schema.** `fertilise_field` / `apply_lime` / `order_input` /
  `apply_manure` (field_work / inputs / manure domains) are registered in
  `tools/registry.ts#TOOL_REGISTRY:380` via `tools/registry/inputs.ts`, `manure.ts` and
  `soil-amendments.ts` entries; `get_nitrogen_recommendation` is registered in
  `tools/registry/observe.ts:595`. The read tool's schema exposes `crop`, `fieldId`,
  `previousCropId`, `nitrogenTiming`, `fallPlan`; dispatcher validation is
  `runner/tool-validation.ts#validateToolArgs:39` with fallback keys from
  `tools/input-schema-fallbacks.ts#fallbackArgKeysFor:574`.
- **Registration / availability predicate.** One entry per name, duplicates rejected
  (`registry.ts:432`); `availableToolsForState:498` applies phase/domain gating;
  `providerVisibleTools:520` drops placeholders only. No duplicate `fertilise_field`.
- **Handler.** `tools/registry/observe.ts:595` calls `cornMRTNNitrogenBand`; the mutation
  handlers in `tools/registry/inputs.ts` / `field-work.ts` resolve the field and product
  id, then call the engine, ignoring caller-supplied nutrient amounts in favor of
  catalog/product truth (the settled-value policy described in `lat.md/tool-catalog.md:29`).
- **Engine mutation.** `fertilizerNutrientApplication:32` converts product rate to N/P/K;
  `soil.applyNutrients:636` and `soil.applyLime:672` mutate the field;
  `applyCropNutrientUptake:165` draws staged uptake during growth;
  `settleCropNutrientsAtHarvest:290` removes net export bounded by
  `Math.max(0, soil.nitrogenKgHa)` (`:325-338`) and returns residue;
  `dailyDenitrificationLossKgHa:841` and `nutrientMassBalance:899` reconcile losses.
- **Scheduler / Night caller.** Nutrient uptake runs inside the per-tick agronomy pass
  (`engine/agronomy.ts#createAgronomySystem`, `tick.ts#runTick:80`), with Night soil flux
  and stored-quality updates at `agronomy.ts:1363-1366`. `nutrient-timing.ts#fallAnhydrousAllowed`
  and `#wetSpringRetention` gate fall/wet applications (`lat.md/nutrient-herd-detail.md:19-23`).
- **Persisted state + invariants.** `FieldState.soil.{nitrogen,phosphorus,potassium}KgHa`,
  `ph`, `lime` (`engine/state/field-state.ts`); non-negative pool invariants in
  `invariants.ts#assertStateInvariants:89`. Caller cannot push pools negative because
  export is capped (`:325-338`).
- **Observation / alert.** `get_field_status` publishes soil N/P/K/pH and lime status
  (`observability.ts:260-272`); `get_nitrogen_recommendation` publishes the MRTN band and
  embedded soybean credit without double subtraction (`nutrient-recommendations.ts:502-544`).
- **Ledger / NAV settlement.** Seed/fertilizer/lime/crop-protection purchases post through
  `engine/ledger.ts#postLedgerEntry:132`; the standing-crop value
  (`engine/crop-valuation.ts#growingCropValueCents`) and final grade both consume the
  persisted nutrient/quality channel. Soil N/P/K carry NAV sign adjustments in
  `engine/scoring.ts#scoreFarmRun:813`.
- **Exact symbols.** `nutrient-recommendations.ts:38,70,502`; `nutrient-demand.ts:237,475`;
  `crop-nutrients.ts:79,93,165,290`; `fertilizer.ts:32`; `soil.ts:636,672,687,841,899`;
  `specialty-contracts.ts:550`.

## Gate assessment

Exposed ✓ · Reachable ✓ · Executed ✓ · Effective ✓ except the tassel N coupling
(F-CORN-01) · Observable+recoverable ✓ · Settled+durable ✓ (export capped, pools persist) ·
Repeatable+economical — not runtime-probed.

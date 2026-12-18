# Verification

- Repo: `/workspace/farmer-bench`, audited `2026-12-18`.
- Method: **source-first**. Current code and `lat.md` docs were read before any prior report;
  prior reports were consulted only afterwards, for finding ids.
- Constraints honoured: no `bun test`, no check chain, no golden tests, no live model provider, no
  source/test/catalog/config/`lat.md` modification.
- Runtime probe: **none authorized, none performed**. No claim in this folder is
  `runtime-probed`.

## Fixed context (recorded, not executed)

| Knob | Value |
|---|---|
| Seed | `'1'` |
| Ruleset | `realism_v1` (the only ruleset, `run-config.ts#resolveRunConfig`) |
| Opening scenario | `standard` (canonical, `opening-scenarios.ts#CANONICAL_OPENING_ID`) |
| Difficulty / observability | `standard` / `full` |
| Horizon | 365 days / 1,460 ticks (`calendar.ts#TICKS_PER_CROP_YEAR`) |

Because nothing was executed, the seed is a comparability record for a future probe only.

## Documents consulted

Read in full (non-test `lat.md` unless noted): `precision-agronomy.md`, `tool-catalog.md`,
`tool-domains.md`, `tool-plumbing.md`, `tools.md`, `crops.md`, `weather.md`,
`enterprise-economics.md`, `finance-night.md`, `finance.md`, `scoring.md`, `scheduler.md`,
`simulation.md`, `invariants.md`, `crop-operations.md`, `state-model.md`, `state-seams.md`,
`events-markets.md`, `catalog.md`, `core-primitives.md`, `design-decisions.md`, `error-model.md`;
root `README.md` and `CHANGELOG.md`.

The remaining general `lat.md` pages (web client, operator dashboard, provider/runner/validity
pages, etc.) were searched with the term set
`beneficial|predatory|mite|release_beneficials`; the only additional hits were the web-client pest
desk, the apiary Varroa material and the test descriptions, none of which changes a finding here.
`lat.md/tests/**` and `lat.md/.cache/**` were excluded per the prompt.

## Source symbols traced

- `src/farmbench/engine/beneficials.ts` — `BENEFICIAL_PROFILES`, `MAX_BENEFICIAL_RELEASES_PER_FIELD`,
  `MIN_SUPPRESSION`, `beneficialInputProductId`, `isActiveBeneficialRelease`,
  `beneficialReleasedToday`, `isBeneficialId`, `releaseBeneficials`, `consumeBeneficialLot`,
  `beneficialProvenanceId`, `activeBeneficialReleaseView`, `beneficialFieldFactor`,
  `cropRelevantPestIds`, `beneficialTargetsCrop`, `cropRelevantBeneficialSuppression`,
  `beneficialSuppression`.
- `src/farmbench/engine/agronomy.ts` — `fieldPestSuppression`, `pestPressureComponents`,
  `fieldPestQuality`, the per-field pass in `createAgronomySystem` (settlement call at 1715).
- `src/farmbench/engine/pests.ts` — `PEST_PROFILES` (`two_spotted_spider_mite`, `gray_leaf_spot`),
  `advancePestPressure`, `pestQuality`, `pestQualityFloor`, `profileForCropState`,
  `pestProfileIdsForPressure`.
- `src/farmbench/engine/phenology.ts` — `dailyQualityProduct`, `addQualitySample`,
  `seasonQualityIndex`, `advanceFieldCrop`.
- `src/farmbench/tools/registry/field-work.ts` — `scout_field` (17.5), `release_beneficials` (24.6).
- `src/farmbench/tools/registry.ts` — `REQUIRED_TOOL_ARGS.release_beneficials`,
  `availableToolsForState`, `DRY_RUN_DOMAINS`, `TOOL_BY_NAME` duplicate guard.
- `src/farmbench/tools/input-schema-fallbacks.ts` — `TOOL_ARG_KEYS_BY_NAME`,
  `COMMON_TOOL_ARG_KEYS`, `fallbackArgKeysFor`.
- `src/farmbench/tools/registry-types.ts` — `TOOL_ARG_ALIASES`, `normalizeToolArgKeys`.
- `src/farmbench/tools/tool-codes.ts` — registration of every code the handler can return.
- `src/farmbench/runner/dispatcher.ts` / `tool-validation.ts` / `registry.ts` availability flow.
- `src/farmbench/engine/state/invariants.ts` and `invariants-extra.ts` (`assertCropAnimalCareState`,
  `assertHistoryAndGradedLots`).
- `src/farmbench/engine/crop-operations.ts` (`applySprayWorkOrderCore` beneficial kill,
  `consumeFertilizerInventory` contrast).
- `src/farmbench/engine/crop-quality.ts` (`advanceStoredCropQuality`, no zero-lot cleanup).
- `src/farmbench/engine/input-market.ts` (`placeInputOrder`, delivery lot creation).
- `src/farmbench/catalog/data/products/bee_supply.json`, `provisional.ts`, `source-register.ts`,
  `evidence-status.ts`.
- `src/farmbench/engine/greenhouse-climate.ts`, `tools/registry/greenhouse.ts` (adjacent
  protected-cultivation surface sharing the cap and price band).
- `src/farmbench/engine/clock.ts` (`advancePhase`), `tick.ts` (`runTick`),
  `state/opening-scenarios.ts`, `catalog/data/crops/soybean.json`.
- `src/farmbench/engine/observe.ts`, `observe-alerts.ts`, `observe-views.ts`,
  `tools/registry/observability.ts`, `engine/profit-opportunities.ts`.

## Evidence classes actually used

| Class | Where |
|---|---|
| source-verified | all findings and stage traces; every numeric constant is read from the file cited |
| committed-artifact | `docs/reference/tools/field-work-14.json` (a committed generated schema for `release_beneficials`; dated evidence, not proof of current behavior), `CHANGELOG.md` (historical fix wave), `lat.md/tests/**` descriptions (historical test intent, not run) |
| runtime-probed | none |
| historical | prior report ids BEN-M1…M4 and the prompt's “resolved” notes |

## Prior findings and claimed resolutions

| Prior claim | Current status | Evidence |
|---|---|---|
| BEN-M1: predatory mite targets the fungal `gray_leaf_spot` (ecological mismatch) | **Not reproducible as stated.** The profile now targets `two_spotted_spider_mite`. The stale target survives only in `SOURCE_REGISTER`/prompt, reported as BEN-01. | `beneficials.ts:46–53` |
| BEN-M2: no paired pest/yield proof | **Open** as BEN-10 (evidence gap). | no committed paired artifact found |
| BEN-M3: year-boundary window clamp | **Open** as BEN-05. | `beneficials.ts:75–84,183` |
| BEN-M4: per-acre band vs per-each lot price | **Open**, re-ranked Medium and widened to the double charge + missing posting as BEN-03. | `beneficials.ts:168–198,220–229` |
| “stale dead-settlement-path claim resolved” | **Verified.** `fieldPestSuppression` → `cropRelevantBeneficialSuppression` is the settlement input at `agronomy.ts:1715`; `beneficialFieldFactor` is advisory only. | source |
| “BEN-03 private `MIN_SUPPRESSION` resolved” | **Verified.** Exported at `beneficials.ts:63`. | source |
| “BEN-07 provenance never exposed resolved” | **Minimally verified.** The handler returns `provenanceId` (`field-work.ts:1783`); no tool resolves its evidence status (BEN-09). | source |
| “BEN-09 missing `releaseId` resolved” | **Verified.** Returned at `field-work.ts:1781`. | source |
| “BEN-09/BEN-10 duplicate release charged again resolved” | **Verified at the tool seam.** Same-day duplicates are rejected before the engine (`field-work.ts:1745–1759`). The engine function itself has no duplicate guard, so non-tool callers remain unprotected (noted in stage 7). | source |
| “`lotId`/`lot_id` now forwarded and schema-admitted” | **Verified.** `field-work.ts:1741,1765`; `TOOL_ARG_KEYS_BY_NAME['release_beneficials']`. | source |
| “suppression floored by `Math.max(MIN_SUPPRESSION, 1 − efficacy)`” | **Verified.** `beneficials.ts:298,378`. | source |
| “`beneficial:predatory_mite` product row exists in `bee_supply.json`” | **Verified.** `bee_supply.json:110–124`. | source |
| Prompt entity “targets `gray_leaf_spot`” | **Contradicted by current source** (BEN-01). | `beneficials.ts:49` vs `source-register.ts:1498–1511` |

## What remains unproven

1. That the dispatcher admits and executes `release_beneficials` end to end (no probe).
2. That a release raises harvested yield/grade on a fixed seed (no paired run).
3. That the release is economically viable (bounded arithmetic suggests not).
4. That a full 365-day fixed-seed season reaches terminal state without harness faults.
5. That the zero-lot shadowing reproduces through the public dispatcher (inferred from source;
   a probe would confirm).

## Probe protocol if the operator authorizes one

Seed `'1'`, ruleset `realism_v1`, opening `standard`, horizon 365 days, one soybean field and one
corn field, full observability:

1. Plant soybean; call `release_beneficials` with `beneficialId: 'predatory_mite'`.
2. Repeat on the next day after buying one `beneficial:predatory_mite` lot; expect the second
   release to succeed (BEN-02 positive) or fail (`INSUFFICIENT_INVENTORY`, current code).
3. On the corn field, call the same tool; expect `INCOMPATIBLE_BENEFICIAL`.
4. Compare harvested `cumulativeQuality`/revenue with a twin field without a release.
5. Run `assertStateInvariants` after each Night close.

## Commands deliberately not run

`bun test`, `bun run check`, golden/reference-year scripts, any provider or dispatcher probe.

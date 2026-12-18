# Verification - lady beetle audit

## What this audit is

A **source-first, read-only audit** of the `lady_beetle` beneficial release in the current `/workspace/farmer-bench` tree. It re-derives the entity's loop from current code and `lat.md` documentation; it does not establish runtime success. No source, test, catalog, config or `lat.md/` file was modified. Nothing was written outside `prompt_results/entity-readiness/beneficials/lady-beetle/`.

## What was not run (hard constraints)

- No `bun test`, no golden test, no check chain.
- No live model provider.
- No runtime probe, script or dispatcher call - so every "would happen" statement is source-derived, and every stage that needs execution is marked **not re-probed**.

A source-only audit can prove a defect or an impossibility (for example, a stale zero-quantity lot matching before a positive one, or the arithmetic bound in stage 8), but it must not claim a dispatcher path succeeds. This report does not.

## Fixed configuration recorded for any future probe

| Setting | Value | Source |
|---|---|---|
| Seed | `'1'` | scripted/golden default seed |
| Ruleset | `realism_v1` | `src/farmbench/engine/run-config.ts#resolveRunConfig` |
| Opening scenario | canonical `standard`: field `F-001`, 40 acres, two zones + gridRef, 10,000,000¢ cash, no crop stand | `src/farmbench/engine/scenario.ts#buildStartingState`, `src/farmbench/engine/state/opening-scenarios.ts#CANONICAL_OPENING_ID` |
| Horizon | 365 days / 4 phases / 1,460 ticks / yearIndex 0 | `src/farmbench/core/calendar.ts` |

## Method

1. Read the assigned prompt in full, then the design docs (`lat.md` focus set: `precision-agronomy`, `crops`, `weather`, `enterprise-economics`, `finance-night`, `scoring`, `tool-catalog`, `tool-domains`; plus `tools`, `tool-plumbing`, `simulation`, `scheduler`, `invariants`, `state-model`, `catalog`, `catalog-domains`, `provenance-integrity`, `crop-operations`, `environmental-systems`, `season-workflows`), root `README.md` and `CHANGELOG.md`. Front-end docs (`web-client`, `operator-dashboard`) were only searched for beneficial/pest references, not read as design authorities.
2. Re-derived the loop from code: `TOOL_REGISTRY` entry -> required args -> handler -> engine mutation -> agronomy tick -> observation -> ledger/NAV -> invariants.
3. Checked each named symbol exists and has the claimed caller; recorded absences/mismatches.
4. Formed findings before reading the prior report in the target folder; then kept prior ids BEN-L1/BEN-L3/BEN-L4 for continuity and carried the prior BEN-L2 evidence gap as BEN-M4.

## Named symbols checked (all present unless noted)

- `src/farmbench/engine/beneficials.ts`: `BENEFICIAL_PROFILES`, `MAX_BENEFICIAL_RELEASES_PER_FIELD`, `MIN_SUPPRESSION`, `beneficialSuppression`, `cropRelevantBeneficialSuppression`, `beneficialFieldFactor`, `activeBeneficialReleaseView`, `beneficialTargetsCrop`, `beneficialInputProductId`, `beneficialProvenanceId`, `isActiveBeneficialRelease`, `beneficialReleasedToday`, `releaseBeneficials`.
- `src/farmbench/engine/agronomy.ts`: `fieldPestSuppression`, `fieldPestQuality`, `pestPressureComponents`.
- `src/farmbench/engine/pests.ts`: `PEST_PROFILES` (`soybean_aphid`), `pestProfileIdsForPressure`, `profileForCropState`, `pestQuality`, `pestQualityFloor`.
- `src/farmbench/tools/registry/field-work.ts`: `fieldWorkToolEntries` (`release_beneficials`, `scout_field`).
- `src/farmbench/engine/tick.ts#runTick`; `src/farmbench/engine/observe.ts#buildObservation`; `src/farmbench/engine/state/invariants.ts#assertStateInvariants`; `src/farmbench/engine/state/invariants-extra.ts#assertCropAnimalCareState`.
- `src/farmbench/engine/observe-alerts.ts#beneficialExpiryAlerts`; `src/farmbench/engine/phenology.ts#dailyQualityProduct`, `#seasonQualityIndex`, `CROP_STRESS_WEIGHTS`; `src/farmbench/engine/scoring.ts#computeNav`.
- `src/farmbench/catalog/provisional.ts#PROVISIONAL_REGISTER`; `src/farmbench/catalog/source-register.ts#SOURCE_REGISTER`; `src/farmbench/catalog/evidence-status.ts#evidenceStatusReport`.
- `src/farmbench/catalog/data/products/bee_supply.json` (`beneficial:lady_beetle`, 1,800¢/each); `src/farmbench/catalog/data/crops/soybean.json` (70 bu/ac, 1,150¢/bu).

All were present. No prompt-cited path was missing.

## Evidence matrix of the audit itself

| Question | Answer | Class |
|---|---|---|
| Is the release exposed and reachable? | Yes: one registry entry, phase `M/A/E`, required-arg alternatives, no state predicate. | source-verified |
| Does suppression reach settlement? | Yes: `fieldPestSuppression` -> `cropRelevantBeneficialSuppression` -> `fieldPestQuality` at the agronomy call site. | source-verified |
| Is the scouting helper advisory? | Yes: `beneficialFieldFactor` has only the scout/view callers. | source-verified |
| Does a release mutate state atomically? | Yes: checks precede ledger; one balanced entry; lot consume; field append. | source-verified |
| Is a rejected release destructive? | No: original state returned for every rejection. | source-verified |
| Does the consumed lot leave inventory cleanly? | **No** - quantity 0, value kept, and it shadows later releases. | source-verified |
| Is the provisional band disclosed to the agent? | **No** - only an opaque `provenanceId`. | source-verified |
| Is the reported suppression the settlement suppression? | **No** - target-only, not active-pest narrowed. | source-verified |
| Is the year fixed-seed run terminal and profitable? | Not run. | not re-probed |
| Does a second season repeat? | Cap structure says yes; not run. | source-verified structure / not re-probed |

## Limits and confidence

- Runtime behaviour is **not re-probed**: no claim about a specific seed's harvested quality, yield, NAV or terminal state is made.
- The economic bound in stage 8 uses published catalog values and the documented sensitivity weights; it is arithmetic under stated assumptions (stand length, gap at floor, release covering 30 days), not a simulation. The `growthSufficiency` channel is explicitly unproven.
- Prior reports are dated committed artifacts: the target folder's earlier report was read only after findings were formed and is overwritten by this one. Its ids are kept where they still describe current source.

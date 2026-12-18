# Stage 1 - Identity and profile

**Entity:** `parasitic_wasp` (Parasitic wasps), 0.4 efficacy, 2,600¢/acre, 25-day persistence, targets `corn_rootworm`.
**Scenario:** seed `wasp-audit-2026`, standard ruleset, 40-acre opening field `F-001`, 365-day horizon. Not run.
**Verdict:** pass. The profile exists with the prompt's values, the cap/floor constants exist, the target pest is a published corn insect, and the profile is exposed from state through the observation catalogue and scouting/field-status release views.

## Evidence matrix

| Gate | Result | Evidence class | Exact source symbol |
|---|---|---|---|
| Profile row loads with the stated values | pass | source-verified | `src/farmbench/engine/beneficials.ts#BENEFICIAL_PROFILES.parasitic_wasp` (lines 38-45: `targetPestIds: ['corn_rootworm']`, `efficacy: 0.4`, `costCentsPerAcre: 2600`, `persistenceDays: 25`) |
| Active-release cap | pass | source-verified | `src/farmbench/engine/beneficials.ts#MAX_BENEFICIAL_RELEASES_PER_FIELD` = 6 (line 60), enforced at `releaseBeneficials` (152-154) and `assertCropAnimalCareState` (`invariants-extra.ts` 485-497) |
| Suppression floor | pass (inert, see WSP-10) | source-verified | `src/farmbench/engine/beneficials.ts#MIN_SUPPRESSION` = 0.4 (line 63), applied at 298 and 378 |
| Target pest is a published corn insect | pass | source-verified | `src/farmbench/engine/pests.ts#PEST_PROFILES.corn_rootworm` (340-353: `kind: 'insect'`, `cropIds: ['corn','corn_early']`, `maxYieldLossPct: 0.25`, `susceptibleStages: ['emergence','vegetative']`) |
| Crop gate resolves the target guild | pass | source-verified | `beneficials.ts#cropRelevantPestIds` (306-310) + `#beneficialTargetsCrop` (315-322) |
| Purchasable input row exists | pass | source-verified | `src/farmbench/catalog/data/products/bee_supply.json` lines 96-109 (`beneficial:parasitic_wasp`, category `bee_supply`, 2,600¢ per `each`, supplier `coop_standard`); `coop_standard` lists `bee_supply` in `products/manifest.json` |
| Profile exposed from state | pass | source-verified | `src/farmbench/engine/observe.ts#buildObservation` catalogues (363-374, published at 4601); `src/farmbench/tools/registry/field-work.ts#scout_field` `beneficialReleases` (994); `src/farmbench/engine/observe-alerts.ts#fieldDecisionProjection` `beneficialReleases` (3900) |
| Provisional provenance registers | pass | source-verified | `beneficials.ts#beneficialProvenanceId` (232-240) -> `beneficial-parasitic-wasp-release-band`; `src/farmbench/catalog/provisional.ts#PROVISIONAL_REGISTER` (856-864); `src/farmbench/catalog/source-register.ts#SOURCE_REGISTER` (1485-1496, confidence `low`) |
| One registry entry | pass | source-verified | `field-work.ts` line 1724; only one `name: 'release_beneficials'` in `src/` |

## Complete trace

| Layer | Observed | Exact source symbol | Evidence class |
|---|---|---|---|
| Tool/schema | `release_beneficials` (field_work), required alternatives `fieldId/field_id` and `beneficialId/beneficial_id`; `lotId/lot_id` optional | `src/farmbench/tools/registry.ts#REQUIRED_TOOL_ARGS` (563-566); generated schema via `fallbackArgKeysFor` | source-verified |
| Registration/availability | phase `M/A/E`, no `available` predicate, no prerequisite, not livestock-only, not external-labor gated | `field-work.ts` 1724-1729; `registry.ts#availableToolsForState` (1054-1088); `registry-types.ts#isToolAvailableInPhase` (152-163) | source-verified |
| Handler | validates id/field, duplicate guard, calls the engine | `field-work.ts#release_beneficials` (1721-1799) | source-verified |
| Engine mutation | release record appended to `field.beneficials` | `beneficials.ts#releaseBeneficials` (129-217) | source-verified |
| Scheduler/Night caller | none needed; the agronomy tick reads the field every tick | `agronomy.ts#createAgronomySystem` field loop (1691-1755) | source-verified |
| Persisted state/invariants | `FieldState.beneficials?: BeneficialRelease[]`; validated by `assertCropAnimalCareState` | `state/field-state.ts` 217 and 283-289; `invariants-extra.ts` 466-513 | source-verified |
| Observation | static catalogue + active-release view + expiry alert | `observe.ts` 363-374; `observe-alerts.ts#beneficialExpiryAlerts` (1146-1163) | source-verified |
| Ledger/NAV | release expense `crop_protection`/`cash`; lot value sits in inventory NAV | `beneficials.ts` 185-197 and 206-215; `scoring.ts#collectRawSums` (771-779) | source-verified |

## Notes

- The profile name in source is "Parasitic wasps" (plural); the prompt's "Parasitic wasp" is descriptive, not a code mismatch.
- `PEST_PROFILES.corn_rootworm.treatmentCostCentsPerAcre` is also 2,600¢, so the wasp is priced exactly like the chemical rootworm treatment while carrying 0.4 efficacy against that treatment's 0.75. This is an economic identity worth remembering in stage 8, not a registration defect.
- The profile is a `const` table, not persisted state; releases reference it by id. See WSP-05 for the consequence (no snapshot on the release record).
- The catalogue row publishes `efficacy` as a bare number with no provisional label even though the band is registered as provisional (WSP-06).

# Stage 1 - Identity and profile

**Verdict: Pass** (source-verified). The lady beetle is a bounded, priced, published profile.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| `lady_beetle` is a published profile with 0.35 efficacy, 1,800¢/acre, 30-day persistence, target `soybean_aphid` | `src/farmbench/engine/beneficials.ts#BENEFICIAL_PROFILES` (`lady_beetle` row, lines 21-29) | source-verified |
| Active-release cap is 6 per field | `src/farmbench/engine/beneficials.ts#MAX_BENEFICIAL_RELEASES_PER_FIELD = 6` (line 60); consumed by `#releaseBeneficials`, `#activeBeneficialReleaseView`, `src/farmbench/engine/state/invariants-extra.ts#assertCropAnimalCareState`, `src/farmbench/engine/observe.ts` catalogue | source-verified |
| Suppression floor is 0.4 and exported | `src/farmbench/engine/beneficials.ts#MIN_SUPPRESSION` (line 63) | source-verified |
| `soybean_aphid` is a real soybean insect profile with a susceptible stage window | `src/farmbench/engine/pests.ts#PEST_PROFILES` (`soybean_aphid`, lines 354-367: `cropIds: ['soybean']`, `susceptibleStages: ['vegetative','flowering']`, `maxYieldLossPct: 0.2`) | source-verified |
| Scouting exposes release state | `src/farmbench/tools/registry/field-work.ts` `scout_field` result `beneficialReleases: activeBeneficialReleaseView(field, state.clock)` (line 994); same view in `src/farmbench/engine/observe-alerts.ts` field observation (line 3900) | source-verified |
| Static catalogue is agent-visible | `src/farmbench/engine/observe.ts#buildObservation` `catalogues.beneficials` (lines 363-374) with id, name, targets, efficacy, cost/acre, persistence and `maxActivePerField` | source-verified |
| Efficacy/cost/persistence band is provisional | `src/farmbench/catalog/provisional.ts` `beneficial-lady-beetle-release-band` (lines 838-846); `src/farmbench/catalog/source-register.ts` row (lines 1456-1469, `confidence: 'low'`, `url: null`, `retrievedAtIso: null`) | source-verified |

## Trace

- **Tool/schema:** `release_beneficials` (`field_work`, order 24.6, phase `M/A/E`) - `src/farmbench/tools/registry/field-work.ts` lines 1721-1799. Provider schema keys: `action`, `beneficialId`/`beneficial_id`, `fieldId`/`field_id`, `lotId`/`lot_id` (`src/farmbench/tools/input-schema-fallbacks.json`).
- **Registration/availability predicate:** exactly one registration; no `available` predicate, no prerequisite domain; phase-gated only by `M/A/E` (`src/farmbench/tools/registry-types.ts#isToolAvailableInPhase`). Required-argument alternatives `[fieldId|field_id]`, `[beneficialId|beneficial_id]` in `src/farmbench/tools/registry.ts#REQUIRED_TOOL_ARGS` (lines 563-566).
- **Handler:** `field_work` `release_beneficials.invoke` -> `releaseBeneficials`.
- **Engine mutation:** `src/farmbench/engine/beneficials.ts#releaseBeneficials` validates field/profile/crop/cap/inventory/cash, posts a balanced ledger entry (`crop_protection` debit, `cash` credit) and appends the dated `BeneficialRelease` to `field.beneficials`.
- **Scheduler/Night caller:** not applicable to identity; no Night mutator writes releases (only insecticide completion may remove them, `src/farmbench/engine/crop-operations.ts` lines 1111-1128). Expiry is a read-time predicate.
- **Persisted state/invariants:** `src/farmbench/engine/state/field-state.ts#BeneficialRelease` `{id, beneficialId, releasedYearIndex, releasedDay, untilDay}`; `assertCropAnimalCareState` caps active records and requires globally unique ids (lines 485-513), plus non-negative beneficial-lot quantity (lines 2319-2325). `runTick` asserts invariants after systems (`src/farmbench/engine/tick.ts` line 117).
- **Observation:** static catalogue in `buildObservation`; per-field `activeBeneficialReleaseView` in field observation and scouting.
- **Ledger/NAV settlement:** the release is an expense (cash down, `crop_protection` debit; no asset recorded). The harvested effect reaches NAV through `cumulativeQuality` and harvested lots.
- **Exact source symbol:** `BENEFICIAL_PROFILES.lady_beetle`, `MAX_BENEFICIAL_RELEASES_PER_FIELD`, `MIN_SUPPRESSION`.
- **Evidence class:** source-verified.

## Finding touchpoints

- BEN-M1: provisional efficacy band not labelled provisional on the catalogue the agent reads.
- BEN-L6: the persisted release carries no target/efficacy snapshot.

# Verification

Static re-verification on 2026-12-29 against the current `src/` and `lat.md/` tree. No runtime probe was run and no `bun test` was executed.

## Method

- Read the required design docs first: `lat.md/precision-agronomy.md`, `lat.md/crops.md`, `lat.md/compliance-trade.md`, `lat.md/finance.md`, `lat.md/tool-domains.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/state-seams.md`, `lat.md/invariants.md`, `lat.md/simulation.md`, `lat.md/scoring.md`, `lat.md/lat.md`, `lat.md/provenance-integrity.md`, plus root `README.md` and `CHANGELOG.md`.
- Traced the live owners in current source, then compared current status against the prompt's implementation notes (prior audit IDs used as leads only).
- Used read-only import inspection (`bun -e` importing `TOOL_REGISTRY`, `exportToolSchemas`, `availableToolsForState`, `buildStartingState`) to confirm exported schema keys and availability. This does not invoke the dispatcher or mutate state.
- No source/tests/catalogs/config/`lat.md/` files were edited.

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Live in `src/` | Evidence class |
|---|---|---|---|---|---|
| `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries` | yes | yes | yes | yes | source-verified |
| `src/farmbench/tools/registry/greenhouse.ts#greenhouseToolEntries` | yes | yes | yes | yes | source-verified |
| `src/farmbench/tools/registry.ts#TOOL_REGISTRY` | yes | yes | yes | yes | source-verified |
| `src/farmbench/tools/registry.ts#exportToolSchemas` | yes | yes | yes | yes | source-verified |
| `src/farmbench/tools/registry.ts#availableToolsForState` | yes | yes | yes | yes | source-verified |
| `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME` | yes | yes | yes | yes | source-verified |
| `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` | yes | yes | yes | yes | source-verified |
| `src/farmbench/tools/registry-types.ts#TOOL_ARG_ALIASES` | yes | yes | yes | yes | source-verified |
| `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys` | yes | yes | yes | yes | source-verified |
| `src/farmbench/runner/tool-validation.ts#validateToolArgs` | yes | yes | yes | yes | source-verified |
| `src/farmbench/runner/dispatcher.ts#invokeTool` | yes | yes | yes | yes | source-verified |
| `src/farmbench/engine/beneficials.ts#BENEFICIAL_PROFILES` | yes | yes | yes | yes | source-verified |
| `src/farmbench/engine/beneficials.ts#releaseBeneficials` | yes | yes | yes | yes | source-verified |
| `src/farmbench/engine/beneficials.ts#beneficialSuppression` | yes | yes | yes | yes | source-verified |
| `src/farmbench/engine/beneficials.ts#beneficialFieldFactor` | yes | yes | yes | yes (read path) | source-verified |
| `src/farmbench/engine/beneficials.ts#cropRelevantBeneficialSuppression` | yes | yes | yes | yes | source-verified |
| `src/farmbench/engine/beneficials.ts#MIN_SUPPRESSION` | yes | yes | yes | yes | source-verified |
| `src/farmbench/engine/agronomy.ts#fieldPestSuppression` | yes | yes | yes | yes | source-verified |
| `src/farmbench/engine/agronomy.ts#fieldPestQuality` | yes | yes | yes | yes | source-verified |
| `src/farmbench/engine/agronomy.ts#createAgronomySystem` | yes | yes | yes | yes | source-verified |
| `src/farmbench/engine/pests.ts#PEST_PROFILES` | yes | yes | yes | yes | source-verified |
| `src/farmbench/engine/pests.ts#advancePestPressure` | yes | yes | yes | yes | source-verified |
| `src/farmbench/engine/pests.ts#pestTreatmentDecision` | yes | yes | yes | advisory callers | source-verified |
| `src/farmbench/engine/pests.ts#pestAdvisoryPressure` | yes | yes | yes | advisory caller | source-verified |
| `src/farmbench/engine/pests.ts#pestObservationAlerts` | yes | yes | yes | yes | source-verified |
| `src/farmbench/engine/pests.ts#pestProfileIdsForPressure` | yes | yes | yes | yes (BI-03) | source-verified |
| `src/farmbench/engine/greenhouse-climate.ts#releaseGreenhouseBeneficials` | yes | yes | yes | yes | source-verified |
| `src/farmbench/engine/greenhouse-climate.ts#greenhouseDiseaseFactor` | yes | yes | yes | yes | source-verified |
| `src/farmbench/engine/greenhouse-climate.ts#advanceGreenhouseNight` | yes | yes | yes | yes | source-verified |
| `src/farmbench/engine/greenhouse-climate.ts#greenhouseAlerts` | yes | yes | yes | yes | source-verified |
| `src/farmbench/engine/greenhouse-climate.ts#activeGreenhouseBeneficialReleases` | yes | yes | yes | yes | source-verified |
| `src/farmbench/engine/labor-system.ts#createLaborSystem` | yes | yes | yes | yes | source-verified |
| `src/farmbench/engine/crop-operations.ts#applySprayWorkOrder` | yes | yes | yes | yes | source-verified |
| `src/farmbench/engine/crop-interventions.ts#reiEntryOutcome` | yes | yes | yes | **no production caller** (tests only) | source-verified |
| `src/farmbench/engine/application-constraints.ts#checkApplicationLabel` | yes | yes | yes | yes | source-verified |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | yes | source-verified |
| `src/farmbench/engine/ledger.ts#postLedgerEntry` | yes | yes | yes | yes | source-verified |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | yes | source-verified |
| `src/farmbench/engine/state/invariants-extra.ts#assertExpansionState` | yes | yes | yes | yes | source-verified |
| `src/farmbench/engine/state/invariants-extra.ts#assertCropAnimalCareState` | yes | yes | yes | yes | source-verified |
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | yes | yes | yes | yes | source-verified |

Additional live owners examined (not named in the prompt but on the path):

- `src/farmbench/engine/beneficials.ts#isActiveBeneficialRelease`, `#beneficialReleasedToday`, `#beneficialCapSummary`, `#beneficialFieldEligibility`, `#beneficialTargetsCrop`, `#beneficialInputProductId`, `#activeBeneficialReleaseView`, `#beneficialProvenanceId`, `#isBeneficialWindowTruncated`
- `src/farmbench/engine/greenhouse-climate.ts#greenhouseSettlementDiseaseFactor`, `#greenhouseDiseaseFactorForDay`, `#activeGreenhouseBeneficialReleaseCount`, `#enableGreenhouseClimate`
- `src/farmbench/engine/protected-cultivation.ts#protectedCoverShare`, `#protectedCoverAcres`
- `src/farmbench/engine/observe-alerts.ts#fieldDecisionProjection`, `#beneficialExpiryAlerts`
- `src/farmbench/engine/phenology.ts#advanceFieldCrop`, `#dailyQualityProduct`, `#sensitivitiesForCrop`
- `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion`
- `src/farmbench/engine/input-market.ts#placeInputOrder`
- `src/farmbench/engine/scoring.ts#collectRawSums` (file-local)
- `src/farmbench/engine/state/invariants-extra.ts#assertHistoryAndGradedLots`
- `src/farmbench/tools/registry/observability.ts#getFieldStatus`

## Expected vs actual (prompt notes)

| Prompt note | Actual in current source | Evidence class |
|---|---|---|
| H-61-1 crop-wide catalog minimum removed | `cropRelevantBeneficialSuppression` narrows to crop-relevant guilds and returns exactly 1 for no release | source-verified |
| M-61-2 `BENEFICIAL_PROFILES` and active releases published | `buildObservation` publishes `catalogues.beneficials` and per-field `beneficialReleases` | source-verified |
| M-61-3 cap filters active records | `releaseBeneficials` filters by `isActiveBeneficialRelease` before cap check | source-verified |
| M-61-1 settlement passes the settled guild | **partially true**: zoned path passes `[zoneProfile.id]` and read passes `profile?.id`; whole-field settlement passes `pestProfileIdsForPressure` (all pressured guilds) → BI-03 | source-verified |
| L-61-2 greenhouse counter recomputed nightly | `advanceGreenhouseNight` recomputes from `activeGreenhouseBeneficialReleases`; records carry ordinals | source-verified |
| Still open BI-01 | still open: `consumeBeneficialLot` decrements quantity only | source-verified |
| Still open BI-02 | still open: only corn/soybean insect guilds targeted | source-verified |

## `lat.md` references checked

- `lat.md/precision-agronomy.md` — Beneficial insects section present.
- `lat.md/crops.md` — Greenhouse climate and IPM, Yield and harvest sections present.
- `lat.md/compliance-trade.md` — Application label checks present.
- `lat.md/finance.md` — Ledger/finance references present.
- `lat.md/tool-domains.md` — Registry groups / Schema fallbacks / Argument normalization present.
- `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md` — current tool ownership present.
- `lat.md/state-seams.md`, `lat.md/invariants.md`, `lat.md/simulation.md`, `lat.md/scoring.md`.
- `lat.md/lat.md`, `lat.md/provenance-integrity.md` — read after source analysis as leads.

## Read-only schema/availability checks (not probes)

- `exportToolSchemas()`: both `release_beneficials` and `manage_greenhouse` are exported, non-placeholder, phase `M/A/E`, domain `field_work`.
- Provider schema for `release_beneficials` includes the required `allOf` alternatives for `fieldId`/`field_id` and `beneficialId`/`beneficial_id`; `lotId`/`lot_id` are admitted in the dispatch surface.
- Provider schema for `manage_greenhouse` includes `action`, `verb`, `beneficial`, `beneficialId`/`beneficial_id`, `fieldId`/`field_id`, `lotId`/`lot_id`, `mode`, `setpointC`, `targetHumidityPct`.
- `availableToolsForState(openingState, 'morning'|'evening')` returns both names; night returns neither.
- Opening state (`buildStartingState`, default standard ruleset): `F-001` 40 acres, no crop stand, cash 10,000,000¢, day 1 year 0 morning.

## Summary

- Anchors checked: 41 (all files and symbols present).
- Missing anchors: 0.
- Unexported anchors: 0 (production helper `collectRawSums` is file-local and cited as such).
- Zero-production-caller anchors: 1 (`reiEntryOutcome`, BI-08).
- Runtime-probed claims: 0.
- Runtime probe: not performed (no operator authorization; no fixed-seed dispatcher run).
- Seed / ruleset / horizon: N/A for runtime; ruleset `standard`, horizon 365 days.


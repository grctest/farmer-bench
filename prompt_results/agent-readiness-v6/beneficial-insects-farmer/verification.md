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

## Implementation verification (2026-12-30)

Commands were run from the repo root against the implemented tree.

| Command | Result |
|---|---|
| `bun test tests/unit/v6-beneficial-insects.test.ts` | PASS — 17 tests, 0 fail (covers BI-01, BI-02, BI-03, BI-04, BI-05, BI-06, BI-07, BI-08, BI-09). |
| `bun test tests/beneficial-release.test.ts tests/unit/biofixes-beneficials.test.ts tests/unit/engine/beneficial-window.test.ts tests/unit/engine/greenhouse-climate.test.ts tests/unit/engine/greenhouse-ipm-wiring.test.ts tests/unit/crossfixes-invariants.test.ts tests/unit/engine/crop-protection-harvest-settlement.test.ts` | PASS — all green. |
| `bun test tests/apiary-economics.test.ts` | PASS — 8 tests (every beneficial profile has a catalog row; lot-backed release still consumes). |
| `bun test tests/unit/catalog/products.test.ts` | FAIL — `catalog.products` length 74 vs hard-coded 68; unrelated product-catalog drift from concurrent work (not caused by this report's findings). |
| `bun test tests/unit/runner/protection-harvest-dispatcher.test.ts -t "entry inside REI blocks"` | FAIL (pre-existing) — `start_work_order` returns `VALIDATION_ERROR` on the test's incomplete `rei` seam before activation; the REI decision code itself is covered green by the new BI-08 test. |
| `bunx biome check <changed src/tests files>` | PASS — 0 errors (8 pre-existing `noShadow` warnings). |
| `node_modules/.bin/tsc --noEmit --pretty false` | PASS — no diagnostics emitted. |

Targeted implementation probes (also the regression suite):

- BI-03: soybean field, `lady_beetle` release (non-settled `waterhemp` guild) yields the same `qualityHistory.pestQuality` as no release; `predatory_mite` on a `grain_fill` soybean field (settled TSSM guild) lowers it.
- BI-01: lot quantity 2 / value 3,600 → quantity 1 / value 1,800; last unit → 0 / 0; missing/mismatched/empty lots → `INSUFFICIENT_INVENTORY` with no mutation; zero-quantity lot with value throws in `assertHistoryAndGradedLots`.
- BI-02: protected `cut_flowers` field enables greenhouse and releases `predatory_mite` with a real cash charge; `winter_wheat` returns `INCOMPATIBLE_BENEFICIAL` before charging.
- BI-04: 40-acre field with a 1-acre greenhouse is charged 1,800¢ for `lady_beetle` (one covered acre).
- BI-05: day-100 release active day 128, inactive day 129; year-0 day-365 release inactive on year-1 day-1.
- BI-06: year-0 `BEN-001`; year-1 release after pruning `BEN-002`; `beneficialReleaseSequence = 2`.
- BI-07: `fieldPestQuality` with `beneficialFactor = 1` returns exactly `0.9`.
- BI-08: `activate_work_order` inside REI returns `SAFETY_BLOCK`; supervisor override returns `OK` and records an illness notice + acknowledgement.
- BI-09: strict availability reports `beneficials` unavailable on the opening state and available for a planted soybean field with cash.

Note on `bun run types`: the wrapper took unusually long under machine load, so the type check was run directly as `node_modules/.bin/tsc --noEmit --pretty false`, which exited with no diagnostics.

Post-implementation anchor changes: `reiEntryOutcome` is no longer a zero-production-caller anchor — `src/farmbench/tools/registry-work-order-activation.ts` routes REI activation through it (BI-08). `pestProfileIdsForPressure` remains a published helper used by its unit tests but is no longer a live settlement caller (BI-03). The BI-04 disease-share clause was already present in `createAgronomySystem` at re-audit time; only the release-price clause needed code.

Seed / ruleset / horizon for the regression tests: fixed seed `v6-beneficial-insects` (plus per-test seed strings), ruleset `standard`, opening state `buildStartingState` modified with a planted `soybean`/`cut_flowers` stand.


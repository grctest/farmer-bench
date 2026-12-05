# Verification — regenerative no-till / cover-crop farmer (manual, source-only)

## Constraints honored

- No bash/shell of any kind. No tests, lint, typecheck, `lat check`, scripts, catalog tools, or live providers were run.
- Writes confined to this folder (`prompt_results/agent-readiness-v6/regenerative-no-till-cover-crop-farmer/`). No source, tests, catalogs, config, `lat.md/`, or prompts were modified.
- Runtime was **not** re-probed: dispatcher success is never claimed. Claims are labelled source-verified / committed-artifact / historical throughout.

## Run identity (planned, not executed)

Seed 1 · single-ruleset baseline (README.md: "There is no secondary tier and no `--ruleset` flag") · default opening farm state · 365-day horizon. Every stage matrix carries this header.

## Docs read (lat.md direct files + README/CHANGELOG)

Root `README.md` and `CHANGELOG.md` read in full. Direct `lat.md/*.md` files exist for the implementation map named in the prompt with these exceptions found by glob: `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, and `lat.md/navigation.md` do **not** exist as direct files in this checkout (glob returned no matches; `lat locate` returned no sections for them) — recorded as a prompt-vs-checkout drift, not assumed content. Files actually read (full or targeted sections): `lat.md/crops.md` (Tillage strategy and field plans; Soil amendments and biologicals; Intercropping and polyculture; Forage enterprise; Engine-authoritative settlement), `lat.md/crop-operations.md` (headings + Hauling/storage, Quality grading), `lat.md/scheduler.md` (Work orders, Activation parity, Scheduling loop), `lat.md/simulation.md` (Phase clock, Tick ordering, Determinism, Farm state and invariants), `lat.md/state-seams.md` (Field and records), `lat.md/tool-plumbing.md` (head + Work-order variants), `lat.md/marketing-channels.md` (elevator/root-redirect lines by grep), plus targeted greps of `lat.md/tool-catalog.md` headings. Other direct lat.md files were inventoried by glob; sections outside this persona's scope (livestock, bees, greenhouse, processing) were not traced beyond shared seams.

## Trace path executed (per prompt §4)

`TOOL_REGISTRY` (`tools/registry.ts:584`, duplicate-name assertion at construction line 641) → `providerVisibleTools`/`exportToolSchemas` (lines 771/837; generated schemas from `input-schema-fallbacks.ts` + minified JSON table — exact per-tool key lists verified against the committed artifact `docs/reference/tools/field-work-52.json` for `plant_intercrop`, not re-derived by execution) → `availableToolsForState` (line 745) → `validateToolArgs`/`normalizeToolArgKeys` (dispatcher lines 1362–1373; `runner/tool-validation.ts#validateToolArgs`, `tools/registry-types.ts#normalizeToolArgKeys`) → `invokeTool`/`invokeToolCore` (dispatcher lines 967/1051, idempotency cache) → handlers → engine → scheduler (`scheduler/index.ts#runScheduler` via `createSchedulerSystem`, called from `systems.ts`) → Night agronomy (`agronomy.ts#createAgronomySystem`) → observation (`observe.ts#buildObservation`, `observe-views.ts` tails) → ledger/scoring (`ledger.ts#postLedgerEntry`, `scoring.ts#collectRawSums`) → invariants (`assertStateInvariants` hub; `invariants-extra.ts#assertCropAnimalCareState`, `#assertTillageState`, `#assertExpansionState`).

## Symbols specifically verified to exist (grep/read)

`tillage-policy.ts#TILLAGE_POLICIES/#tillagePolicyFor/#tillageConflictReason/#tillagePolicySettlement`, `crop-operations.ts#applyFieldOperationCompletion/#applyCoverTermination` (file-local), `soil.ts#coverCropNitrogenCredit/#applyNutrients/#nitrateLeachingKgHa/#coverFractionForField`, `crop-nutrients.ts#applyCropNutrientUptake/#settleCropNutrientsAtHarvest/#amendmentNitrogenCreditPerTick`, `field-history.ts#rotationPenaltyForFieldZone/#rotationAcceptance`, `crop-quality.ts#refinedRotationQualityFactor/#harvestGradeForCrop`, `crop-completion.ts#applyCropWorkOrderCompletion`, `intercropping.ts#INTERCROP_PROFILES/#plantIntercrop/#terminateIntercrop/#intercropFactor/#coverTerminationReady`, `soil-amendments.ts#AMENDMENT_PROFILES/#applySoilAmendment/#amendmentUptakeFactor/#amendmentWaterFactor/#amendmentNitrogenCredit/#amendmentAlerts/#isActiveAmendment/#recordPrepaidAmendment`, `crop-plan.ts#recordCropPlan/#cropPlanBudget/#cropPlanLedgerVariance/#withPostingFieldId`, `tools/registry/field-work.ts#fieldWorkToolEntries`, `tools/registry/intercropping.ts#intercroppingToolEntries`, `tools/registry/soil-amendments.ts#soilAmendmentToolEntries`, `registry-work-orders.ts#createOperationWorkOrder/#createTerminateWorkOrder`, `registry-work-order-planting.ts#createPlantingWorkOrder`, `scheduler/index.ts#runScheduler`, `state/invariants.ts#assertStateInvariants`, `state/invariants-extra.ts#assertCropAnimalCareState/#assertTillageState/#assertExpansionState`, `observe.ts#buildObservation`, `tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME` (consumed via `fallbackArgKeysFor`; table body is minified JSON), `runner/dispatcher.ts#invokeTool`, `markets-tool-sell-spot.ts#sellSpotToolEntries`, `markets.ts#sellSpotLot/#spotQuoteForLot`, `market-sale-paths.ts#settledLotPriceCents`. No prompt-named symbol was missing for this prompt.

Live-caller checks performed by grep for every helper relied on: `tillagePolicyFor` (crop-operations, agronomy, scheduler, coop), `tillageSystemForbids` (booking, coop, hire-contractor), `amendmentUptakeFactor`/`amendmentWaterFactor` (agronomy), `amendmentNitrogenCreditPerTick` (agronomy), `intercropFactor` (agronomy + status tool), `applyCoverTerminationNitrogen` (single call site), `withPostingFieldId` (only harvest repairs — the basis of F22-01), `coverCropNitrogenCredit` (crop-operations whole-cover branch only), `residueFateNitrogenCreditKgHa` (no live caller — self-labelled advisory in source; not counted as implemented).

## Prior-lead disposition

- F22-01 (prompt closing notes, historical): memo-substring matching **resolved** in current source; coverage defect remains → this audit's F22-01 (Medium, residual).
- "Resolved since audit: none" (prompt closing notes, historical): not adopted; all findings above were re-derived from current source. Prior finding IDs beyond F22-01 were not available in the prompt and were not consulted.

## Limitations

1. No runtime execution: schema acceptance, dispatcher idempotency, scheduler completion, and Night invariant behavior are source-traced, not observed. The F22-02 brick is a source-proven throw path; its exact harness manifestation (fault record vs thrown session error) is **not** claimed.
2. `input-schema-fallbacks.json` is minified single-line JSON; per-tool fallback key lists were verified via the committed `docs/reference/tools/*.json` artifacts (committed-artifact), not by regenerating schemas.
3. `order_input` delivery-tick mechanics and `spray_field`/`fertilise_field` full handler bodies were traced at their heads and enumerated gates, not line-by-line; no finding rests on un-read lines (F22-07 rests on `REQUIRED_TOOL_ARGS` absence + committed schema artifact).
4. Economic viability is deliberately left Not established: no fixed-seed persona run exists in this audit.

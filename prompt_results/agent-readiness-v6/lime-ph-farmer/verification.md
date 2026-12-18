# Verification — lime-and-pH farmer

## Method

1. Read the full prompt `prompts/scenario-prompts/58-lime-ph-farmer.md`.
2. Read the required design docs first: all focus docs named in prompt §1 (`enterprise-economics.md`, `crops.md`, `precision-agronomy.md`, `crop-operations.md`, `finance.md`, `scheduler.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `tool-domains.md`, `lat.md/lat.md`, `provenance-integrity.md`), plus `README.md`, `CHANGELOG.md`, and the additional non-test `lat.md/*.md` docs (architecture, simulation, core primitives, state model/seams, invariants, and other domain maps). No `plans/`, `deferred/`, `lat.md/tests/**` or `lat.md/.cache/**` content was used.
3. Formed findings source-first from current code before consulting any prior `agent-readiness*`/`code-quality*`/sales/environmental audit. The target folder did not exist, so no prior report was present; adjacent v6 folder structure was consulted only for report formatting.
4. Traced, with direct reads and ripgrep, the registries → dispatcher/validation → handlers → engine mutations → scheduler/Night completion → observation/alerts → ledger/scoring → invariants, and searched for callers of every named helper/constant.
5. Wrote all deliverables to `prompt_results/agent-readiness-v6/lime-ph-farmer/` only. No source, test, catalog, config or `lat.md/` file was modified.

## Evidence classes and their use

| Class | Used here? | Meaning in this report |
| --- | --- | --- |
| **source-verified** | Yes | Read from current source with an exact file/symbol cited in an evidence matrix. All stage claims and all findings use this class. |
| **committed-artifact** | Referenced only as dated context | `CHANGELOG.md` and checked-in catalog/reference files were read as design context; not treated as proof of runtime behavior. |
| **runtime-probed** | No | No dispatcher probe, no `bun test`, no harness, no live model provider. Runtime behavior was **not re-probed**. |
| **historical** | Yes (isolated) | Prior finding IDs LP-01…LP-05 from the prompt's "Current implementation notes" are treated as leads only; current status was re-derived from source and recorded in `findings-and-fixes.md#Resolved since prior audit`. |

## Recorded run parameters (as required by the prompt)

- Seed: none fixed. The optional fixed-seed public-dispatcher probe was **skipped** (no explicit operator authorization); attempts in a real run supply the seed. Turnaround and stone-load draws are described as seed-addressed by `uniform(seed, ...)`, but their values were **not executed**.
- Ruleset id: `realism_v1` (`src/farmbench/engine/run-config.ts#resolveRunConfig`; the sole ruleset — `catalogSystemOptions` accepts but does not use a ruleset id).
- Opening scenario/state: `standard` (`opening-scenarios.ts#CANONICAL_OPENING_ID`), opening-pack seed `''`. One 40-acre leased loam field F-001, pH 6.5, soil class from the lease; no livestock/apiary/manure seams; starting fleet has no spreader.
- Active domains: `farm`, `machinery`, `storage`.
- Horizon: 365 days / 4 phases per day / 1,460 ticks (`core/calendar.ts`).

## Gates applied (prompt §3)

For each of the seven stages the evidence matrix and trace in `01-…` through `07-…` cover: **Exposed** (registry entry count, phase/domain, provider visibility, exported schema/aliases/required alternatives), **Reachable** (availability predicates, prerequisites, capacity/inventory/cash/certification/enabling tools), **Executed** (dispatcher validation/normalization/idempotency, handler → engine mutation, work-order binding/queue, scheduler/Night), **Effective** (variable changed, dependent reads consume persisted truth), **Observable and recoverable** (reads, alerts, deadlines, enabling hints, specific non-destructive rejection codes), **Settled and durable** (ledger/NAV once, invariants, snapshot/tick/year persistence), **Repeatable and economical** (second cycle, guard paths, technical vs economic split). No stage was classified fully functional on helper/constant/notice evidence alone; every "fully functional" stage has a live caller chain.

## Key source checks performed

- **Registry/schema:** `tools/registry.ts#TOOL_REGISTRY`, `#TOOL_BY_NAME` (duplicate throws), `#providerVisibleTools`, `#availableToolsForState`, `#exportToolSchemas`, `#REQUIRED_TOOL_ARGS`, `#normalizeToolArgKeys` (via `registry-types.ts`), `input-schema-fallbacks.json#tools` keys for `soil_test`, `apply_lime`, `variable_rate_apply`, `order_input`, `get_field_status`; `schema-extras.ts#schemaWithExtraArgs`.
- **Lime tool entries:** `field-work.ts#fieldWorkToolEntries` (`soil_test` 18, `apply_lime` 16.5, `get_field_budget` 24.8), `w3-read-tools.ts#recommendLimeTool` (1.98), `observability-variable-rate.ts#variableRateApply` (16.6), `inputs.ts#order_input` (51), `observability.ts#getFieldStatus`/`#get_nutrient_status`/`#get_soil_status`, `observe.ts#get_soil_report`.
- **Handlers/engine:** `registry-work-order-lime.ts#createLimeWorkOrder`, `#createLimeVraWorkOrders`, `LIME_HOPPER_CAPACITY_KG`, `LIME_PH_CEILING`, `LIME_SUFFICIENCY_PH_MIN`, `LIME_VRA_TARGET_PH`; `registry-work-orders.ts#createOperationWorkOrder`, `#reservedInventoryQuantity`, `#maybeActivateCropWorkOrder`; `registry-work-order-zones.ts#bindRunnableCropWorkOrder`, `acresForZoneCreate`; `machine-capability.ts#machineCapabilityVerdict` lime branch; `crop-completion.ts#applyCropWorkOrderCompletion`; `crop-operations.ts#applyLimeWorkOrder`, `#applyFieldOperationCompletion`; `scheduler/index.ts#runScheduler`.
- **Soil physics:** `soil.ts#createSoil`, `#applyLime`, `#phQualityFactor`, `#nutrientSufficiency`, `#coverFractionForField`, `#applyNutrientFlux`, `#assertNutrientMassBalance`; `soil-grading.ts#soilClassYieldMultiplier`, `#SOIL_CLASS_YIELD_MULT`, `#LIME_STALE_SEASONS`, `#LIME_STALE_DAYS_WITHIN_HORIZON`, `#limeStaleStatus`, `#limeStalenessYieldFactor`, `#soilGradingQualityFactor`; `soil-test.ts` (cost, record, availability, turnaround, business days, sampling conditions, IDW, nitrate credit and settlement); `soil-variable-rate.ts#buildManagementZones`, `#limeRecommendationTonsPerAcre`, `#limeRecommendationsByZone`, `#applyVariableRatePrescription`, `#applyVariableRateToField`, `#buildVariableRatePersistence`.
- **Production/settlement/observation:** `agronomy.ts#createAgronomySystem` (phQualityFactor call at 2019), `nutrient-demand.ts#nutrientSufficiencyBand`/`#nutrientUptakeProfile`, `crop-completion-harvest.ts#applyHarvestCompletion` (soil grading + lime staleness), `observe.ts#buildObservation`, `observe-alerts.ts#fieldDecisionProjection`/`#noticeEnablingTool`, `ledger.ts#postLedgerEntry`, `scoring.ts#computeNav`, `state/invariants.ts#assertStateInvariants`.
- **Caller searches:** confirmed `phQualityFactor`, `nutrientSufficiency`, `soilGradingQualityFactor`, `limeStaleStatus`, `applyLime`, `settleSoilTestNitrateCredits`, `persistVariableRateToField`, `reservedInventoryQuantity` and `soilClassYieldMultiplier` call sites; confirmed no caller passes `staleAfterDays`.

## Limits and non-claims

- No runtime success, seed profitability or reference-year transfer is claimed. All economic statements are source-derived arithmetic (opening pH vs optimal band, catalog prices and lead time, class/pH separation).
- Seed-1 and generic reference profitability were explicitly **not** used to grade the persona.
- The three-season staleness rule, `PAYBACK_BEYOND_HORIZON`, and the night nitrate-credit path are reported as unreachable/dead by caller search, not by executing them.
- Committed artifacts (catalog JSON, `CHANGELOG.md`) are dated evidence of intent; current source is authoritative for every finding.
- Scope guardrails observed: no audit of N-rate selection, pest control, irrigation or marketing except where a soil-test/lime decision directly changes them (LP-08 is confined to the soil-test stage and labelled accordingly).

## Deliverable map

| File | Purpose |
| --- | --- |
| `README.md` | Index, evidence basis, overall verdict, severity counts. |
| `01-orientation.md` … `07-profit.md` | One document per prompt §3 stage, each with an evidence matrix and the full trace. |
| `findings-and-fixes.md` | Ranked findings with exact file/symbol fixes, positive and negative regression scenarios, resolved-since-prior-audit subsection. |
| `verification.md` | This file: method, evidence classes, run parameters, gates, limits. |

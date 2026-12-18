# Verification record — routine-procedures farmer

## What this audit did

Source-first static verification of the current `/workspace/farmer-bench` tree. Findings were formed from current source and docs before consulting any prior readiness/sales/environmental report; the only prior leads used were the RP ids and "resolved/still-open" notes embedded in the prompt itself, treated as **historical** and re-verified.

## Operator constraints honored

| Constraint | Status |
|---|---|
| No `bun test`, `npm test`, test harness, CI or full check chain | Honored — no test command run |
| No subagents / nested helper agents | Honored — all work done in this session |
| No live model provider / LLM API | Honored |
| No source, test, catalog, config or `lat.md/` modification | Honored — only the ten report markdown files in the target folder were written |
| Fixed-seed dispatcher probe | **Skipped** (no explicit operator authorization); runtime behavior not re-probed |
| Write only to `prompt_results/agent-readiness-v6/routine-procedures-farmer/` | Honored |

## Docs read (all non-test Markdown directly under `lat.md/`, plus root files)

Read in full this session: `lat.md/livestock-systems.md`, `livestock.md`, `community-welfare.md`, `machinery-labor.md`, `compliance-trade.md`, `finance.md`, `tool-domains.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `state-seams.md`, `invariants.md`, `simulation.md`, `scoring.md`, `lat.md`, `provenance-integrity.md`, plus root `README.md` and `CHANGELOG.md`. Directory listing of `lat.md/` confirmed the remaining non-test docs exist; excluded `lat.md/tests/**` and `lat.md/.cache/**` per the prompt, and read no `plans/` or `deferred/` material. Design-doc claims are labelled **source-verified** (docs) or **committed-artifact** where a dated claim was corroborated by code; no doc claim was treated as runtime proof.

## Source symbols inspected (current owner, not older aggregates)

| Area | Symbols |
|---|---|
| Registry / dispatch | `tools/registry.ts#TOOL_REGISTRY,TOOL_BY_NAME,providerVisibleTools,availableToolsForState,exportToolSchemas,fallbackInputSchema,withRequiredArgs,LIVESTOCK_ONLY_TOOLS`; `tools/registry-types.ts#TOOL_ARG_ALIASES,normalizeToolArgKeys`; `tools/input-schema-fallbacks.ts#fallbackArgKeysFor,toolArgSchema,V6_MANAGE_LIVESTOCK_ACTION_KEYS,ALL_TOOL_ARG_KEYS`; `runner/dispatcher.ts#invokeTool,invokeToolCore`; `runner/tool-validation.ts#validateToolArgs` |
| Tool surface | `tools/livestock/livestock.ts#livestockToolEntries,livestockGuide`; `tools/livestock/registry-livestock.ts#manageLivestock,MANAGE_LIVESTOCK_ACTIONS,LIVESTOCK_ACTION_HANDLERS,cullQuoteForHerd,sellLivestock`; `tools/livestock/registry-livestock-husbandry.ts#routineProcedureHusbandry,HUSBANDRY_ACTION_HANDLERS,pregnancyCheckLivestock,assistBirthLivestock,treatLivestock`; `tools/livestock/lifecycle-verbs.ts#LIFECYCLE_VERB_GUIDE`; `tools/registry/foundation.ts#PLACEHOLDER_TOOLS,herdStatus`; `tools/registry/animal-care.ts#animalCareToolEntries(get_welfare_report),issue_vet_script`; `tools/registry/observe.ts#observeToolEntries(get_observation)`; `tools/registry/workforce.ts#workforceToolEntries`; `tools/registry/labor-training.ts#laborTrainingToolEntries(train_worker)` |
| Engine | `engine/routine-husbandry.ts#ROUTINE_PROCEDURES,procedureAllowsSpecies,OWNER_ROUTINE_SKILL,routineOperatorSkill,stockOperatorQualified,routineProcedureQualified,MAX_PROCEDURES_PER_HERD,COMPLICATION_WITHDRAWAL_DAYS,husbandryProcedureScore,isRoutineProcedure,applyRoutineProcedure`; `core/rng.ts#RNG_STREAMS` |
| Workforce | `engine/workforce.ts#WORKER_SPECIALTIES,setWorkerSpecialty,certExamPassProbability,attemptCertification` |
| Health / welfare / sale | `engine/livestock-health.ts#recordTreatment,withdrawalTicksRemaining,isWithdrawalComplete,checkLivestockSaleAllowed`; `engine/livestock-husbandry.ts#assessTreatmentPrecision` (via handler); `engine/livestock-welfare.ts#herdWelfare,procedureSaleMultiplier`; `engine/livestock-sale-gate.ts#livestockSaleGate,procedureAdjustedSaleCents,livestockSaleEnablingTool,LIVESTOCK_SALE_GATE_CODES`; `engine/livestock/call-vet.ts#callVetLivestock` |
| Observation | `engine/observe.ts#buildObservation` (procedure slice at `:559-567`); `engine/observe-views.ts#herdWithdrawalClocks` (doc-level) |
| Settlement / durability | `engine/ledger.ts#postLedgerEntry,accountBalanceCents`; `engine/scoring.ts#scoreFarmRun,environmentalQualityBreakdown,livestockNavValueCents` (doc-level); `engine/state/invariants.ts#assertStateInvariants`; `engine/state/invariants-extra.ts#assertCropAnimalCareState,assertExpansionState`; `engine/state/herd-state.ts#HerdState,HusbandryProcedureRecord`; `engine/run-config.ts#resolveLivestockDetail,resolveRunConfig`; `engine/scenario.ts#buildStartingState` |

Searches performed (ripgrep): `followUpDueDay`, `procedureSaleMultiplier|procedureAdjustedSaleCents|husbandryProcedureScore`, `husbandry.routine`, `procedures` in `observe-views.ts`/`scoring.ts`, `dehorn|castrate|tag_id|hoof_trim|dental|pen_cleaning` in `tools/`, `MANAGE_LIVESTOCK_ACTIONS`, `procedureMultiplier`, `train_worker`, `issue_vet_script`, `workforce/specialty/certify` symbols, invariant function owners.

## Verification results by prompt requirement (§4)

| Requirement | Result |
|---|---|
| Registry/dispatch parity for `livestockToolEntries`, `manageLivestockHusbandry` (now `registry-livestock-husbandry.ts`), `workforceToolEntries` | Confirmed: one `manage_livestock` registration; layered dispatch to `HUSBANDRY_ACTION_HANDLERS`; `manage_workforce` one entry. |
| `TOOL_REGISTRY`, `exportToolSchemas`, `TOOL_ARG_KEYS_BY_NAME`, `toolArgSchema`, `normalizeToolArgKeys`, `validateToolArgs`, `invokeTool` | Confirmed: generated closed provider schemas, alias normalization before validation, duplicate-name guard. `action` is free-form string, so all five procedure ids are admitted. |
| `tag_id` rather than invented `tag`; aliases; required herd/operator args; phase locks | Confirmed: `tag_id` canonical, `scrapie_tag` alias, no `tag`; `herd_id`/`operator_id` aliases; phase `M/A/E` on the mutation tool. |
| `ROUTINE_PROCEDURES`, `procedureAllowsSpecies`, `routineOperatorSkill`, `applyRoutineProcedure`, `MAX_PROCEDURES_PER_HERD`, `husbandry.routine`, complications, unique bounded records | Confirmed all, with the uniqueness-invariant caveat (RP-03b) and the dead follow-up field (RP-02). |
| Workforce enabling: `WORKER_SPECIALTIES`, `setWorkerSpecialty`, `attemptCertification`, `ROUTINE_SAFETY_CERTIFICATION`; rejection names real tool | Confirmed; `stockperson`/`livestock_safety` both satisfy the gate; `train_worker`/`manage_workforce` registered; availability caveat RP-NEW-02. |
| Health/vet: `recordTreatment`, `assessTreatmentPrecision`, `checkLivestockSaleAllowed`, `manageLivestockHusbandry` | Confirmed shared withdrawal and balanced fee postings. |
| Downstream: `husbandryProcedureScore`, `welfareIndex`, `buildObservation`, `livestockSaleGate` | Confirmed live consumers; `procedureMultiplier` published but unconsumed (RP-NEW-04). |
| Settlement/durability: `postLedgerEntry`, `scoreFarmRun`, `assertStateInvariants`, `assertExpansionState` | Cash/ledger parity confirmed; procedure cap/kind/day validated by `assertCropAnimalCareState` (current owner, called from `assertStateInvariants`), not `assertExpansionState`. No direct procedure NAV bucket; effect via health and realized cash. |

## Evidence-class accounting

- **source-verified** — all stage matrices and all six findings.
- **committed-artifact** — `CHANGELOG.md` cash-invariant fix note (stage 5), `scoring.md` reference-year/seed-3 context (stage 7); corroborated by source where stated.
- **runtime-probed** — none. No fixed-seed dispatcher probe, no test command, no model call.
- **historical** — RP-01/RP-02/RP-03 ids and prompt-provided resolved/still-open notes; used only as leads and re-verified.

## What remains unverified

1. Dispatcher admission/round-budget behavior for a real `manage_livestock action:dehorn` call, and a full 365-day persona run — no probe authorized.
2. Persona or seed-1 profitability — no run; no published procedure EV readout (RP-NEW-01); structural asymmetries documented in `stage-07-profit.md`.
3. Uniform premium realization across every sale outlet — a source-verified gap (RP-NEW-04); the fix direction is proposed, not implemented.

## Deliverable inventory

`README.md`, `stage-01-orientation.md`, `stage-02-skill-gating.md`, `stage-03-execution.md`, `stage-04-downstream-reads.md`, `stage-05-vet-interplay.md`, `stage-06-complication-costs.md`, `stage-07-profit.md`, `findings-and-fixes.md`, `verification.md`.

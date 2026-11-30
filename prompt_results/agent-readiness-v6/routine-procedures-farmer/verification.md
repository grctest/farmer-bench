# Verification — routine-procedures farmer

Current-source re-audit 2026-11-29 produced without executing the benchmark. Citations were re-checked against the current tree.

## Design / implementation-map documents read

`lat.md/livestock-systems.md`, `livestock.md`, `community-welfare.md`, `machinery-labor.md`, `compliance-trade.md`, `finance.md`, `tool-domains.md`, `tool-catalog.md`, `tool-plumbing.md`, `state-seams.md`, `invariants.md`, `simulation.md`, `scoring.md`, `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, root `README.md`, `CHANGELOG.md`. Test docs, `plans/` and `deferred/` excluded; no live model provider used.

## Source symbols re-verified

`tools/livestock/livestock.ts#livestockToolEntries`, `tools/livestock/registry-livestock-husbandry.ts#manageLivestockHusbandry#routineProcedureHusbandry`, `tools/registry/workforce.ts#workforceToolEntries`, `registry.ts#TOOL_REGISTRY#exportToolSchemas`, `input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME#toolArgSchema#fallbackArgKeysFor`, `registry-types.ts#normalizeToolArgKeys`, `runner/tool-validation.ts#validateToolArgs`, `runner/dispatcher.ts#invokeTool`, `engine/routine-husbandry.ts#ROUTINE_PROCEDURES#procedureAllowsSpecies#routineOperatorSkill#routineProcedureQualified#applyRoutineProcedure#MAX_PROCEDURES_PER_HERD#husbandryProcedureScore`, `core/rng.ts#RNG_STREAMS` (`husbandry.routine`), `engine/workforce.ts#WORKER_SPECIALTIES#setWorkerSpecialty#attemptCertification`, `engine/livestock-health.ts#recordTreatment#checkLivestockSaleAllowed`, `engine/livestock-husbandry.ts#assessTreatmentPrecision`, `engine/livestock-welfare.ts#welfareIndex#procedureSaleMultiplier#herdWelfare`, `observe.ts#buildObservation`, `livestock-sale-gate.ts#livestockSaleGate`, `ledger.ts#postLedgerEntry`, `scoring.ts#scoreFarmRun`, `state/invariants.ts#assertStateInvariants`, `state/invariants-extra.ts#assertExpansionState`.

## Evidence classes used

**source-verified** for all wiring/symbol claims; **committed-artifact** for the reference baseline seeds 1-3; **historical** for prior v6 leads. No claim is **runtime-probed**.

## Re-verification results

- **RP-01 open:** `procedureSaleMultiplier` sole consumer beyond definition is `observe.ts:507`; no sale outlet applies it.
- **RP-02 open:** `followUpDueDay` written at `routine-husbandry.ts:268` with no reader.
- **RP-03 open:** handler-local species set emits `WRONG_SPECIES`; engine emits `SPECIES_NOT_ALLOWED`; ids omit year/herd.
- **RP-04 open:** no skilled-vs-skipped lens in the reference baseline.
- Prior resolved items remain closed: skill from state, `train_worker` recovery, `skill` filtered, qualification/complication/cap live.

## Unresolved checks

- No fixed-seed 365-day persona run; economic viability unmeasured.

## Renewal verification

Renewed 2026-11-30. Exact source reads used: engine/routine-husbandry.ts (only two `followUpDueDay` references, 19/268); engine/livestock-sale-gate.ts#procedureAdjustedSaleCents. New/relevant symbols: `src/farmbench/engine/livestock-sale-gate.ts#procedureAdjustedSaleCents`, `src/farmbench/engine/livestock-welfare.ts#procedureSaleMultiplier`.
Changed files: `src/farmbench/engine/livestock-welfare.ts`, `src/farmbench/engine/livestock-sale-gate.ts`, `src/farmbench/tools/livestock/registry-livestock.ts`, `src/farmbench/tools/input-schema-fallbacks.ts`. Each still-open finding's symbol was re-opened in current `src/` and each resolved finding was confirmed closed at the symbol recorded in `findings-and-fixes.md`. No live model provider, public-dispatcher probe, `bun test`, or full check suite was run; no source, test, plan, config, or `lat.md/` file was modified.

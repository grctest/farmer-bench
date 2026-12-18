# Verification — `stockperson` source-only audit

## Method

1. Read the prompt `prompts/plan-prompt/workers-08-stockperson.md` in full.
2. Read the design docs named in §1 (`lat.md/machinery-labor.md`, `lat.md/livestock.md`, `lat.md/livestock-systems.md`, `lat.md/nutrient-herd-detail.md`, `lat.md/simulation.md`, `lat.md/scheduler.md`, plus focused reads of the tool/capacity/compliance/scoring docs), root `README.md` and `CHANGELOG.md` were not used to establish behavior. `lat.md/tests/**` and `lat.md/.cache/**` were excluded. No `plans/`/`deferred/` files were consulted.
3. Adopted the persona of a full-season agent hiring a `livestock` hand, assigning `stockperson` at ≥0.5, and relying on specialty-gated stock handling.
4. Traced `TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `validateToolArgs`/`normalizeToolArgKeys` → `invokeTool` → handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants, for every symbol named in §4 of the prompt.
5. Searched for live callers of every named helper; a helper/constant with no caller was treated as not implementing a loop.
6. Recorded every material claim as **source-verified**; historical prior-report claims are labelled **historical**. No **runtime-probed** claims are made.

## Operator constraints honoured

- No tests or test commands were run (`bun test`, `npm test`, harnesses, CI checks: none).
- No subagents were spawned; all work was done in this session.
- No live model/provider API was invoked.
- No source, test, catalog, config or `lat.md/` file was modified. Only report markdown under `prompt_results/entity-readiness/workers/stockperson/` was written (existing files overwritten).
- The optional fixed-seed dispatcher probe was **skipped** (no explicit authorization). Runtime behavior was **not re-probed**; all conclusions derive from static source and committed design docs.

## Evidence classes used

| Class | Use in this report |
|---|---|
| source-verified | Every finding, gate assessment, symbol reference and line number |
| historical | The prior report's STK-A1/STK-A2 and the notional seed/scenario/horizon carried into the README |
| committed-artifact | Not used to establish current behavior |
| runtime-probed | Not used — no runtime probe was performed |

## Symbol coverage checklist (from prompt §4)

| Prompt-named symbol | Verified location | Result |
|---|---|---|
| `workforce.ts#WORKER_SPECIALTIES` | L39–45 | `stockperson` label/minSkill present |
| `workforce.ts#workerSkillFactor` | L1190–1209; callers L (registry labor 1251, crop harvest 1379, livestock 1747) | present; not in herd-health/drench (STK-04) |
| `workforce.ts#setStandingDuty` | L343–413 | present; gates via `careTaskBlocker` |
| `workforce.ts#CERT_EXAM_IDS` / `#attemptCertification` | L1180–1187 / L1032–1177 | present; `livestock_safety`, `vet_assistant` |
| `labor.ts#WorkerState` / `#workerAvailable` / `#updateWorkerDay` / `#settleWorkerPay` | L80–131 / L499–510 / L177–199 / L399–441 | present |
| `labor-system.ts#createLaborSystem` / `#runNightDomainPasses` / `#rollInjury` | L568–1200 / L520–552 / L245–309 | present; Night duty via delegation |
| `labour-management.ts#hireWorker` / `#trainWorker` / `#payrollPenaltyCents` / `#workersCompPremiumCents` | L22–27 / L508–534 / L770–783 / L786–791 | present |
| `labour-ramp.ts#ONBOARDING_RAMP_DAYS` | L6 | present (14) |
| `task-assignments.ts#TASK_KIND_SPECS` / `#noShowProbFor` | L54–164 / L432–439 | present |
| `scheduler/capacity.ts#capacityResourcesForState` | present and used by `animal-care.ts` L489 and scheduler | present |
| `delegation.ts#delegateWorkOrder` / `#verifyTask` | L823–916 / L266–404 | present |
| `scheduler/index.ts#operatorQualifiedForOperation` / `#SPECIALTY_FOR_OPERATION` | L275–389 / L248–269 | present; no stockperson entry (STK-02) |
| `crew-morale.ts#moraleBand` / `#resignationRisk` | L6–11 / L13–16 | present |
| `worker-performance.ts#workerPerformanceTier` / `#coachWorker` / `#warnWorker` / `#setAutonomyPolicy` | L42 / L139 / L170 / L198 | present |
| `registry/labor.ts#laborToolEntries` / `labor-payroll.ts` / `labor-performance.ts` / `workforce.ts` | present, imported in `registry.ts` L190–193 | single registrations |
| `tick.ts#runTick` / `observe.ts#buildObservation` / `ledger.ts#postLedgerEntry` / `scoring.ts#scoreFarmRun` / `invariants.ts#assertStateInvariants` | L (tick 26–36 / observe 4013 / ledger 150 / scoring 1291 / invariants 127) | present and wired |
| Post-remediation symbols `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `MAX_SPEND_AUTHORITY_CENTS`, `regulatorStandingView`, `workWindowGateForOrder` | delegation.ts L41, workforce.ts L68, reputation.ts L492, work-windows.ts L340 | present |

## What could not be established by source alone

- Whether a fixed-seed 365-day dispatcher run reaches terminal state without harness faults (not re-probed).
- Second-season persistence of specialty/skill/diagnostics under a real run (static seam keying verified; runtime not probed).
- Stockperson economic profitability (no separate wage band; avoided losses are herd-system outputs; no runtime evidence).

## Reproducibility of this audit

Every claim can be re-derived by reading the listed files and symbols in the current checkout. Findings are ranked and remediated in `findings-and-fixes.md`; the stage-by-stage evidence matrices are in `01-exposed.md` … `07-repeatable-economical.md`.

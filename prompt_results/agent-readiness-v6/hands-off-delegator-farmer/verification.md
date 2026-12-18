# Verification — hands-off delegator farmer (v6 re-run)

## Method and constraints

1. Read all focus design docs first: `lat.md/machinery-labor.md`, `scheduler.md`, `community-welfare.md`, `finance.md`, `finance-night.md`, `scoring.md`, `invariants.md`, `tool-domains.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `lat.md/lat.md`, `provenance-integrity.md`, plus architecture/simulation/runner/season/state/error internals, root `README.md` and `CHANGELOG.md`. `plans/` and `deferred/` were not read. `lat.md/tests/**` and `lat.md/.cache/**` were excluded.
2. Derived findings from current `src/farmbench` before consulting prior reports. Prior reports (`agent-readiness-v6/large-crew-multi-foreman-farmer`, `agent-extra-readiness/validity/rankability-min-sample`) were consulted only after the source trace, as leads.
3. Traced `TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `validateToolArgs`/`normalizeToolArgKeys` → `invokeTool` → handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Searched for callers of every helper named in the prompt.
4. **No tests, no test harness, no CI/check chain, no live model provider, no fixed-seed dispatcher probe.** The only executed command that loaded source was one `bun -e` import calling `exportToolSchemas()` and printing property key sets; it created no farm, dispatched no tool and called no provider. All other evidence is direct file reading. `docs/reference/scripted-year-baseline.json` was parsed read-only for committed economics.

## Evidence record for every material claim

Recorded seed/ruleset/opening/horizon for source-derived claims: **`1` / `realism_v1` / canonical `standard` opening (`F-001` 40 ac, `H-001` 60 layers, 10,000,000c cash, 5,000,000c operating line) / 365 days (1,460 ticks)**. No seeded run was executed; arithmetic is source-derived only.

| Claim | Source symbol (current tree) | Evidence class |
|---|---|---|
| Registry assembly is single and immutable; duplicates throw at load | `tools/registry.ts#TOOL_REGISTRY:130–213`, `#TOOL_BY_NAME:908`, `#providerVisibleTools:968`, `#availableToolsForState:1054`, `#exportToolSchemas:1157–1218` | source-verified |
| `get_delegation_status` is singly registered | `delegation.ts:330` only; defensive filter `registry.ts:207–209`; `advanced-systems.ts` grep: no match | source-verified |
| Handler keys reach dispatch validation but not the provider schema | `tool-validation.ts#validateToolArgs:252–327` (uses `validationInputSchema`), `registry.ts#mutationToolArgKeys:391–413`, `#fallbackInputSchema:435–465`, `input-schema-fallbacks.json#tools.*`, `exportToolSchemas()` key sets | source-verified |
| Write-side delegation tools unlock only after a real hire | `delegation.ts:33–34, 73–74, 167–168, 194–195, 225–226, 252–253, 280–282`; `labor.ts:1120–1122` | source-verified |
| Hierarchy: owner/foreman supervision, spans, cycle rejection | `delegation.ts#canSupervise:57–65`, `#orgChart:108–127`, `#assignReport:229–259`, `#assertOrgHierarchy:145–226`, `FOREMAN_SPAN_OF_CONTROL:38`, `OWNER_SPAN_OF_CONTROL:34` | source-verified |
| Foreman override needs a live, rested, authorised reviewer at 0.9 | `delegation.ts#verifyTask:333–387`, `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE:41`, `worker-performance.ts#taskReviewScore:86–106` | source-verified |
| Policy persistence and threshold math | `worker-performance.ts#setAutonomyPolicy:198–240`, `#performanceScore:53`, `#delegationQuality:62–78`, `#DEFAULT_PERFORMANCE_SCORE:27`, `#DEFAULT_DELEGATION_QUALITY:29` | source-verified |
| Night auto-verification consumes the policy and owner is excluded | `delegation.ts#nightAutoVerify:474–492`, `#advanceDelegationNight:580–657` (600–654) | source-verified |
| Delegated work order validates worker, authority, qualification and spend; proposed→queued | `delegation.ts#delegateWorkOrder:823–916`, `#foremanCanAssignOrder:686–688`, `FOREMAN_BLOCKED_OPERATIONS:678`, `workforce.ts#withinSpendAuthority:977–988` | source-verified |
| Scheduler owns progress/fuel/wear and prefers the delegated hand; reassignment notice live | `scheduler/index.ts#runScheduler:655`, preference 1279–1292/1355–1364, notice 1404–1415, `#postWorkOrderCosts:2127`, `#operatorQualifiedForOperation:275–384` | source-verified |
| Task lifecycle and rolling scoring | `delegation.ts#verifyTask:266–465`, `#reinstructTask:763–819`, `#MAX_TASK_MESSAGES:691`; `task-assignments.ts#planChore:864`, `#gradeTaskWork:568`, `#reliabilityScoreFor:419`, `#scoreTaskInstruction:373`, `#retireSettledTaskAssignments:753–779`; `worker-performance.ts#advanceWorkerPerformanceNight:270–331` | source-verified |
| Withholding, withholding notice and single payroll debit | `labor.ts#failedReviewWithholdingCents:477–495`, `#settleWorkerPay:399–441`, `#assertWithholdingReconciled:449–474`; `labor-system.ts:959–983`; `labor-payroll.ts#laborPayrollToolEntries` | source-verified |
| Night ordering and no double advance | `labor-system.ts#runNightDomainPasses:519–559` (528, 557, 636–649); `tick.ts#CANONICAL_SYSTEM_ORDER:26–40` (`labor` 36 < `finance` 40) | source-verified |
| Night emergency resolver has a live caller (resolved item) | `labor-system.ts#resolvePersistedNightEmergencies:464`, call at 557 | source-verified |
| Observation exposes readiness, policies, review backlog and withheld pay | `observe.ts#buildObservation:4625–4649`, `delegation.ts#delegationPolicyObservations:521–576`, `labor-performance.ts:132–147` | source-verified |
| Invariants bind hierarchy/tasks and ledger/NAV | `state/invariants-extra.ts#assertDelegationState:680–751`; `state/invariants.ts#assertStateInvariants`; `ledger.ts#postLedgerEntry/#accountBalanceCents`; `scoring.ts#scoreFarmRun` | source-verified |
| Rankability telemetry has producers but no carrier on ranking records | `rankability.ts#verificationRankabilityConsequence:58–68`, `#shouldExcludeFromRanking:71–85`, `#rankabilityVerificationTelemetry:24–35` (no callers); `verification.ts#delegationVerificationTelemetry:722–737`; `conduct.ts#verificationProfile:320–346`; `attempt.ts:656–672`; `orchestration.ts#AttemptManifest:70–148`; `results.ts#RunResultRecordSchema:259–315`, `#createRunResultRecord:420–444` | source-verified |
| Tightened schema keys are still dropped at export (D-02/D-03/D-04/D-06/D-07) | `registry.ts#mutationToolArgKeys:391–413`; `exportToolSchemas()` printed key sets; descriptions at `delegation.ts:75–76/283–284`, `labor-performance.ts:73–74`, `labor.ts:1123–1124` | source-verified |
| Repeated Night withholding and under-capped release (D-05) | `labor.ts:477–495, 399–441, 449–474`; `labor-system.ts:959–966`; `delegation.ts:406–412, 448`; `task-assignments.ts#taskAssignmentRetirable:731–744` | source-verified + source-derived arithmetic |
| Only committed 365-day economics is unprofitable; no delegation persona lane | `docs/reference/scripted-year-baseline.json`: seeds 1/2/3 `profitable:false`, `profitCents` -23,045,970 / -27,508,202 / -16,597,981, 120 lens counterfactuals, no delegation lane; `runner/personas.ts#PERSONA_IDS` | committed-artifact + source-verified |
| Opening facts | `scenario.ts#STARTING_CASH_CENTS:82`, `#OPERATING_LINE_CENTS:83`, `F-001 acres:707–710`, `H-001 60 layers:223–236`; `opening-scenarios.ts#CANONICAL_OPENING_ID` | source-verified |
| Ruleset/horizon | `run-config.ts#resolveRunConfig` (`realism_v1`), `season/manager.ts#SEASON_HORIZON_DAYS = 365`, `calendar.ts#DAYS_PER_CROP_YEAR = 365`, `#TICKS_PER_CROP_YEAR = 1460` | source-verified |

## Evidence inventory

- **source-verified:** all stage traces and every finding above; 30+ symbols read directly, including all prompt-named owners (`delegation.ts`, `worker-performance.ts`, `workforce.ts`, `labor.ts`, `labor-system.ts`, `scheduler/index.ts`, `task-assignments.ts`, `rankability.ts`, `conduct.ts`, `verification.ts`, `registry.ts`, `tool-validation.ts`, `input-schema-fallbacks.ts/json`, `invariants-extra.ts`, `ledger.ts`, `scoring.ts`, `observe.ts`).
- **committed-artifact:** `docs/reference/scripted-year-baseline.json` (scripted driver, 365 days, three unprofitable seeds, 120 lenses); `lat.md/` prose (implementation map, not proof); `CHANGELOG.md` (dated remediation claims); prior report folders (leads only).
- **historical:** `agent-readiness-v6/large-crew-multi-foreman-farmer` (schema-drop leadership), `agent-extra-readiness/validity/rankability-min-sample` RB-09 (rankability telemetry lead). Neither establishes current status; all claims were re-derived.
- **runtime-probed:** none. No fixed-seed dispatcher probe (explicitly skipped per operator), no provider call, no test command.

## Coverage gaps and limits

- No 365-day seeded hands-off-delegation run was executed, so no claim that a delegated order completes, that payroll settles, or that the season reaches a terminal state is made. Source-derived arithmetic proves the schema omissions and the repeated-withholding/release inconsistency; it cannot prove a dispatcher path succeeds.
- Seed 1 profitability is **not** established; neither is generic reference profitability for this persona. Economic verdict is Not verifiable.
- The `bun -e` schema introspection reads the current module's exported schema descriptors only. It is not a dispatcher probe and does not validate argument normalization, idempotency or phase locks at runtime.
- `lat.md/` and the committed artifact are dated evidence; line numbers in prior reports were treated as leads only. The current owner of split/moved symbols was used (`tools/registry/delegation.ts`, `tools/registry/labor-performance.ts`, `runner/rankability.ts`, `season/orchestration.ts`, `runner/results.ts`).
- Hiring-market depth, skill training, production planning and marketing were touched only where a delegation decision changes them, per the scope guardrails. Household/succession was not audited.
- No source, test, catalog, configuration or `lat.md` file was modified. All outputs are confined to `prompt_results/agent-readiness-v6/hands-off-delegator-farmer/`.

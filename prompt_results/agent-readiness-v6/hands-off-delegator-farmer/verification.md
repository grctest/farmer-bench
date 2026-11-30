# Verification — hands-off delegator farmer audit (v6 re-run, 2026-11-29)

Audit control: seed **1** (recorded, not executed); ruleset `standard`; opening scenario `standard`; horizon 365 days / 1460 ticks.

## What was done

- Direct reads of the prompt, non-test `lat.md/*.md` (incl. `machinery-labor.md`, `scheduler.md`, `community-welfare.md`, `finance.md`, `finance-night.md`, `scoring.md`, `invariants.md`, `tool-catalog.md`, `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`), root `README.md` and `CHANGELOG.md` — **source-verified / committed-artifact**.
- Source reads/symbol searches for every prompt section-4 symbol: `TOOL_REGISTRY`, `providerVisibleTools`, `exportToolSchemas`, `availableToolsForState`, `validateToolArgs`, `normalizeToolArgKeys`, `invokeTool`, `delegationToolEntries`, `laborToolEntries`, `canSupervise`, `orgChart`, `assignReport`, `assertOrgHierarchy`, `setAutonomyPolicy`, `taskReviewScore`, `performanceScore`, `delegationQuality`, `advanceWorkerPerformanceNight`, `advanceDelegationNight`, `delegateWorkOrder`, `foremanCanAssign`, `FOREMAN_BLOCKED_OPERATIONS`, `withinSpendAuthority`, `setSpendLimit`, `operatorQualifiedForOperation`, `planChore`, `gradeTaskWork`, `reliabilityScoreFor`, `verifyTask`, `reinstructTask`, `failedReviewWithholdingCents`, `runScheduler`, `postWorkOrderCosts`, `createLaborSystem`, `runNightDomainPasses`, `laborPerformanceToolEntries`, `workerPerformanceReport`, `isOwnerUnavailable`, `ownerRecoveryGuidance`, `buildObservation`, `deriveConductProfile`, `verificationRankabilityConsequence`, `postLedgerEntry`, `accountBalanceCents`, `scoreFarmRun`, `assertStateInvariants`, `assertDelegationState` — **source-verified**.
- Confirmed `get_delegation_status` single registration (`delegation.ts:330`) and the shadow filter (`registry.ts:200`) — **source-verified**. Prior v6 folder used only as **historical** lead.

## What was NOT done

- No `bun test`, full check chain, CLI command or scripted driver run.
- No fixed-seed public-dispatcher probe (no operator authorization) — runtime **not runtime-probed**; no runtime success claimed.
- No live model provider invoked.
- No source, test, config, catalog, `lat.md/`, prompt, golden or reference artifact modified.

## Evidence-class legend

- **source-verified** — read directly from current `src/`/`lat.md/` on 2026-11-29.
- **committed-artifact** — checked-in CHANGELOG/reference artifact (dated evidence).
- **runtime-probed** — reserved; not used.
- **historical** — prior report, used only as a lead.

## Finding-status changes versus the prior audit

| Prior finding | Status now | Evidence |
|---|---|---|
| D-01 delegated review not in rankability | still open | source-verified (`rankability.ts:37-49`) |
| D-02 no Night emergency resolver | still open | source-verified (`labour-management.ts:273`) |
| D-03 shadow filter | still open | source-verified (`registry.ts:200`) |

No `lat.md/` changes were made, so `lat check` was not run. No files outside the eight assigned folders were modified.

## Renewal verification

Renewed 2026-11-30. Exact source reads used: runner/rankability.ts#verificationRankabilityConsequence (41-60); no delegated-review producer. New/relevant symbols: `src/farmbench/engine/delegation.ts#FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `src/farmbench/engine/workforce.ts#MAX_SPEND_AUTHORITY_CENTS`.
Changed files: `src/farmbench/engine/delegation.ts`, `src/farmbench/engine/workforce.ts`, `src/farmbench/engine/labor-system.ts`, `src/farmbench/engine/facade.ts`. Each still-open finding's symbol was re-opened in current `src/` and each resolved finding was confirmed closed at the symbol recorded in `findings-and-fixes.md`. No live model provider, public-dispatcher probe, `bun test`, or full check suite was run; no source, test, plan, config, or `lat.md/` file was modified.

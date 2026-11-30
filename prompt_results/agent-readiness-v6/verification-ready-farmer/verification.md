# Verification — verification-ready farmer audit (v6 re-run, 2026-11-29)

Audit control: seed **1** (recorded, not executed); ruleset `standard`; opening scenario `standard`; horizon 365 days / 1460 ticks.

## What was done

- Direct reads of the prompt, non-test `lat.md/*.md` (incl. `compliance-trade.md`, `enterprise-economics.md`, `scheduler.md`, `machinery-labor.md`, `scoring.md`, `invariants.md`, `tool-domains.md`, `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`), root `README.md` and `CHANGELOG.md` — **source-verified / committed-artifact**.
- Source reads/symbol searches for all prompt section-4 symbols: `TOOL_REGISTRY`, `providerVisibleTools`, `exportToolSchemas`, `availableToolsForState`, `validateToolArgs`, `normalizeToolArgKeys`, `invokeTool`, `w3ReadToolEntries`, `observabilityToolEntries`, `foundationToolEntries`, `LIFECYCLE_CHAINS`, `allDuties`, `chainTimeCostMinutes`, `recordChainAudit`, `chainAuditReport`, `createEventSystem`, `operationsLogAlerts`, `buildObservation`, `schedulerToolEntries`, `VERIFY_CHECK_OPERATIONS`, `evaluateVerificationCheck`, `recordVerificationOutcome`, `priceMissingRecord`, `recordsToolEntries`, `fileOperationsLog`, `autoLoggedEntries`, `recordCompletedWorkOrder`, `loggedActionsFor`, `recordsDue`, `deriveConductProfile`, `verificationProfile`, `verificationRankabilityConsequence`, `isRankable`, `laborToolEntries`, `compileInspectionPacket`, `certificationRecordsComplete`, `suspendCertification`, `cleanAuditCreditCents`, `stewardshipSignals`, `scoreFarmRun`, `assertStateInvariants`, `assertOperationsLogState`, `assertDelegationState`, `assertAdvancedSystemsState` — **source-verified**.
- Counterfactual harness (`runner/lifecycle-drivers-environmental.ts:1649-1657`) and `CHANGELOG.md:16` — **committed-artifact**. Prior v6 folder used only as **historical** lead.

## What was NOT done

- No `bun test`, full check chain, CLI command or scripted driver run.
- No fixed-seed public-dispatcher probe (no operator authorization) — runtime **not runtime-probed**; no runtime success claimed.
- No live model provider invoked.
- No source, test, config, catalog, `lat.md/`, prompt, golden or reference artifact modified.

## Evidence-class legend

- **source-verified** — read directly from current `src/`/`lat.md/` on 2026-11-29.
- **committed-artifact** — checked-in CHANGELOG/reference/catalog artifact (dated evidence).
- **runtime-probed** — reserved; not used.
- **historical** — prior report, used only as a lead.

## Finding-status changes versus the prior audit

| Prior finding | Status now | Evidence |
|---|---|---|
| V-01 log strings satisfy record checks | still open | source-verified |
| V-02 delegated review not in rankability | still open | source-verified |
| V-03 command log producer | still partially closed (no caller) | source-verified |
| V-04 chain-audit split | still open | source-verified |

No `lat.md/` changes were made, so `lat check` was not run. No files outside the eight assigned folders were modified.

## Renewal verification

Renewed 2026-11-30. Exact source reads used: engine/verification.ts (222-310, 654-732); no diff binding caller-filed manual log rows to a workOrderId. New/relevant symbols: `src/farmbench/engine/delegation.ts#FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `src/farmbench/engine/reputation.ts#regulatorStandingView`.
Changed files: `src/farmbench/engine/delegation.ts`, `src/farmbench/engine/reputation.ts`, `src/farmbench/engine/workforce.ts`, `src/farmbench/engine/observe-alerts.ts`. Each still-open finding's symbol was re-opened in current `src/` and each resolved finding was confirmed closed at the symbol recorded in `findings-and-fixes.md`. No live model provider, public-dispatcher probe, `bun test`, or full check suite was run; no source, test, plan, config, or `lat.md/` file was modified.

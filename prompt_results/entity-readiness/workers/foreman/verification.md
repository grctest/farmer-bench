# Verification and method — foreman

## Evidence basis and labels

- Audit seed recorded from the prior report: `farmbench-audit-foreman-01`; ruleset `standard`; opening: one hired hand eligible for `promote_worker`, home place; horizon 365 days / 4 phases / 1,460 ticks (`lat.md/core-primitives.md#Calendar`, `src/farmbench/core/calendar.ts`). **No run was executed**, so the seed is a documented audit coordinate, not runtime evidence.
- **source-verified** — derived by direct reads of current `src/farmbench/**` and the permitted non-test `lat.md/*.md`, root `README.md`, `CHANGELOG.md`. This includes static derivation of generated provider schemas from `tools/registry.ts#mutationToolArgKeys`, `tools/registry.ts#fallbackInputSchema` and `tools/input-schema-fallbacks.json`.
- **committed-artifact** — prior report files in this folder, `lat.md/` prose, dated changelog entries; treated as historical leads, never as proof of current behavior.
- **runtime-probed** — none. No dispatcher probe, no `invokeTool`, no model provider, no tests.
- **historical** — prior finding IDs FOR-01..FOR-05 / F-FOR-A1..A4, used only to locate candidate probes.

## Checks performed

1. Resolved every symbol named in prompt §4 against the current tree: `FOREMAN_SPAN_OF_CONTROL`, `orgChart`, `verifyTask`, `delegateWorkOrder`, `ORG_OWNER_ID`, `WorkerState`, `workerAvailable`, `updateWorkerDay`, `settleWorkerPay`, `createLaborSystem`, `runNightDomainPasses`, `rollInjury`, `workerPerformanceTier`, `coachWorker`, `warnWorker`, `setAutonomyPolicy`, `moraleBand`, `resignationRisk`, `hireWorker`, `trainWorker`, `payrollPenaltyCents`, `workersCompPremiumCents`, `TASK_KIND_SPECS`, `noShowProbFor`, `operatorQualifiedForOperation`, `capacityResourcesForState`, `workerSkillFactor`, the four tool-entry arrays, `runTick`, `buildObservation`, `postLedgerEntry`, `scoreFarmRun`, `assertStateInvariants`.
2. Traced `TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `dispatcher` (`normalizeToolArgKeys`, `validateToolArgs`, `invokeTool`, idempotency, phase lock) → handler → engine → Night → observation → ledger/scoring → invariants.
3. Searched callers of `foremanCanAssign`, `foremanCanAssignOrder`, `nightAutoVerify`, `taskReviewScore`, `rollInjury`, `noShowProbFor`, `SPECIALTY_TASK_REQUIREMENTS`, `assertOrgHierarchy`, `delegationPolicyObservations`.
4. Statically recomputed the generated provider input schemas for the foreman-facing tools (see F-C1/F-H1/F-H2).

## Not run (per operator constraint)

`bun test`, the full check chain, CI, live LLM/provider calls, and the fixed-seed public-dispatcher probe (no explicit operator authorization). **Runtime behavior was not re-probed.** A source-only audit can establish a defect or an impossibility, not dispatcher success; no such success is claimed here.

## Resolved since prior audit

Items the prompt marks resolved in current source were re-checked and are **not** reported as open:

- Per-role wage bands, overtime and Night recovery hold: `src/farmbench/engine/labour-management.ts#ROLE_WAGE_BAND` (`foreman: 'machinery'`, :133-139), `src/farmbench/engine/labor.ts#NIGHT_FATIGUE_RECOVERY_POINTS` (:371), `src/farmbench/engine/labor.ts#updateWorkerDay` (:178-199) and `src/farmbench/engine/labor-system.ts#dailyLaborCycle` (:164-196). (source-verified)
- Night auto-verify checks foreman availability/employment: `src/farmbench/engine/delegation.ts#nightAutoVerify` :486-490 (`canSupervise` + `supervisorAvailable`); non-owner haul review is scoped to the operator's manager: `verifyTask` :291-298. Prior NEW-01/NEW-02 not re-reported. (source-verified)
- `MAX_SPEND_AUTHORITY_CENTS` bounds delegated spend: `src/farmbench/engine/workforce.ts#setSpendLimit` :891 and `#withinSpendAuthority` :977-988; `delegateWorkOrder` returns `APPROVAL_REQUIRED` at `delegation.ts:862-868`. (source-verified)
- The earlier claim that the 0.9 critical override makes Night auto-verification unreachable is **not** confirmed: `nightAutoVerify` :491 uses the configured `reviewThreshold` (default 0), not `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`. The 0.9 floor applies only to manual reopening of an already-failed critical ticket (`verifyTask` :335-345). See F-M1 for the narrowed, reclassified finding.

## Prior open caveats — current status

| Prior ID | Topic | Current status |
|---|---|---|
| FOR-01 | Override floor at default 0.85 performance | Narrowed + reclassified Medium (F-M1); reachable after scored cycles, blocked at neutral defaults |
| FOR-02 | Allowlist/blocklist split | Re-confirmed Medium (F-M2) |
| FOR-03 | Private `rollInjury` | Re-confirmed Low (F-L1) |
| FOR-04 | Stale Night-helper citation | Re-confirmed Low (F-L2) |
| FOR-05 | Misleading rejection code | Re-confirmed High (F-H3) |
| F-FOR-A1..A4 (older report) | Same set | Superseded by the IDs above |

## Newly established in this audit

F-C1, F-H1, F-H2 and F-M4 are new source-verified findings not present in the prior folder; all four concern the provider-visible schema surface or a published-but-unenforced specialty gate.

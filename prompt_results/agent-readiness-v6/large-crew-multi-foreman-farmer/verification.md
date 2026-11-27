# Verification — large-crew multi-foreman farmer

## Probes executed

None. No fixed-seed dispatcher probe, `bun test`, full check chain or live model provider was run (no explicit operator authorization). Runtime behavior is **not re-probed**.

## Evidence classes

| Label | Use in this pack |
|---|---|
| source-verified | Current `src/` symbols and readable non-test `lat.md/` docs |
| committed-artifact | Published reference artifact only as dated context |
| runtime-probed | Nothing |
| historical | Prior audit claims used only as leads |

## Symbol checks (source-verified present)

`orgChart` (`engine/delegation.ts:103`), `OWNER_SPAN_OF_CONTROL`/`FOREMAN_SPAN_OF_CONTROL` (`:33,36`), `FOREMAN_TASK_ALLOWLIST` (`:428`), `assertOrgHierarchy`, `assignReport`, `delegateWorkOrder` (`:590`), `advanceDelegationNight` (`:379`), `delegationView`, `delegationToolEntries` (`tools/registry/delegation.ts:25`), `laborToolEntries` (`tools/registry/labor.ts`), `hireMarketCandidate`/`hireMarketPoolSize`/`hireSurgeMultiplier` (`engine/labour-management.ts`), `resignationRisk` (`engine/crew-morale.ts`), `advanceWorkerPerformanceNight`/`setAutonomyPolicy`/`delegationQuality` (`engine/worker-performance.ts`), `gradeTaskWork`/`reliabilityScoreFor` (`engine/task-assignments.ts`), `deriveConductProfile` (`runner/conduct.ts`), `setWorkerSpecialty`/`attemptCertification`/`setSpendLimit`/`setStandingDuty`/`advanceStandingDuties`/`workerSkillFactor` (`engine/workforce.ts:931,957,825,296,635,1114`), `workforceToolEntries` (`tools/registry/workforce.ts:33`), `buyPPE` (`engine/labour-compliance.ts:441`), `settleWorkerPay` (`engine/labor.ts:169`), `payrollPenaltyCents`/`workersCompClaimCents` (`engine/labour-management.ts`), `payrollPenaltyNight` (`engine/finance/payroll-night.ts:19`), `createLaborSystem` (`engine/labor-system.ts:719`), `capacityResourcesForState`/`schedulableCrewSlots` (`engine/scheduler/capacity.ts:194,483`), `assertStandingDutiesState` (`engine/state/invariants-extra.ts`), `buildObservation` (`engine/observe.ts:2280`), `postLedgerEntry` (`engine/ledger.ts:141`), `scoreFarmRun` (`engine/scoring.ts:968`).

Live callers confirmed: `advanceDelegationNight` from `labor-system.ts:686,775,791`; `advanceStandingDuties` from `labor-system.ts` Night passes; `payrollPenaltyNight` from `finance-system.ts:123`; `delegationQuality` from `runner/conduct.ts:11,424`.

No stale or absent cited symbol was found for this persona. `rest_until_fit` exists but is dispatcher-owned and owner-centred (recorded as finding CRE-02, not a stale symbol).

## Filesystem limitation

`lat.md/navigation.md` returned `Input/output error` and was not used. A stable research mirror of `src/farmbench` was used for reads; heavily cited originals matched workspace sizes. Citations use workspace paths.

## Design-doc coverage

Read every readable non-test Markdown file directly under `lat.md/`, focusing on `machinery-labor.md`, `scheduler.md`, `community-welfare.md`, `runner-internals.md`, `runner-scripts.md`, `compliance-trade.md`, `environmental-systems.md`, `tool-catalog.md`, `tool-plumbing.md`, `tool-domains.md`, `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, plus root `README.md` and `CHANGELOG.md`. `plans/`, `deferred/`, tests and cache were excluded.

## Non-modification

No source, test, catalog, configuration, golden/reference or `lat.md/` file was modified. Deliverables exist only in `prompt_results/agent-readiness-v6/large-crew-multi-foreman-farmer/`.

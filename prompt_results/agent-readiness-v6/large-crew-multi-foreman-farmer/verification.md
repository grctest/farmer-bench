# Verification — large-crew multi-foreman farmer (v6)

Date: 2026-12-28. Method: read the required `lat.md/` docs and `README.md`/`CHANGELOG.md`, then derive
reality from the current `src/` tree. **No `bun test`, no full check chain, no live model provider, and no
fixed-seed dispatcher probe** were run. Every claim is `source-verified`; nothing is `runtime-probed`.

## 1. Documentation read

- `lat.md/` non-test markdown: `machinery-labor.md`, `scheduler.md`, `community-welfare.md`,
  `runner-internals.md`, `runner-scripts.md`, `compliance-trade.md`, `environmental-systems.md`,
  `tool-catalog.md`, `tool-plumbing.md`, `tool-domains.md`, `crops.md`, `livestock.md`, `finance.md`,
  `finance-night.md`, `validity-evidence.md`, `error-model.md`, `validity.md`, plus index-level reads of
  the tool docs.
- Root `README.md`, `CHANGELOG.md`.
- A stale or moved symbol in a doc was resolved against the current file before being cited (e.g.
  `machinery-labor.md` says morale helpers live in `src/farmbench/engine/crew-morale.ts`, but
  `labour-management.ts` re-exports `moraleBand`/`resignationRisk` — both were verified).

## 2. Source anchors named by the prompt — all resolve (source-verified)

| Anchor | Occurrences in `src/farmbench` (files) |
|---|---|
| `delegation.ts#orgChart,#OWNER_SPAN_OF_CONTROL,#FOREMAN_SPAN_OF_CONTROL,#FOREMAN_TASK_ALLOWLIST,#assertOrgHierarchy,#assignReport,#delegateWorkOrder,#advanceDelegationNight,#delegationView` | 5 / 3 / 3 / 2 / 2 / 2 / 2 / 2 / 2 |
| `registry/delegation.ts#delegationToolEntries` | 2 |
| `labor.ts#laborToolEntries`, `hireMarketCandidate`, `hireMarketPoolSize`, `hireSurgeMultiplier` | 3 / 4 / 4 / 4 |
| `crew-morale.ts#resignationRisk` | 8 |
| `worker-performance.ts#advanceWorkerPerformanceNight,#setAutonomyPolicy,#delegationQuality,#DEFAULT_PERFORMANCE_SCORE` | 2 / 2 / 3 / 1 |
| `task-assignments.ts#gradeTaskWork,#reliabilityScoreFor,#DEFAULT_RELIABILITY_SCORE` | 3 / 5 / 3 |
| `conduct.ts#deriveConductProfile` | 4 |
| `workforce.ts#setWorkerSpecialty,#attemptCertification,#setSpendLimit,#setStandingDuty,#advanceStandingDuties,#workerSkillFactor` | 2 / 3 / 2 / 2 / 3 / 5 |
| `registry/workforce.ts#workforceToolEntries`, `labour-compliance.ts#buyPPE` | 2 / 2 |
| `labor.ts#settleWorkerPay`, `labour-management.ts#payrollPenaltyCents,#workersCompClaimCents`, `payroll-night.ts#payrollPenaltyNight`, `labor-system.ts#createLaborSystem` | 4 / 7 / 4 / 2 / 4 |
| `capacity.ts#capacityResourcesForState,#schedulableCrewSlots`, `invariants-extra.ts#assertStandingDutiesState`, `observe.ts#buildObservation`, `ledger.ts#postLedgerEntry`, `scoring.ts#scoreFarmRun` | 10 / 3 / 2 / 9 / 146 / 13 |
| New symbols named in the brief: `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `MAX_SPEND_AUTHORITY_CENTS` | 1 / 1 |

All listed anchors exist as exported symbols or are imported by at least one consumer; none is a
declaration-only orphan on the audited paths.

## 3. Exposed-gate check — provider schema materialised from `TOOL_REGISTRY`

Derived by importing `TOOL_REGISTRY` and printing `inputSchema.properties`/`required` (deterministic, source
only):

| Tool | Phase | Domain | Provider properties (abbreviated) | Notes |
|---|---|---|---|---|
| `hire_worker` | M/A/E | labor | `role`, `skill`, `index`, `hourly_wage_cents`, `shift_hours`, `reliability_score`, `no_show_prob`, `workers_comp`, `worker_id`, `season_phase`, `certifications`, `certs`, … | camel aliases accepted by `aliasExpandedSchema` validation, not shown in the provider view (snake is canonical) |
| `get_hire_market` | * | labor | `season_phase`, `index`, `dry_run` | hand-written closed schema |
| `promote_worker` / `rest_worker` | M/A/E | labor | `worker_id` (+ common ids) | `promote_worker` has no `available` predicate |
| `assign_report` / `delegate_work_order` / `verify_task` / `reinstruct_task` | M/A/E | labor | `worker_id`/`manager_id`; `work_order_id`/`worker_id`/`manager_id`; `task_id`/`outcome`/`reviewer_id`; `task_id`/`instructionText`/`manager_id` | all gated on `available` (an employed worker) |
| `manage_workforce` | M/A/E | labor | `action`, `assignees`, `intervalDays`, `limit_cents`, `specialty`, `certification`, `task`, `field_id`, `herd_id`, `worker_id`, `duty_id`, … | covers every handler `action` |
| `get_worker_performance` / `set_autonomy_policy` / `coach_worker` / `warn_worker` | * / M/A/E | labor | `worker_id`, `reviewThreshold`, `autoVerify` | read vs mutation |
| `pay_payroll` / `set_workers_comp` | M/A/E | labor | `amount_cents`, `covered`/`workersCompCovered`, `worker_id` | |
| `file_labour_compliance` / `buy_ppe` / `get_labour_compliance_status` | M/A/E / * | compliance | `filing_id`; `ppe_id`, `quantity`; none | |
| `get_org_chart` / `get_task_queue` / `get_delegation_status` | * | labor / delegation | read-only | `get_delegation_status` is the only tool with `domain: 'delegation'` |

Duplicates: `TOOL_BY_NAME` throws on duplicate names at registry construction and the registry loaded
successfully in this pass → one registration per tool. No placeholder/shadow entries for the audited tools.

## 4. Reachability and execution checks (source-verified)

- `availableToolsForState` applies `tool.available(state)` for every delegation writer and `assign_task`;
  read tools (`get_org_chart`, `get_task_queue`, `get_delegation_status`, `get_hire_market`,
  `get_worker_performance`, `get_labour_compliance_status`) are always visible.
- The dispatcher passes `seed: session.run.seed` and `catalog: session.run.catalog` into the handler
  context (`src/farmbench/runner/dispatcher.ts:1581`), so the hire market and the cert exam are seeded by
  the run seed (not a session default).
- `validateToolArgs` runs on the generated (closed) schema; `aliasExpandedSchema` adds camel aliases.
- Every delegation writer passes through a handler that returns the **pre-mutation** state on rejection
  (spot-checked `delegate_work_order`, `assign_report`, `verify_task`, `hire_worker`, `manage_workforce`).
- Night ordering: `createStandardSystems` registers `scheduler`, `machinery`, `labor`, `market`, `finance`
  in that order, so `advanceDelegationNight` (labour) runs before `payrollPenaltyNight` (finance) — the
  unfiled marker written by labour suppresses a second finance charge when the compliance seam exists.

## 5. Findings re-checked against current source

| Finding | Symbol checked | Current line(s) |
|---|---|---|
| CRE6-01 | `delegation.ts#advanceDelegationNight` early-return (`status === undefined|'verified'|'failed'`), `reinstructTask` guard | `delegation.ts:610-650`, `:797` |
| CRE6-02 | `labour-compliance.ts#advanceLabourComplianceNight` early return; `payroll-night.ts#payrollPenaltyNight` | `labour-compliance.ts:376-378`; `payroll-night.ts:25-90` |
| CRE6-03 | `delegation.ts#delegateWorkOrder` (no `supervisorAvailable`) vs `#assignReport` (`:248`) | `delegation.ts:845-925` |
| CRE6-04 | `registry/delegation.ts` `WORK_ORDER_NOT_QUEUED` hint | `registry/delegation.ts:309-315` |
| CRE6-05 | `registry/labor.ts#set_worker_schedule` | `registry/labor.ts:971` |
| CRE6-06 | `registry/labor-performance.ts#get_worker_performance` | `labor-performance.ts:112-160` |
| CRE6-07 | `worker-performance.ts#delegationQuality`, `task-assignments.ts#retireSettledTaskAssignments` | `worker-performance.ts:62`; `task-assignments.ts:723`, `:758` |
| CRE6-08 | `finance/payroll-night.ts` notice | `payroll-night.ts:60-90` |

## 6. Evidence-class ledger

| Class | Count in this report |
|---|---|
| source-verified | all claims in README, stage docs, findings, this file |
| committed-artifact | 0 new; the committed `lat.md` docs and `CHANGELOG.md` were read as documentation |
| runtime-probed | 0 |
| historical | prior `CRE-0x` items (used only to locate code; status re-derived above) |

## 7. What remains unverified

- **Economic result (CRE-01)**: no fixed-seed 365-day run. A follow-up with the recorded setup
  (`seed: crew-foreman-v6`, ruleset `realism_v1`, canonical opening, 365 days) and an operator-authorized
  minimal dispatcher probe is the next step; without it this stage cannot be called profitable or runnable.
- **Harness/crash behaviour** across a full season: not exercised (source shows the invariant bounds throw
  typed validation errors, not crashes, but no run confirmed it).
- Whether a real provider can drive the full org tree within the round budget: not exercised.

## 8. Reproduction commands (read-only, source derivation)

```sh
# count anchors
rg -l "<symbol>" src/farmbench --glob '*.ts' | wc -l

# materialise provider schemas for the audited tools
bun -e "import {TOOL_REGISTRY} from './src/farmbench/tools/registry.ts';
for (const n of ['manage_workforce','delegate_work_order','verify_task','get_hire_market','pay_payroll']) {
  const t=TOOL_REGISTRY.find(x=>x.name===n); if(t) console.log(n, Object.keys(t.inputSchema?.properties??{}));
}"
```

No file outside `prompt_results/agent-readiness-v6/large-crew-multi-foreman-farmer/` was modified; `prior/`
and `probes/` were not touched (neither exists in this folder).

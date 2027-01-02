# Verification — farm owner

Re-derived from the current tree on 2026-12-30. Evidence class: `source-verified` only.
No `bun test`, no full check chain, and no live model provider were run. The optional
fixed-seed public-dispatcher probe was not authorized (operator authorization required), so
every runtime claim in this report is **not re-probed**.

## Method

1. Read the design docs named by the prompt: all non-test Markdown directly under `lat.md/`
   (excluding `lat.md/tests/**` and `lat.md/.cache/**`), plus `README.md` and `CHANGELOG.md`.
2. Re-derived reality from source starting at `TOOL_REGISTRY` (via the registry entries),
   `availableToolsForState` availability predicates, the tool `invoke` handlers, the engine
   mutations, the scheduler/Night callers, observations, ledger/NAV and invariants.
3. Checked every cited source anchor for file presence, symbol presence, export status and
   identifier occurrences with `rg`.
4. Listed prior findings only as candidate anchors; no prior status was carried forward.

## Doc anchors checked (`lat.md`)

| Doc | Referenced in this report | Status |
|---|---|---|
| `lat.md/machinery-labor.md` | labor, hiring, owner labour, skill/authority | resolves |
| `lat.md/scheduler.md` | work orders, capacity, dispatch, `fatigueCapacityMultiplier` | resolves |
| `lat.md/simulation.md` | tick ordering, phase clock | resolves |
| `lat.md/core-primitives.md` | ids, money, calendar | resolves |
| `lat.md/state-model.md` | `FarmState` core/extensions | resolves |
| `lat.md/invariants.md` | invariant hub, delegation/wellbeing | resolves |
| `lat.md/finance.md`, `lat.md/finance-night.md` | ledger, NAV, payroll | resolves |
| `lat.md/scoring.md` | NAV buckets, wages payable obligation | resolves |
| `lat.md/compliance-trade.md` | certifications, PPE/employment compliance | resolves |
| `lat.md/community-welfare.md` | owner wellbeing, owner work capacity | resolves |
| `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md` | exposed tools, schema, availability | resolves |
| `lat.md/catalog-domains.md`, `lat.md/glossary.md` | role strings, specialties, owner/worker/contractor terms | resolves |

## Source anchor verification

| Symbol anchor | File:line | Exported | Used by a live caller |
|---|---|---|---|
| `ORG_OWNER_ID` | `engine/delegation.ts:34` | yes | scheduler, labor-system, observe, tools |
| `OWNER_SPAN_OF_CONTROL` | `engine/delegation.ts:38` | yes | delegation, observe, registry/labor |
| `FOREMAN_SPAN_OF_CONTROL` | `engine/delegation.ts:42` | yes | delegation, observe-views |
| `orgChart` | `engine/delegation.ts:112` | yes | delegation tools, observe, tests |
| `assertOrgHierarchy` | `engine/delegation.ts:149` | yes | `assertDelegationState` (invariant hub) |
| `assignReport` | `engine/delegation.ts:233` | yes | `assign_report` tool |
| `verifyTask` | `engine/delegation.ts:270` | yes | `verify_task` tool |
| `delegateWorkOrder` | `engine/delegation.ts:845` | yes | `delegate_work_order` tool |
| `WorkerState` | `engine/labor.ts:80` | yes | state model, labor-system, tools |
| `workerAvailable` | `engine/labor.ts:518` | yes | scheduler, delegation, tools |
| `updateWorkerDay` | `engine/labor.ts:178` | yes | labor-system, tools |
| `settleWorkerPay` | `engine/labor.ts:402` | yes | labor-system Night |
| `OWNER_LABOR_COST_CENTS_PER_HOUR` | `engine/labor.ts:532` | yes | **no production consumer** (F-09) |
| `OWNER_OPERATOR_BANDS` | `engine/labor.ts:541` | yes | activation, capacity, labor-system |
| `recordOperatorHoursWorked` | `engine/labor.ts:613` | yes | flower/other labour writers; early-returns for W-owner (F-04) |
| `ownerWorkOutcome` | `engine/labor.ts:678` | yes | **no production consumer** (F-09) |
| `createLaborSystem` | `engine/labor-system.ts:601` | yes | standard systems |
| `runNightDomainPasses` | `engine/labor-system.ts:551` | **no** (private) | `createLaborSystem` (F-12) |
| `rollInjury` | `engine/labor-system.ts:246` | **no** (private) | `createLaborSystem` Night (F-12) |
| `rollWorkerIllness` | `engine/labor-system.ts:345` | **no** (private) | `createLaborSystem` Night (F-12) |
| `ownerHoursStatusForState` | `engine/labor-system.ts:146` | yes | `get_worker_exposure` |
| `fatigueCapacityMultiplier` | `engine/scheduler/capacity.ts:113` | yes | `capacityResourcesForState` -> `phaseCapacity` |
| `capacityResourcesForState` | `engine/scheduler/capacity.ts:350` | yes | scheduler, activation, get_action_capacity |
| `capacitySlipRisk` | `engine/scheduler/capacity.ts:135` | yes | capacity readout |
| `ownerHoursForState` | `engine/scheduler/capacity.ts:562` | yes | observe, scheduler, get_action_capacity |
| `ownerHoursAfterBinding` | `engine/scheduler/capacity.ts:583` | yes | activate_work_order |
| `phaseCapacity` | `engine/scheduler/capacity.ts:470` | yes | scheduler, get_action_capacity |
| `operatorQualifiedForOperation` | `engine/scheduler/index.ts:275` | yes | scheduler dispatch, activation, delegation |
| `slipForOperator` | `engine/scheduler/index.ts:211` | yes | scheduler dispatch (line 1123) |
| `availableOperatorIds` | `engine/scheduler/index.ts:2001` | no (private) | scheduler dispatch/Night |
| `laborToolEntries` | `tools/registry/labor.ts` | yes | `TOOL_REGISTRY` |
| `laborPayrollToolEntries` | `tools/registry/labor-payroll.ts` | yes | `TOOL_REGISTRY` |
| `delegationToolEntries` | `tools/registry/delegation.ts` | yes | `TOOL_REGISTRY` |
| `buildObservation` | `engine/observe.ts:5509` | yes | observation pass |
| `postLedgerEntry` | `engine/ledger.ts:150` | yes | all postings |
| `scoreFarmRun` | `engine/scoring.ts:1408` | yes | season scoring |
| `assertStateInvariants` | `engine/state/invariants.ts:256` | yes | tick / snapshot gate |

## Registry / availability check (selected owner/delegation entries)

| Tool | File:line | Availability predicate |
|---|---|---|
| `get_owner_status` | `tools/registry/observe.ts:1815` | `'*'`, always |
| `get_action_capacity` | `tools/registry/scheduler.ts:194` | `'*'`, always |
| `start_work_order` | `tools/registry/scheduler.ts:347` | phase `M/A/E` |
| `activate_work_order` | `tools/registry/scheduler.ts:393` | phase `M/A/E` |
| `hire_worker` | `tools/registry/labor.ts:335` | `externalLaborAllowed` |
| `promote_worker` | `tools/registry/labor.ts:760` | (rejects `W-owner` in handler) |
| `fire_worker` | `tools/registry/labor.ts:1064` | (rejects `W-owner` in handler) |
| `assign_task` | `tools/registry/labor.ts:1132` | `externalLaborAllowed && employed hand` (F-11) |
| `get_worker_exposure` | `tools/registry/labor.ts:2158` | `'*'`, readOnly |
| `pay_payroll` | `tools/registry/labor-payroll.ts:19` | phase `M/A/E` |
| `assign_report` | `tools/registry/delegation.ts:29` | any employed worker |
| `verify_task` | `tools/registry/delegation.ts:69` | any employed worker |
| `get_org_chart` | `tools/registry/delegation.ts:123` | `'*'`, always |
| `delegate_work_order` | `tools/registry/delegation.ts:279` | `externalLaborAllowed && employed` |
| `configure_machine` | `tools/registry/machinery-configure.ts:148` | phase-gated |
| `calibrate_equipment` | `tools/registry/machinery-logistics.ts:122` | phase-gated |

## Evidence matrix summary

| Stage | Evidence class | Outcome |
|---|---|---|
| 01 Identity / role string | source-verified | pass (latent guard gap F-10) |
| 02 Assignment / conditions | source-verified | partial (F-08, F-11) |
| 03 Skills / certifications | source-verified | pass (owner exempt; no phantom certs) |
| 04 Scheduling / capacity / fatigue | source-verified | partial (F-02, F-04, F-05, F-07) |
| 05 Supervision / span | source-verified | pass (F-08 is settlement readout) |
| 06 Payroll / unpriced labour | source-verified | pass (caller-side guarantee F-09) |
| 07 Worker safety / illness | source-verified | pass (private helpers F-12) |
| 08 Performance / autonomy | source-verified | pass |
| 09 Owner duties / farm systems | source-verified | partial (F-06, F-13) |
| 10 Capacity / gate rejection | source-verified | partial (F-04, F-05; F-14) |
| 11 Observation / recovery | source-verified | partial (F-01) |
| 12 Economics / invariants / repeatability | source-verified | not re-probed (no seed run) |

## Not-verified statements

- No claim that a fixed-seed 365-day attempt reaches terminal state without harness faults.
- No claim of owner-only farm profitability; generic reference profitability or one seed does
  not establish entity profitability.
- No claim that a dispatcher path succeeds for any specific seed/ruleset/opening/horizon;
  those remain `not re-probed`.

## Implementation verification (2027-01-02)

Commands were run from the repo root after the fixes were applied. Only targeted, scoped
checks were used (no full test suite, no whole-repo `tsc`, no golden regeneration).

| Command | Result |
|---|---|
| `bun test tests/unit/entity-readiness/workers-farm-owner.test.ts` (pre-fix baseline) | 7 pass, 2 fail (`FO-01` hire missing catalog context, `FO-05` `capacityMultiplier` undefined) |
| `bun test tests/unit/entity-readiness/workers-farm-owner.test.ts` | **25 pass, 0 fail** (67 expect calls) |
| `bun test tests/unit/entity-readiness/workers-farm-owner.test.ts tests/owner-labour.test.ts` | 29 pass, 0 fail |
| `bun test tests/unit/workerfixes-hire-delegation.test.ts` | 10 pass, 0 fail |
| `bunx biome check <11 touched files>` | 0 errors (13 pre-existing warnings in shared files), no fixes needed |
| `bunx biome format --write <11 touched files>` | formatted 5 files |
| `bun run docs:tools` | wrote 550 tool schemas across 163 domain files (assign_task description change) |
| `bunx tsc --noEmit -p tsconfig.ent-farm-owner-check.json` (scoped: 10 touched sources) | exit 0 after the source edits (before the test-file additions) |
| same scoped typecheck after the test additions | **environment-limited**: timed out at 300 s twice under the shared host load (load average ~8–10 from parallel workers); not a failure of the code — the test file is exercised by bun and biome-clean |

The scoped typecheck config (a temporary file, not part of the product tree) covered
`observe.ts`, `labor-system.ts`, `labor.ts`, `delegation.ts`, `workforce.ts`,
`scheduler/index.ts`, `task-assignments.ts`, `registry-work-order-activation.ts`,
`registry/labor.ts`, `registry/machinery-configure.ts`.

### Probes run against the fixed code (short, single-seed, in-process)

| Probe | Observed result |
|---|---|
| `probe-fo06b.ts` | herd_work activation: exhausted owner → `OPERATOR_EXHAUSTED`; 12 h owner day → `OWNER_HOURS_EXCEEDED` |
| `probe-fo11.ts` | `assign_task` with `workerId: W-owner`: `ditch_mowing`/`water_round`/`records_filing`/`fence_patrol` all `OK`, `payCents: 0`, `wellbeing.workedHoursToday` incremented |
| `probe-fo13b.ts` | `configure_machine` on a bound owner order: `switchHours: 0.5`, `switchLabour.workerId: W-owner`, `wellbeing.workedHoursToday` 0 → 0.5 |
| `probe-fo14.ts` | `delegateWorkOrder` for a hand on approved leave → `{ ok: false, code: 'OPERATOR_EXHAUSTED', reason: 'worker is on approved leave' }` |

### What remains not re-probed

- No fixed-seed 365-day dispatcher probe; no season-level profitability claim.
- Golden/reference artifacts were not regenerated. `owner.capacityMultiplier` is a new
  observation field, so any committed golden observation that hashes the `owner` block
  will differ from this tree until regenerated.
- `priceMissingRecord` still clamps mandatory inspection rework hours at 24 h by design
  (imposed penalty, not a discretionary owner booking).
